from unittest import TestCase

from fastapi import FastAPI, Request
from fastapi.testclient import TestClient

from src.shared.infra.text_guard import JsonTextGuard, MAX_BODY, MAX_TEXT

app = FastAPI()
app.add_middleware(JsonTextGuard)


@app.post("/")
async def echo(request: Request):
    return await request.json()


class TextGuardTests(TestCase):
    def setUp(self):
        self.client = TestClient(app)

    def test_valid_locales_and_credentials(self):
        data = {"name": "中文 مرحبًا 👩‍💻", "description": "первый\nвторой",
                "password": "x\u0301" + "\u0301" * 10}
        self.assertEqual(self.client.post("/", json=data).json(), data)

    def test_nested_and_hidden(self):
        for text in ["x" + "\u0301\u200d" * 6, "a\u202eb", "\x00", "я" * MAX_TEXT]:
            result = self.client.post("/", json={"attributes": [{"notes": text}]})
            self.assertEqual(result.status_code, 422)
            self.assertLess(len(result.content), 512)
        self.assertEqual(self.client.post("/", json={"title": "a\nb"}).status_code, 422)

    def test_large_request(self):
        self.assertEqual(self.client.post("/", json={"text": "a" * MAX_BODY}).status_code, 413)


if __name__ == "__main__":
    import unittest
    unittest.main()
