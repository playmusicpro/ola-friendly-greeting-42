import type { ParsedStatementRow, StatementDirection } from "./statementParser.ts";
import { normalizeStatementText } from "./statementParser.ts";

export type FinancialContext = "career" | "personal";
export type StatementClassification = { category: string; context: FinancialContext; ownTransfer: boolean };

/** Duplicatas e correspondências exigem decisão explícita; somente itens novos entram marcados. */
export const shouldSelectStatementRow = (duplicate: boolean, hasManualMatch: boolean) => !duplicate && !hasManualMatch;

export function detectOwnTransfer(description: string, ownAccountIdentifier: string): boolean {
  const text = normalizeStatementText(description);
  if (/\b(conta propria|minha conta|minhas contas|entre contas proprias)\b/.test(text)) return true;
  const identifier = ownAccountIdentifier.trim();
  if (!identifier) return false;
  const identifierDigits = identifier.replace(/\D/g, "");
  if (identifierDigits.length >= 5) return description.replace(/\D/g, "").includes(identifierDigits);
  const keyword = normalizeStatementText(identifier);
  return keyword.length >= 3 && text.includes(keyword);
}

export function fallbackClassification(row: Pick<ParsedStatementRow, "description" | "direction">, context: FinancialContext, ownTransfer = false): StatementClassification {
  const text = normalizeStatementText(row.description);
  if (ownTransfer) return { category: context === "career" ? "prolabore" : "outros", context, ownTransfer: true };
  let category = "outros";
  if (row.direction === "in") {
    if (/aula|professor|ensino/.test(text)) category = "aulas";
    else if (/freela|bico/.test(text)) category = "freelance";
    else if (/cache|show|evento|apresentacao|festa|casamento/.test(text)) category = "cache";
  } else if (/combustivel|gasolina|etanol|alcool|posto/.test(text)) category = "combustivel";
  else if (/restaurante|lanche|refeicao|alimentacao|mercado|padaria/.test(text)) category = "alimentacao";
  else if (/equipamento|instrumento|corda|palheta|amplificador/.test(text)) category = "equipamentos";
  else if (/uber|99 |taxi|transporte|pedagio|estacionamento/.test(text)) category = "transporte";
  else if (/manutencao|oficina|reparo|luthier/.test(text)) category = "manutencao";
  else if (/roupa|calcado|visual|barbearia|salao/.test(text)) category = "roupas";
  else if (/musico|baterista|guitarrista|baixista|tecladista|cantor/.test(text)) category = "musicos";
  return { category, context, ownTransfer: false };
}

export function safeClassification(category: string, context: FinancialContext, rowDirection: StatementDirection, ownTransfer: boolean, fallback: StatementClassification, allowedCategories: Set<string>): StatementClassification {
  if (ownTransfer) return { category: context === "career" ? "prolabore" : "outros", context, ownTransfer: true };
  const safeCategory = allowedCategories.has(category) ? category : fallback.category;
  return { category: safeCategory === "prolabore" ? "outros" : safeCategory, context, ownTransfer: false };
}
