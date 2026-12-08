from typing import ClassVar

from dataclasses import dataclass
from uuid import UUID

from ...shared.domain.events import Event
from .vo import ArticleVisibility


@dataclass(frozen=True, kw_only=True)
class ArticleCreated(Event):
    """Статья создана"""

    event_type: ClassVar[str] = "knowledge.article.create"

    article_id: UUID
    author_id: UUID
    title: str


@dataclass(frozen=True, kw_only=True)
class ArticlePublished(Event):
    """Статья опубликована"""

    event_type: ClassVar[str] = "knowledge.article.publish"

    article_id: UUID
    title: str
    visibility: ArticleVisibility
    published_by: UUID


@dataclass(frozen=True, kw_only=True)
class ArticleEdited(Event):
    """Статья отредактирована"""

    event_type: ClassVar[str] = "knowledge.article.edit"

    article_id: UUID
    title: str
    edited_by: UUID
