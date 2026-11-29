"""Polling and read-only quote payloads shared by the B3 and US executor feeds."""

from __future__ import annotations

import asyncio
import contextlib
import logging
from collections.abc import Awaitable, Callable
from datetime import UTC, datetime
from decimal import Decimal, InvalidOperation
from typing import Any

from services.execution.venue import Quote

logger = logging.getLogger("proto.executor_quotes")

Fetch = Callable[[list[str]], Awaitable[dict[str, Any]]]
QUOTE_BOUNDARY = {"financial_connectivity": False, "real_money_execution": False}


def parse_quote(raw: dict[str, Any]) -> Quote | None:
    """One executor quote, or None when it is unusable (missing, crossed, naive timestamp)."""

    try:
        bid, ask = Decimal(str(raw["bid"])), Decimal(str(raw["ask"]))
        observed_at = datetime.fromisoformat(str(raw["observed_at"]))
        if not (0 < bid < ask) or observed_at.tzinfo is None:
            return None
        return Quote(bid=bid, ask=ask, observed_at=observed_at)
    except (KeyError, InvalidOperation, ValueError):
        return None


class ExecutorQuoteFeed:
    def __init__(
        self, fetch: Fetch, symbols: list[str], *, interval: float, name: str
    ) -> None:
        self._name = name
        self._fetch = fetch
        self._symbols = symbols
        self._interval = interval
        self._quotes: dict[str, Quote] = {}
        self._task: asyncio.Task | None = None
        self.failures = 0

    def quote(self, symbol: str) -> Quote | None:
        return self._quotes.get(symbol)

    @property
    def running(self) -> bool:
        return self._task is not None and not self._task.done()

    async def refresh(self) -> None:
        body = await self._fetch(self._symbols)
        quotes = body.get("quotes", {}) if isinstance(body, dict) else {}
        for symbol in self._symbols:
            parsed = parse_quote(quotes.get(symbol) or {})
            if parsed is None:
                self._quotes.pop(symbol, None)  # unusable now: better none than an old price
            else:
                self._quotes[symbol] = parsed

    async def _run(self) -> None:
        while True:
            try:
                await self.refresh()
            except asyncio.CancelledError:
                raise
            except Exception:  # keep polling; quotes age out on their own timestamps
                self.failures += 1
                logger.exception("%s quote refresh failed", self._name)
            await asyncio.sleep(self._interval)

    def start(self) -> None:
        if self._task is None:
            self._task = asyncio.get_running_loop().create_task(
                self._run(), name=f"proto-{self._name}-quotes"
            )

    async def stop(self) -> None:
        if self._task is not None:
            self._task.cancel()
            with contextlib.suppress(asyncio.CancelledError):
                await self._task
            self._task = None


def quote_feed_view(feed: ExecutorQuoteFeed | None, names: list[str]) -> dict[str, Any]:
    now = datetime.now(UTC)
    symbols: dict[str, Any] = {}
    for symbol in names:
        quote = feed.quote(symbol) if feed is not None else None
        symbols[symbol] = (
            None
            if quote is None
            else {
                "bid": str(quote.bid),
                "ask": str(quote.ask),
                "observed_at": quote.observed_at.isoformat(),
                "age_seconds": max(0.0, (now - quote.observed_at).total_seconds()),
            }
        )
    return {
        "feed_running": feed is not None and feed.running,
        "refresh_failures": feed.failures if feed is not None else 0,
        "symbols": symbols,
    }
