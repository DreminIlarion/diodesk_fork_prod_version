import asyncio
import logging

from src.shared.domain.vo import Priority
from ..schemas import PredictionConfidence, Tag
from langchain.agents import create_agent
from langchain.agents.structured_output import ToolStrategy

from ...core.ai import YANDEX_GPT_CONFIG, get_llm, load_prompt
from ..schemas import PredictionResponse, TicketPredict

model = get_llm(YANDEX_GPT_CONFIG)


async def _predict(data: TicketPredict) -> PredictionResponse:
    """
    Предлагает оптимальные значения для полей тикета (приоритет, теги и.т.д)
    с помощью ИИ на основе заголовка и описания.
    """

    prompt = load_prompt("suggest_ticket_fields")
    agent = create_agent(
        model=model,
        system_prompt=prompt["system"],
        response_format=ToolStrategy(PredictionResponse)
    )
    human_message = (
        "human", prompt["user_template"].format(title=data.title, description=data.description)
    )
    result = await agent.ainvoke({"messages": [human_message]})
    return result["structured_response"]


def local_suggestion(data: TicketPredict) -> PredictionResponse:
    text = (data.title + " " + data.description).lower().replace("ё", "е")
    keywords = {
        "Отчёты": ("отчет", "печатн", "печать"),
        "Доступы": ("парол", "доступ", "войти", "авторизац"),
        "Ошибка": ("ошиб", "не работает", "сбой"),
        "Интеграция": ("интеграц", "обмен данн", "синхрониз"),
        "Настройка": ("настро", "конфигурац"),
    }
    tags = [Tag(name=label, color="#64748b") for label, words in keywords.items() if any(word in text for word in words)]
    urgent = any(word in text for word in ("простой производства", "не работает у всех", "остановлена работа"))
    return PredictionResponse(
        source="rules", suggested_priority=Priority.HIGH if urgent else Priority.MEDIUM,
        suggested_tags=tags or [Tag(name="Обращение", color="#64748b")],
        confidence=PredictionConfidence(priority=0, tags=0),
    )


async def suggest_ticket_fields(data: TicketPredict) -> PredictionResponse:
    try:
        async with asyncio.timeout(3):
            return await _predict(data)
    except Exception as exc:
        logging.getLogger(__name__).warning("Ticket suggestions unavailable (%s)", type(exc).__name__)
        return local_suggestion(data)
