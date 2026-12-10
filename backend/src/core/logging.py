import logging
import sys
from contextvars import ContextVar

from pythonjsonlogger.json import JsonFormatter

request_id_ctx: ContextVar[str | None] = ContextVar("request_id", default=None)


class RequestIdFilter(logging.Filter):
    """Проставляет request_id из ContextVar в каждую запись лога."""

    def filter(self, record: logging.LogRecord) -> bool:  # noqa: PLR6301
        record.request_id = request_id_ctx.get()
        return True


def configure_logging(log_level: str = "INFO", sql_echo: bool = False) -> logging.Logger:
    """Настройка логирования в формате JSON.

    :param log_level: уровень корневого логгера.
    :param sql_echo: выводить ли SQL-запросы (логгер sqlalchemy.engine, уровень INFO).
    """

    level = getattr(logging, log_level.upper(), logging.INFO)

    # timestamp=True сам добавляет поле "timestamp" (ISO, UTC),
    # поэтому asctime в fmt и в rename_fields не нужен.
    formatter = JsonFormatter(
        fmt="%(levelname)s %(name)s %(message)s %(request_id)s %(lineno)d %(pathname)s",
        rename_fields={
            "levelname": "level",
            "name": "logger",
        },
        timestamp=True,
    )

    handler = logging.StreamHandler(sys.stdout)
    handler.setFormatter(formatter)
    # Фильтр на хендлере (а не на логгере): применяется ко всем записям,
    # включая пришедшие через propagation от sqlalchemy, uvicorn и т.д.
    handler.addFilter(RequestIdFilter())

    root_logger = logging.getLogger()
    root_logger.setLevel(level)

    for old_handler in root_logger.handlers[:]:
        root_logger.removeHandler(old_handler)

    root_logger.addHandler(handler)

    # uvicorn при запуске из CLI навешивает свои текстовые хендлеры.
    # Убираем их, чтобы все записи шли через наш JSON-хендлер (через root).
    for name in ("uvicorn", "uvicorn.error", "uvicorn.access"):
        uvicorn_logger = logging.getLogger(name)
        uvicorn_logger.handlers.clear()
        uvicorn_logger.propagate = True

    logging.getLogger("uvicorn").setLevel(level)
    logging.getLogger("uvicorn.error").setLevel(level)
    logging.getLogger("uvicorn.access").setLevel(logging.WARNING)
    logging.getLogger("fastapi").setLevel(logging.WARNING)

    # SQL-запросы: по умолчанию только WARNING и выше.
    logging.getLogger("sqlalchemy.engine").setLevel(logging.INFO if sql_echo else logging.WARNING)
    logging.getLogger("sqlalchemy.pool").setLevel(logging.WARNING)

    return root_logger
