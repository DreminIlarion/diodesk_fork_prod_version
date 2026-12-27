"""Bound JSON before validation, persistence and notification fan-out."""
import json
import re
from unicodedata import category

from starlette.datastructures import Headers
from starlette.responses import JSONResponse
from starlette.types import ASGIApp, Receive, Scope, Send

MAX_BODY = 2 * 1024 * 1024
MAX_TEXT = 128 * 1024
LABELS = frozenset("name title display_name full_name vendor registration_number version "
                   "label work_type username position subject address filename".split())
SECRET = frozenset("password current_password new_password old_password confirm_password "
                   "access_token refresh_token token password_confirm".split())
BIDI = re.compile(r"[\u202a-\u202e\u2066-\u206f]")
BREAK = re.compile(r"[\r\n\t\u0085\u2028\u2029]")
CONTROL = re.compile(r"[\x00-\x08\x0b\x0c\x0e-\x1f\x7f\ud800-\udfff]")


def validate_string(value: str, label: bool = False) -> None:
    if CONTROL.search(value) or BIDI.search(value):
        raise ValueError("Удалите управляющие символы из текста.")
    if label and BREAK.search(value):
        raise ValueError("Название должно быть в одну строку.")
    if len(value.encode("utf-8")) > (4096 if label else MAX_TEXT):
        raise ValueError("Слишком большой объём текста. Сократите поле или приложите файл.")
    if value.isascii():
        return
    run = 0
    for char in value:
        if category(char).startswith("M") or category(char) == "Cf":
            run += 1
            if run > 8:
                raise ValueError("Слишком много наложенных или невидимых знаков подряд.")
        else:
            run = 0


def validate_payload(data: object, key: str = "", depth: int = 0) -> None:
    if depth > 64:
        raise ValueError("Превышена допустимая вложенность данных.")
    if isinstance(data, dict):
        for name, value in data.items():
            validate_string(name, True)
            validate_payload(value, name, depth + 1)
    elif isinstance(data, list):
        for item in data:
            validate_payload(item, key, depth + 1)
    elif isinstance(data, str) and not (depth == 1 and key in SECRET):
        validate_string(data, key in LABELS)


class JsonTextGuard:
    def __init__(self, app: ASGIApp):
        self.app = app

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        if scope["type"] != "http" or scope["method"] not in {"POST", "PUT", "PATCH", "DELETE"}:
            return await self.app(scope, receive, send)
        media = Headers(scope=scope).get("content-type", "").split(";")[0].strip().lower()
        if media and media != "application/json" and not media.endswith("+json"):
            return await self.app(scope, receive, send)

        body = bytearray()
        while True:
            message = await receive()
            if message["type"] == "http.disconnect":
                return
            chunk = message.get("body", b"")
            if len(body) + len(chunk) > MAX_BODY:
                return await JSONResponse({"detail": "JSON превышает 2 МБ."}, 413)(scope, receive, send)
            body.extend(chunk)
            if not message.get("more_body"):
                break
        if body:
            try:
                validate_payload(json.loads(body))
            except (json.JSONDecodeError, UnicodeError, RecursionError):
                return await JSONResponse({"detail": "Некорректный JSON."}, 400)(scope, receive, send)
            except ValueError as exc:
                return await JSONResponse({"detail": str(exc)}, 422)(scope, receive, send)

        delivered = False

        async def replay():
            nonlocal delivered
            if delivered:
                return await receive()
            delivered = True
            return {"type": "http.request", "body": bytes(body), "more_body": False}

        await self.app(scope, replay, send)
