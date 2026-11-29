"""B3 quotes for the API, read through the XP executor (the API never talks to the MT5 bridge).

A background task polls ``GET /v1/quotes`` on the XP executor and keeps the latest bid/ask per
symbol. Readers get the quote with the terminal's own timestamp, so the agents and the Risk Engine
refuse it by age once the market is closed or the feed stops: this module never makes a stale
quote look fresh.
"""

from __future__ import annotations

from typing import Any

from fastapi import APIRouter

from services.execution.catalog import B3_INSTRUMENTS
from services.execution.venue import Quote

from .executor_quotes import QUOTE_BOUNDARY, ExecutorQuoteFeed, quote_feed_view

POLL_SECONDS = 2.0


def b3_symbols() -> list[str]:
    return sorted(i.base_asset for i in B3_INSTRUMENTS.values())


_feed: ExecutorQuoteFeed | None = None


def install(feed: ExecutorQuoteFeed | None) -> None:
    global _feed
    _feed = feed


def quote_for(symbol: str) -> Quote | None:
    return _feed.quote(symbol) if _feed is not None else None


router = APIRouter(prefix="/v1/b3", tags=["b3"])


@router.get("/quotes")
async def quotes_view() -> dict[str, Any]:
    """Read-only view of the B3 quotes the API holds (nothing is fetched on request).

    Each quote carries the terminal's own timestamp and its age, so a reader can tell a live price
    from the last one before the session closed. A symbol with no usable quote is null.
    """

    from . import settings as settings_module

    if not settings_module.settings.xp_routing_enabled:
        return {"enabled": False, "reason": "XP routing is not configured", **QUOTE_BOUNDARY}
    return {
        "enabled": True,
        "source": "XP executor (MT5 terminal, demo account)",
        **quote_feed_view(_feed, b3_symbols()),
        **QUOTE_BOUNDARY,
    }


async def start_if_enabled() -> ExecutorQuoteFeed | None:
    """Start the feed when XP routing is on. Imported lazily: the OMS imports market_quotes."""

    from .oms_surface import executor_client
    from .settings import settings

    if not settings.xp_routing_enabled:
        return None
    from services.execution import VenueId

    client = executor_client(VenueId.XP_B3)
    feed = ExecutorQuoteFeed(client.quotes, b3_symbols(), interval=POLL_SECONDS, name="b3")
    install(feed)
    feed.start()
    return feed


async def stop(feed: ExecutorQuoteFeed | None) -> None:
    install(None)
    if feed is not None:
        await feed.stop()
