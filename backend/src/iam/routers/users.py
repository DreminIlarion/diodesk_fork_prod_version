from typing import Annotated

from uuid import UUID

from anyio import CapacityLimiter, to_thread
from fastapi import APIRouter, Depends, HTTPException, Query, UploadFile, status

from src.shared.dependencies import SessionDep
from src.shared.domain.exceptions import NotFoundError
from src.shared.schemas import Page

from ..avatars import profile_thumbnail
from ..dependencies import (
    CurrentUserDep,
    UserDirectoryScopeDep,
    UserRepoDep,
    get_current_subject,
    get_me_or_404,
    get_user_or_404,
    paginate_users,
)
from ..mappers import map_user_to_response
from ..schemas import UserResponse

router = APIRouter(prefix="/users", tags=["Пользователи"])
MAX_PHOTO_BYTES = 5 * 1024 * 1024
# Ограничиваем число одновременно декодируемых изображений в процессе.
_photo_limiter = CapacityLimiter(2)


@router.get(
    path="/me",
    status_code=status.HTTP_200_OK,
    response_model=UserResponse,
    summary="Получить информацию о своём учётной записи"
)
async def get_me(user: UserResponse = Depends(get_me_or_404)) -> UserResponse:
    return user


async def _save_avatar(
    user: CurrentUserDep, user_repo: UserRepoDep, session: SessionDep, avatar: str | None
) -> UserResponse:
    updated = await user_repo.set_avatar(user.id, avatar)
    if updated is None:
        raise NotFoundError("Профиль недоступен")
    response = map_user_to_response(updated)
    await session.commit()
    return response


@router.post("/me/avatar", summary="Обновить фотографию профиля")
async def upload_avatar(
    file: UploadFile, user: CurrentUserDep, user_repo: UserRepoDep, session: SessionDep
) -> UserResponse:
    async with _photo_limiter:
        data = await file.read(MAX_PHOTO_BYTES + 1)
        if len(data) > MAX_PHOTO_BYTES:
            raise HTTPException(
                status.HTTP_413_REQUEST_ENTITY_TOO_LARGE, "Максимальный размер фото — 5 МБ"
            )
        try:
            thumbnail = await to_thread.run_sync(profile_thumbnail, data)
        except ValueError as exc:
            raise HTTPException(status.HTTP_422_UNPROCESSABLE_ENTITY, str(exc)) from exc
    return await _save_avatar(user, user_repo, session, thumbnail)


@router.delete("/me/avatar", summary="Удалить фотографию профиля")
async def remove_avatar(
    user: CurrentUserDep, user_repo: UserRepoDep, session: SessionDep
) -> UserResponse:
    return await _save_avatar(user, user_repo, session, None)


@router.get(
    path="",
    status_code=status.HTTP_200_OK,
    response_model=Page[UserResponse],
    dependencies=[Depends(get_current_subject)],
    summary="Получить всех пользователей",
)
async def get_users(users: Page[UserResponse] = Depends(paginate_users)) -> Page[UserResponse]:
    return users


@router.get("/avatars", summary="Фотографии доступных пользователей")
async def get_avatars(
    ids: Annotated[list[UUID], Query(min_length=1, max_length=100)],
    scope: UserDirectoryScopeDep,
    user_repo: UserRepoDep,
) -> dict[UUID, str]:
    return await user_repo.get_avatars(ids, scope)


@router.get(
    path="/{user_id}",
    status_code=status.HTTP_200_OK,
    response_model=UserResponse,
    dependencies=[Depends(get_current_subject)],
    summary="Получить пользователя",
)
async def get_user(user: UserResponse = Depends(get_user_or_404)) -> UserResponse:
    return user
