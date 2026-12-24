import logging
import sys
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

import uvicorn
from ddf.ratelimit.redis import RedisRateLimiter
from fastapi import APIRouter, FastAPI, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastmcp.utilities.lifespan import combine_lifespans
from prometheus_fastapi_instrumentator import Instrumentator

from src.comments.router import router as comments_router
from src.core.broker import broker_router
from src.core.logging import configure_logging
from src.core.redis import redis_client
from src.core.settings import settings
from src.crm.contracts.router import router as contracts_router
from src.crm.router import router as counterparty_router
from src.feedbacks.router import router as feedback_router
from src.iam.routers import router as iam_router
from src.iam.routers.invitations import broker_router as invitations_broker_router  # Добавить
from src.mcp.server import mcp
from src.media.infra.handlers import router as media_broker_router
from src.media.infra.queues import declare_attachment_queues
from src.media.router import router as media_router
from src.notifications.infra.handlers import router as notifications_broker_router
from src.notifications.routers.notifications import (
    broker_router as notifications_sse_broker_router,
)  # Добавить
from src.notifications.routers.notifications import router as notification_router
from src.products.router import router as product_router
from src.projects.routers import router as project_router
from src.shared.domain.exceptions import AppError
from src.shared.infra.middlewares import LoggingMiddleware
from src.shared.router import router as shared_router
from src.shared.utils.cli import run_cli_command
from src.tasks.infra.handlers import router as task_broker_router
from src.tasks.router import router as task_router
from src.tasks.router import v2_router as task_v2_router
from src.tickets.router import router as tickets_router
from src.tickets.router import v2_router as tickets_v2_router

logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncIterator[None]:
    # Настройка логирования
    configure_logging(log_level="INFO")

    # Выполнение необходимых команд для запуска приложения
    await run_cli_command(sys.executable, "-m", "alembic", "upgrade", "head")
    await run_cli_command(sys.executable, "-m", "cli", "create-first-admin")
    await run_cli_command(sys.executable, "-m", "cli", "init-s3-buckets")

    # Проверка доступности Redis
    await redis_client.ping()
    app.state.rate_limiter = RedisRateLimiter(redis_client, prefix="diodesk:ratelimit")

    # Запуск брокера сообщений
    await broker_router.broker.connect()
    await declare_attachment_queues(broker_router.broker)
    async with broker_router.lifespan_context(app):
        yield


mcp_app = mcp.http_app(path="/", stateless_http=True)

app = FastAPI(
    title="Ticket management system",
    description="REST API тикет-системы компании **ДИО-Консалт**",
    version="0.1.0",
    lifespan=combine_lifespans(lifespan, mcp_app.lifespan),
)

# Prometheus мониторинг
Instrumentator(
    should_group_status_codes=True,
    should_group_untemplated=True,
    excluded_handlers=["/health", "/metrics"],
).instrument(app).expose(app, endpoint="/metrics", include_in_schema=False)

# Rabbit обработчики (все subscriber'ы)
broker_router.include_router(notifications_broker_router)
broker_router.include_router(task_broker_router)
broker_router.include_router(media_broker_router)
broker_router.include_router(invitations_broker_router)  # Добавить
broker_router.include_router(notifications_sse_broker_router)  # Добавить

# HTTP роутеры
api_v1_router = APIRouter(prefix="/api/v1")

api_v1_router.include_router(iam_router)
api_v1_router.include_router(counterparty_router)
api_v1_router.include_router(contracts_router)
api_v1_router.include_router(comments_router)
api_v1_router.include_router(media_router)
api_v1_router.include_router(tickets_router)
api_v1_router.include_router(shared_router)
api_v1_router.include_router(product_router)
api_v1_router.include_router(project_router)
api_v1_router.include_router(task_router)
api_v1_router.include_router(feedback_router)
api_v1_router.include_router(notification_router)

api_v2_router = APIRouter(prefix="/api/v2")
api_v2_router.include_router(tickets_v2_router)
api_v2_router.include_router(task_v2_router)

app.include_router(api_v1_router)
app.include_router(api_v2_router)
app.include_router(broker_router)
app.mount("/mcp", mcp_app)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.frontend_url.rstrip("/")],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.add_middleware(LoggingMiddleware)


@app.exception_handler(ValueError)
def value_exception_handler(request: Request, exc: ValueError) -> JSONResponse:
    # ValueError превращается в 400, поэтому логируем, чтобы случайные
    # ValueError из кода/библиотек не прятались за "VALIDATION_ERROR".
    logger.warning("ValueError on %s %s: %s", request.method, request.url.path, exc)
    return JSONResponse(
        status_code=status.HTTP_400_BAD_REQUEST,
        content={
            "error": {
                "code": "VALIDATION_ERROR",
                "message": str(exc),
                "status": status.HTTP_400_BAD_REQUEST,
                "details": {},
            }
        },
    )


@app.exception_handler(AppError)
def app_exception_handler(_request: Request, exc: AppError) -> JSONResponse:
    return JSONResponse(
        status_code=exc.status_code,
        content={
            "error": {
                "code": exc.error_code,
                "message": exc.message,
                "public_message": exc.public_message,
                "status": exc.status_code,
                "details": exc.details,
            }
        },
    )


@app.exception_handler(Exception)
def unhandled_exception_handler(request: Request, exc: Exception) -> JSONResponse:  # noqa: ARG001
    # Трейсбэк залогирует сам uvicorn (ServerErrorMiddleware пробрасывает исключение
    # дальше после отправки ответа), здесь только единый формат ответа.
    return JSONResponse(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        content={
            "error": {
                "code": "INTERNAL_SERVER_ERROR",
                "message": "Internal server error",
                "public_message": "Внутренняя ошибка сервера",
                "status": status.HTTP_500_INTERNAL_SERVER_ERROR,
                "details": {},
            }
        },
    )


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO)
    uvicorn.run(app, host="0.0.0.0", port=settings.app.port)  # noqa: S104
