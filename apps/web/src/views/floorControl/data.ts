// Wire data of the control room, parsed defensively. Every number printed comes from
// GET /v1/agents/roster or GET /v1/oms/ledger; a missing or odd value stays null and is drawn as "—".
import { decimalOrZero, finiteDecimal, fmt2, isB3, isUs, isVirtualRoster, type LedgerAccount, num, readRosterAgent, rec, short, str } from "../deskData";

type Kind = "own" | "tradingview";
type FloorId = "binance" | "xp" | "us";

export type Agent = {
  id: string; name: string | null; floor: FloorId; kind: Kind; kindLabel: string;
  symbol: string; status: "ACTIVE" | "ELIMINATED";
  equity: string | null; pnl: string | null; realized: string | null; fees: string | null;
  generation: number | null; survival: string | null; position: string | null; positionCost: string | null;
  created: string | null; eliminated: string | null; reason: string | null; valued: boolean;
};
type Roster = { agents: Agent[]; capitalLabel: string };

export function parseRoster(raw: unknown): Roster | null {
  if (!isVirtualRoster(raw)) return null;
  const m = str(raw.data_mode);
  const mode = m === "TESTNET" ? "TESTNET" : m === "PAPER" ? "PAPER" : "SIM";
  const agents: Agent[] = [];
  for (const value of raw.agents) {
    const agent = readRosterAgent(value);
    if (!agent) continue;
    const { raw: a, id, status, instrument } = agent;
    if (!instrument || (status !== "ACTIVE" && status !== "ELIMINATED")) continue;
    const kind: Kind = agent.kind === "tradingview" ? "tradingview" : "own";
    const book = rec(a.book);
    agents.push({
      id, name: str(a.name), floor: isB3(instrument) ? "xp" : isUs(instrument) ? "us" : "binance", kind,
      kindLabel: kind === "tradingview" ? "TradingView" : "estratégia própria",
      symbol: short(instrument), status,
      equity: finiteDecimal(a.equity_brl), pnl: finiteDecimal(a.pnl_brl),
      realized: finiteDecimal(book.realized_pnl), fees: finiteDecimal(book.fees),
      generation: num(a.generation),
      survival: finiteDecimal(a.survival_multiplier), position: decimalOrZero(book.position_quantity), positionCost: finiteDecimal(book.position_cost),
      created: str(a.created_at), eliminated: str(a.eliminated_at), reason: str(a.elimination_reason),
      valued: str(a.valuation) === "MARKED",
    });
  }
  const capitalLabel = mode === "TESTNET" ? "capital virtual (testnet)" : mode === "PAPER" ? "capital virtual (paper)" : "capital virtual (sim)";
  return { agents, capitalLabel };
}

// ---------- formatting ----------
const thousands = (s: string) => s.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
/** "R$ 1.203,41" from a decimal string (exact, via fmt2); "R$ —" without one. */
export function brl(v: string | null, signed = false): string {
  if (v === null) return "R$ —";
  const t = fmt2(v);
  if (t === "—") return "R$ —";
  const neg = t.startsWith("-");
  const [whole, frac] = (neg ? t.slice(1) : t).split(".");
  return `${neg ? "-" : signed && t !== "0.00" ? "+" : ""}R$ ${thousands(whole)},${frac}`;
}
export const sign = (v: string | null): -1 | 0 | 1 => (v === null || /^-?0*(\.0*)?$/.test(v) ? 0 : v.startsWith("-") ? -1 : 1);

/** Display daily loss using start-of-day equity, capped at the account's reference capital. */
export function dailyLoss(account: LedgerAccount): number | null {
  if (account.exposure === null || account.equity === null || account.startOfDay === null) return null;
  const equity = Number(account.equity), start = Number(account.startOfDay), reference = Number(account.reference);
  if (!Number.isFinite(equity) || !Number.isFinite(start) || start <= 0) return null;
  const base = Number.isFinite(reference) && reference > 0 ? Math.min(start, reference) : start;
  return Math.max(0, (start - equity) / base);
}
