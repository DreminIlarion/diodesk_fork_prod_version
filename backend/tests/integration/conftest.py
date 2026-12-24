import pytest
from ddf.infra.database.sqlalchemy import Base
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine
from testcontainers.core.container import DockerContainer
from testcontainers.core.wait_strategies import LogMessageWaitStrategy, PortWaitStrategy
from testcontainers.minio import MinioContainer
from testcontainers.postgres import PostgresContainer
from testcontainers.redis import RedisContainer

from src.media.infra.repo import SqlAttachmentRepository
from src.media.infra.s3 import S3Storage


@pytest.fixture
def rabbit_url():
    container = (
        DockerContainer("rabbitmq:4.3-management-alpine")
        .with_exposed_ports(5672)
        .waiting_for(LogMessageWaitStrategy("Server startup complete"))
    )
    with container as rabbit:
        yield f"amqp://guest:guest@{rabbit.get_container_host_ip()}:{rabbit.get_exposed_port(5672)}"


@pytest.fixture(scope="session")
def minio_secret_key():
    return "minioadmin123"


@pytest.fixture(scope="session")
def minio_container(minio_secret_key):
    minio_container = (
        MinioContainer(
            image="quay.io/minio/minio",
            access_key="minioadmin",
            secret_key=minio_secret_key,
        )
        .waiting_for(PortWaitStrategy(port=9000))
        .with_env("MINIO_ROOT_USER", "minioadmin")
        .with_env("MINIO_ROOT_PASSWORD", minio_secret_key)
        .with_bind_ports(9000, 9000)
    )
    with minio_container as minio:
        client = minio.get_client()
        if not client.bucket_exists("test-bucket"):
            client.make_bucket("test-bucket")
        yield minio


@pytest.fixture(scope="session")
def postgres_container():
    with PostgresContainer(image="postgres:18.6", driver="asyncpg") as postgres:
        yield postgres


@pytest.fixture(scope="session")
def redis_container():
    with RedisContainer("redis:7-alpine") as container:
        yield container


@pytest.fixture
def redis_url(redis_container):
    host = redis_container.get_container_host_ip()
    port = redis_container.get_exposed_port(6379)

    return f"redis://{host}:{port}/0"


@pytest.fixture
async def engine(postgres_container):
    engine = create_async_engine(
        url=postgres_container.get_connection_url(), echo=True, pool_pre_ping=True
    )
    async with engine.begin() as conn:
        await conn.execute(
            text(
                "CREATE OR REPLACE FUNCTION uuid_generate_v7() "
                "RETURNS uuid "
                "LANGUAGE sql "
                "AS 'SELECT uuidv7()'"
            )
        )
        await conn.execute(text("CREATE EXTENSION IF NOT EXISTS pg_trgm;"))
        await conn.run_sync(Base.metadata.create_all)
    yield engine
    await engine.dispose()


@pytest.fixture
async def session(engine):
    sessionmaker = async_sessionmaker(
        engine, class_=AsyncSession, autoflush=False, expire_on_commit=False
    )
    async with sessionmaker() as session:
        yield session


@pytest.fixture(scope="session")
def s3_storage(minio_container, minio_secret_key):
    return S3Storage(
        endpoint_url=f"http://{minio_container.get_container_host_ip()}:{minio_container.get_exposed_port(9000)}",
        access_key="minioadmin",
        secret_key=minio_secret_key,
        bucket_name="test-bucket",
    )


@pytest.fixture
def attachment_repo(session):
    return SqlAttachmentRepository(session)
