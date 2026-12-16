import type { FinancialContext } from "./statementRules.ts";
import type { StatementDirection } from "./statementParser.ts";

export type ManualMovement = {
  type: "show" | "income" | "expense" | "musician";
  id: string;
  label: string;
  date: string;
  amount: number;
  direction: StatementDirection;
  context: FinancialContext;
};

export type ManualMatch = { type: ManualMovement["type"]; id: string; label: string };

const days = (a: string, b: string) => Math.abs(new Date(`${a}T12:00:00Z`).getTime() - new Date(`${b}T12:00:00Z`).getTime()) / 86400000;

export function findManualMatch(row: { date: string; amount: number; direction: StatementDirection }, context: FinancialContext, movements: ManualMovement[]): ManualMatch | null {
  const tolerance = Math.max(0.05, row.amount * 0.0001);
  const candidates = movements.filter(movement => movement.direction === row.direction && movement.context === context
    && days(row.date, movement.date) <= 3 && Math.abs(row.amount - movement.amount) <= tolerance);
  candidates.sort((a, b) => {
    const score = (movement: ManualMovement) => Math.abs(row.amount - movement.amount) * 100 + days(row.date, movement.date);
    return score(a) - score(b) || a.date.localeCompare(b.date);
  });
  const match = candidates[0];
  return match ? { type: match.type, id: match.id, label: match.label } : null;
}
