# Trading floor and control room

The dashboard opens on **Floor**, with the **Controle** room as its single visualization. The
approved room image is covered by API-backed panels and agent tags. On phones, the picture
and the panels are stacked, with separate toggles for Fontes and Atividade. Motion pauses while
the room is off-screen or the tab is hidden, and respects the system's reduced-motion setting.

## Dashboard data

- `GET /v1/floor/summary` counts journaled orders and signals. If the journal window is full, the
  total is marked as a lower bound.
- `GET /v1/agents/roster` provides the virtual-capital roster. The scrollable list includes every
  agent. Selecting an agent opens its book and conversation panel.
- `GET /v1/oms/ledger` provides the venue strips and the equity inputs for the daily-loss indicator.
- `GET /v1/floor/state` refreshes operational state every five seconds. `/ws/floor` streams recent
  actions to the room and the Agent feed.

The view identifies paper, testnet, live public market data, stale data, and unavailable sources.
A missing measurement appears as `—`. The cards and operational panels remain accessible if the
room image fails to load.

## Promotion path

The **Promotion path** panel lists every scope from `/v1/promotion` (see
`docs/promotion/gates.md`). For each one it shows:

- the stage ladder;
- the clean days and the violations;
- every reason the next stage is still refused, as the gates report it.

## Watchdog

The **Watchdog** panel shows what the API last saw of the independent watchdog
(`docs/watchdog/watchdog.md`):

- whether its heartbeat is active, stale or never seen;
- the time of the last beat;
- the unbroken coverage against the 24 h the CANARY gate requires;
- how many halts it triggered, and the reasons for the last one.

The watchdog can only halt. Nothing on this panel releases a halt.

## Why each decision was taken

Each entry in the **Agent feed** can open a **why** list with the decision's own justification, copied
from the journaled event and never inferred:

- **Fusion:** the fusion reason, the outcome, any abstention, the candidate (side, quantity, limit
  price) and the sizing inputs (conviction, risk budget, sizing equity, leverage headroom).
- **Reviewer:** its rationale and size factor. The reviewer can only shrink or block.
- **Risk Engine:** every rejection, not only the first three in the headline.
- **Watchdog halts:** every reason it reported.

An event that carries no reason shows no **why** list.

## Desks you can open

The six desk cards below the room open the operational drawers. Click, Enter or Space opens a
desk. Escape or **Close** closes it and returns focus to the card. Each drawer can also be opened
from its URL hash, such as `#floor/risk` or `#floor/oms`.

The drawer is a modal dialog: the focus moves into it and stays inside until it closes. Wide
screens open it as a side panel, narrow ones as a sheet from the bottom. Its panels poll only while
it is open and the tab is visible, and every panel carries its freshness and the data mode: **LIVE ·
updated hh:mm:ss**, **STALE · last good read** (the last value is old), or **UNAVAILABLE** (no
value, with the HTTP status). A missing value is `—`; nothing is estimated.

| Desk | Read-only data (existing endpoints) |
|---|---|
| TradingView | `/v1/signals/recent`: recent signals by source, strategy, instrument, direction and strength; alerts accepted since the page opened. Never the webhook secret or raw payloads. |
| Fusion | `/v1/agents/status` (outcome counters), `/v1/agents/decisions/recent` (score, reason, abstention, candidate), `/v1/strategy/status` (warm-up bars, ticks, signals). |
| AI Reviewer | `/v1/agents/status` (mode, model), the reviews inside `/v1/agents/decisions/recent` (verdict, size factor, rationale). It can only shrink or block. |
| Risk Engine | `/v1/risk/status` (kill switches, halted venues and strategies, lockdown, constitutional limits, quote age, permit TTL), `/v1/risk/decisions/recent` (permits, rejections, daily loss and drawdown checks), `/v1/watchdog/status` (heartbeat, coverage, halts, every check). |
| OMS / Executor | `/v1/oms/orders` (status, fills, fees), `/v1/oms/ledger` (account, equity and exposure per quote currency, main balances, the XP block when present), the halted venues of the floor state. |
| Reconciliation | `/v1/drills/e2e/latest` (verdict and every step of the last closed test), the executor reconciliation checks of the watchdog. |

Each drawer also lists the desk's own recent actions with their **why**.

**Operator actions** reuse the operator token of the System view. Without it they are disabled and
say why. With it: cancel or resolve an order (OMS), run the closed test and reconcile now
(Reconciliation). A desk has no way to release a halt or a lockdown, nor to change a limit; the
contract check fails if one is added.

## XP / B3 lane (demo account)

A strip at the top of the FLOOR view, and a section in the OMS, Fusion and Risk desks, show the XP
(B3) lane. It is a **DEMO** account (the executor maps a demo login to `TESTNET`): nothing here is
real money, and no number is shown that was not measured. The state comes from what the API says:

| State | When | What it shows |
|---|---|---|
| **NOT CONFIGURED** | `/v1/agents/status` lists no `XP_B3:` instrument and the ledger has no `xp_b3` block | "XP routing is off: XP_EXECUTOR_URL is not set on the API." Nothing else. |
| **UNAVAILABLE** | the XP ledger cannot be read, or its block is `unavailable` | "The XP executor cannot be read: nothing about XP is measured." Account and balances read "—"; a list kept from an earlier read is marked STALE with the failure. |
| **LIVE** | the `xp_b3` ledger block is readable | account, BRL balance and opening balance, positions, B3 session, orders and fills |
| **HALTED** | `controls.killed_venues` has `XP_B3`, or the executor reports the venue halted | the reason, in red; the rest stays readable |

- **OMS desk, "XP / B3 (demo account)".** BRL balance, the opening balance when reported, each
  position as total and PROTO's own part (total minus the opening balance, computed on the decimal
  strings; "own position unknown" when the executor does not report the opening), orders and fills
  from `/v1/oms/orders?venue=XP_B3`, cancel and resolve with `?venue=XP_B3` (the same token and
  confirmation flow), and a reconcile whose outcome shows each venue as consistent or diverged.
- **Fusion desk.** The lane state, the B3 session and the B3 instruments in the pipeline; decisions
  and signals for XP instruments carry a **B3** tag. The session is regular hours in São Paulo,
  Monday to Friday, 10:00 up to 17:55, computed from the clock as the Risk Engine does and labelled
  "no holiday calendar".
- **Risk desk.** Halted venues are listed per venue with `XP_B3` highlighted, and the accounts the
  limits are measured on say where each comes from; with an XP block the BRL account is read from the
  XP ledger. An equity whose executor cannot be read, or whose exposure cannot be marked, is not a
  measurement: it reads "—" with "last checkpoint, executor unavailable or no live quote" and its
  section is UNAVAILABLE.
- **Not shown.** B3 quotes: the API keeps them in memory only, and no read endpoint exposes them.

Every payload is narrowed at runtime: an odd or missing field makes that panel UNAVAILABLE or "—"
and never a TypeError, and a desk that still fails is caught by an error boundary ("Desk view failed
- reload the page.") without taking the app down.

## Controls

**Halt all trading** triggers the global kill switch (`POST /v1/risk/killswitch`) and requires the
operator token. Releasing a halt stays a deliberate operator action.
