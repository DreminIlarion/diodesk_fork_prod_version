from typing import ClassVar, Self

import re
from dataclasses import dataclass
from enum import StrEnum, auto

from src.projects.domain.vo import ProjectKey
from src.shared.domain.vo import ValueObject
from src.shared.utils.text import get_latin_slug
from src.shared.utils.time import current_datetime


class TicketAction(StrEnum):
    """Действия меняющие состояние заявки."""

    EDIT = auto()
    ASSIGN = auto()
    START_PROGRESS = auto()
    PAUSE = auto()
    RESOLVE = auto()
    CLOSE = auto()
    REOPEN = auto()
    CANCEL = auto()
    APPROVE = auto()
    SUBMIT_FOR_APPROVAL = auto()
    REJECT = auto()
    WAIT = auto()  # ← добавить


class TicketStatus(StrEnum):
    """Возможные статусы тикета"""

    # Начальные статусы
    NEW = auto()
    PENDING_APPROVAL = auto()

    # Рабочие статусы
    OPEN = auto()
    IN_PROGRESS = auto()
    WAITING = auto()
    PAUSED = auto()

    # Завершающие статусы
    RESOLVED = auto()
    CLOSED = auto()
    REOPENED = auto()

    # Дополнительные
    REJECTED = auto()
    CANCELED = auto()


class TicketType(StrEnum):
    """Тип заявки/тикета"""

    # Клиентские
    INCIDENT = "Инцидент"
    SERVICE_REQUEST = "Запрос на услугу"
    QUESTION = "Консультация"
    COMPLAINT = "Жалоба"

    # Внутренние
    TASK = "Задача"
    PROBLEM = "Проблема"
    CHANGE = "Запрос на изменение"
    IMPROVEMENT = "Улучшение"

    OTHER = "Прочее"


class CommentType(StrEnum):
    """Тип комментария"""

    PUBLIC = "public"  # виден всем
    INTERNAL = "internal"  # виден только сотрудникам поддержки
    NOTE = "note"  # виден только автору


@dataclass(frozen=True)
class TicketNumber(ValueObject):
    """
    Уникальный номер тикета в формате - PREFIX-YY-SEQUENCE

    Примеры:
     - РОМASHKA-26-00012456
     - INT-26-00004521
     - YANDEXT-26-00123769
    """

    INTERNAL_PREFIX: ClassVar[str] = "INT"
    MAX_PREFIX_LENGTH: ClassVar[int] = 10  # Максимальная длина префикса
    MIN_PREFIX_LENGTH: ClassVar[int] = 1
    SEQUENCE_LENGTH: ClassVar[int] = 8
    YEAR_LENGTH: ClassVar[int] = 2
    PREFIX_LENGTH: ClassVar[int] = 3
    NUMBER_PARTS: ClassVar[int] = 3

    value: str

    def __post_init__(self) -> None:

        # 1. Номер не должен быть пустым
        if not self.value.strip():
            raise ValueError("Ticket number cannot be empty")

        # 2. Проверка формата
        if not self.is_valid_format(self.value):
            raise ValueError(
                f"Invalid ticket number format: {self.value}. "
                f"Expected: PREFIX-YY-NNNNNNNN (e.g: ROMASHKA-26-00012345)"
            )

    @classmethod
    def is_valid_format(cls, number: str) -> bool:
        """Проверка формата PREFIX-YY-NNNNNNNN"""

        if len(number) > cls.MAX_PREFIX_LENGTH + 1 + cls.YEAR_LENGTH + 1 + cls.SEQUENCE_LENGTH:
            return False

        parts = number.split("-")
        if len(parts) != cls.NUMBER_PARTS:
            return False

        prefix, year, seq = parts

        return (
            cls._is_valid_prefix(prefix)
            and len(year) == cls.YEAR_LENGTH
            and year.isdigit()
            and len(seq) == cls.SEQUENCE_LENGTH
            and seq.isdigit()
        )

    @classmethod
    def _is_valid_prefix(cls, prefix: str) -> bool:
        """Префикс должен состоять только из заглавных латинских букв и цифр"""

        if not cls.MIN_PREFIX_LENGTH <= len(prefix) <= cls.MAX_PREFIX_LENGTH:
            return False
        return bool(re.fullmatch(r"[A-Z0-9]+", prefix))

    @classmethod
    def resolve_prefix(
        cls,
        project_key: ProjectKey | None = None,
        counterparty_name: str | None = None,
    ) -> str:
        """Определение префикса номера заявки."""

        if project_key is not None and counterparty_name is not None:
            raise ValueError(
                "Only one of the project key or counterparty name must be specified"
            )

        if project_key is not None:
            return project_key.value

        if counterparty_name is not None:
            slug = get_latin_slug(counterparty_name, upper=True)
            return slug[:cls.MAX_PREFIX_LENGTH]

        return cls.INTERNAL_PREFIX

    @classmethod
    def from_sequence(cls, prefix: str, sequence: int) -> Self:
        """Сформировать номер заявки по префиксу и порядковому номеру."""

        year = current_datetime().year % 100

        return cls(
            value=f"{prefix}-{year:02d}-{sequence:0{cls.SEQUENCE_LENGTH}d}"
        )

    @classmethod
    def create(
            cls,
            total_tickets: int,
            /,
            project_key: ProjectKey | None = None,
            counterparty_name: str | None = None,
    ) -> Self:
        """Генерация номера заявки с сохранением обратной совместимости."""

        if total_tickets < 0:
            raise ValueError("Total tickets cannot be negative")

        prefix = cls.resolve_prefix(
            project_key=project_key,
            counterparty_name=counterparty_name,
        )

        return cls.from_sequence(prefix, total_tickets + 1)

    def __str__(self) -> str:
        return self.value

    def __repr__(self) -> str:
        return f"TicketNumber({self.value!r})"

    @property
    def prefix(self) -> str:
        """Префикс (РОМ, INT, ЯНД и т.д.)"""

        return self.value.split("-")[0]

    @property
    def year_short(self) -> int:
        """Год (две последние цифры)"""

        return int(self.value.split("-")[1])

    @property
    def sequence(self) -> str:
        """Порядковый номер"""

        return self.value.split("-")[2]

    @property
    def is_internal(self) -> bool:
        """Является ли тикет внутренним"""

        return self.prefix == self.INTERNAL_PREFIX


class ReactionType(StrEnum):
    """
    Тип реакции, которая оставлена к комментарию
    """

    LIKE = "like"  # 👍
    THANKS = "thanks"  # 🙏
    IN_PROGRESS = "in_progress"  # 👀
    RESOLVED = "resolved"  # 🚀
    IMPORTANT = "important"  # ❗
