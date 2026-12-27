from uuid import UUID

from fastapi import APIRouter, Depends, status

from ..iam.dependencies import CurrentUserDep
from ..shared.domain.exceptions import NotFoundError
from .dependencies import AttachmentRepoDep, AttachmentServiceDep
from .mappers import map_attachment_to_response
from .schemas import (
    AttachmentResponse,
    ConfirmUploadRequest,
    PresignedDownloadResponse,
    PresignedUploadRequest,
    PresignedUploadResponse,
)

from src.tickets.access import check_owner, require_ticket_scope
from src.iam.dependencies import CurrentSubjectDep
from src.shared.dependencies import SessionDep


router = APIRouter(dependencies=[Depends(require_ticket_scope)], prefix="/attachments", tags=["Медиа контент"])


@router.post(
    path="/presigned-upload",
    status_code=status.HTTP_200_OK,
    response_model=PresignedUploadResponse,
    summary="Получить presigned URL для загрузки",
    description="""\
    Создаёт подписанный URL на стороне хранилища (S3)
    для прямой загрузки файла с клиентской части.
    """,
)
async def create_presigned_upload_url(
    _current_user: CurrentUserDep,
    request: PresignedUploadRequest,
    subject: CurrentSubjectDep,
    session: SessionDep,
    service: AttachmentServiceDep,
) -> PresignedUploadResponse:
    await check_owner(subject, session, request.owner_type, request.owner_id)
    return await service.create_presigned_upload_url(request)


@router.post(
    path="/confirm-upload",
    status_code=status.HTTP_201_CREATED,
    response_model=AttachmentResponse,
    summary="Подтвердить загрузку и создать вложение",
)
async def confirm_upload(
    current_user: CurrentUserDep,
    request: ConfirmUploadRequest,
    subject: CurrentSubjectDep,
    session: SessionDep,
    service: AttachmentServiceDep,
) -> AttachmentResponse:
    await check_owner(subject, session, request.owner_type, request.owner_id)
    return await service.confirm_upload(request, uploaded_by=current_user.id)


@router.get(
    path="/{attachment_id}/presigned-download",
    status_code=status.HTTP_200_OK,
    response_model=PresignedDownloadResponse,
    summary="Получить presigned URL для скачивания",
)
async def get_presigned_download_url(
    _current_user: CurrentUserDep,
    attachment_id: UUID,
    service: AttachmentServiceDep,
) -> PresignedDownloadResponse:
    return await service.create_presigned_download_url(attachment_id)


@router.get(
    path="/{attachment_id}",
    status_code=status.HTTP_200_OK,
    response_model=AttachmentResponse,
    summary="Получение информации и файле",
)
async def get_attachment(
    attachment_id: UUID,
    repository: AttachmentRepoDep,
    _current_user: CurrentUserDep,
) -> AttachmentResponse:
    attachment = await repository.read(attachment_id)
    if attachment is None:
        raise NotFoundError(f"Attachment with ID {attachment_id} not found")
    return map_attachment_to_response(attachment)


@router.delete(
    path="/{attachment_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Удалить файл (Soft-delete)",
)
async def delete_attachment(
    _current_user: CurrentUserDep,
    attachment_id: UUID,
    service: AttachmentServiceDep,
) -> None:
    await service.delete_attachment(attachment_id)


"""
@router.get(
    path="/owner/{owner_type}/{owner_id}",
    status_code=status.HTTP_200_OK,
    response_model=...,
    summary="Получение всех файлов владельца"
)
async def get_owner_attachments(owner_type: str, owner_id: UUID) -> ...: ..."""
