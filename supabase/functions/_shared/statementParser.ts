export type StatementDirection = "in" | "out";

export type ParsedStatementRow = {
  lineNumber: number;
  date: string;
  description: string;
  amount: number;
  direction: StatementDirection;
  externalId: string | null;
  fingerprint: string;
};

export type ParsedStatement = { rows: ParsedStatementRow[]; skippedRows: number };

export class StatementParseError extends Error {
  constructor(message: string) { super(message); this.name = "StatementParseError"; }
}

export const normalizeStatementText = (value: string) => value
  .normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

const compactText = (value: string) => value.replace(/\s+/g, " ").trim();

export function parseStatementDate(raw: string): string | null {
  const value = raw.trim();
  let year: number, month: number, day: number;
  const match = value.match(/^(\d{4})[-/]?(\d{2})[-/]?(\d{2})/);
  if (match) { year = Number(match[1]); month = Number(match[2]); day = Number(match[3]); }
  else {
    const matchBr = value.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})/);
    if (!matchBr) return null;
    day = Number(matchBr[1]); month = Number(matchBr[2]); year = Number(matchBr[3]);
  }
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return null;
  return `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

export function parseStatementAmount(raw: string): number | null {
  let value = raw.trim().replace(/R\$|\s/gi, "");
  if (!value) return null;
  let negative = /^-|\($|\)\s*$/.test(value) || /[Dd]$/.test(value);
  if (/^[+(]?-/.test(value) || /^\(.*\)$/.test(value)) negative = true;
  if (/^[+]?.*[Cc]$/.test(value)) negative = false;
  value = value.replace(/[()+\-DCdc]/g, "");
  const comma = value.lastIndexOf(",");
  const dot = value.lastIndexOf(".");
  if (comma >= 0 && dot >= 0) {
    if (comma > dot) value = value.replace(/\./g, "").replace(",", ".");
    else value = value.replace(/,/g, "");
  } else if (comma >= 0) {
    value = /,\d{1,2}$/.test(value) ? value.replace(/\./g, "").replace(",", ".") : value.replace(/,/g, "");
  } else if ((value.match(/\./g) ?? []).length > 1) value = value.replace(/\./g, "");
  else if (/\.\d{3}$/.test(value)) value = value.replace(".", "");
  if (!/^\d+(\.\d+)?$/.test(value)) return null;
  const amount = Number(value);
  if (!Number.isFinite(amount)) return null;
  return negative ? -Math.abs(amount) : Math.abs(amount);
}

function hash(value: string): string {
  let result = 2166136261;
  for (let i = 0; i < value.length; i++) {
    result ^= value.charCodeAt(i);
    result = Math.imul(result, 16777619);
  }
  return (result >>> 0).toString(16).padStart(8, "0");
}

export function statementFingerprint(date: string, description: string, amount: number, externalId: string | null): string {
  if (externalId) return `id:${externalId.trim().toLowerCase()}`;
  return `row:${hash(`${date}|${Math.round(Math.abs(amount) * 100)}|${normalizeStatementText(description)}`)}`;
}

function parseDelimited(content: string, delimiter: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [], field = "", quoted = false;
  for (let i = 0; i < content.length; i++) {
    const char = content[i];
    if (char === '"') {
      if (quoted && content[i + 1] === '"') { field += '"'; i++; }
      else quoted = !quoted;
    } else if (char === delimiter && !quoted) { row.push(field); field = ""; }
    else if ((char === "\n" || char === "\r") && !quoted) {
      if (char === "\r" && content[i + 1] === "\n") i++;
      row.push(field); field = "";
      if (row.some(cell => cell.trim())) rows.push(row);
      row = [];
    } else field += char;
  }
  row.push(field);
  if (row.some(cell => cell.trim())) rows.push(row);
  if (quoted) throw new StatementParseError("O arquivo tem um campo entre aspas que não foi fechado.");
  return rows;
}

function delimiterFor(content: string): string {
  const line = content.split(/\r?\n/).find(row => row.trim()) ?? "";
  const candidates = [";", "\t", ",", "|"];
  return candidates.sort((a, b) => line.split(b).length - line.split(a).length)[0] ?? ";";
}

const aliases = {
  date: ["data", "data movimento", "data da transacao", "date", "dtposted", "dtpost"],
  description: ["descricao", "descricao da transacao", "historico", "memo", "name", "description", "detalhes", "identificacao"],
  amount: ["valor", "valor da transacao", "amount", "trnamt", "quantia"],
  direction: ["tipo", "type", "natureza", "entrada saida", "debito credito"],
  debit: ["debito", "debit", "saida", "valor debito"],
  credit: ["credito", "credit", "entrada", "valor credito"],
  externalId: ["fitid", "id", "identificador", "documento", "nsu", "transaction id"],
};

function headerIndex(headers: string[], kind: keyof typeof aliases): number {
  return headers.findIndex(header => aliases[kind].includes(normalizeStatementText(header)));
}

function directionFrom(raw: string, signedAmount: number): StatementDirection | null {
  const type = normalizeStatementText(raw);
  if (/^(d|db|debit|debito|saida|pagamento|pix enviado|transferencia enviada)/.test(type)) return "out";
  if (/^(c|cr|credit|credito|entrada|recebimento|pix recebido|transferencia recebida)/.test(type)) return "in";
  return signedAmount < 0 ? "out" : "in";
}

function isBalance(description: string): boolean {
  const text = normalizeStatementText(description);
  return /^(saldo|saldo anterior|saldo atual|saldo final|saldo disponivel|balance|total do periodo)$/.test(text);
}

function buildRow(lineNumber: number, dateRaw: string, descriptionRaw: string, amountRaw: string, directionRaw: string, externalId: string | null): ParsedStatementRow | null {
  const date = parseStatementDate(dateRaw);
  const signedAmount = parseStatementAmount(amountRaw);
  const description = compactText(descriptionRaw).slice(0, 240);
  if (!date || signedAmount === null || signedAmount === 0 || description.length < 2 || isBalance(description)) return null;
  const amount = Math.round(Math.abs(signedAmount) * 100) / 100;
  if (amount > 999999999999) return null;
  const direction = directionFrom(directionRaw, signedAmount);
  if (!direction) return null;
  const cleanExternalId = externalId?.trim().slice(0, 120) || null;
  return { lineNumber, date, description, amount, direction, externalId: cleanExternalId,
    fingerprint: statementFingerprint(date, description, amount, cleanExternalId) };
}

function parseCsv(content: string): ParsedStatement {
  const delimiter = delimiterFor(content);
  const table = parseDelimited(content.replace(/^\uFEFF/, ""), delimiter);
  if (table.length < 2) throw new StatementParseError("O arquivo precisa ter cabeçalho e pelo menos uma movimentação.");
  const headers = table[0].map(normalizeStatementText);
  const dateIndex = headerIndex(headers, "date");
  const amountIndex = headerIndex(headers, "amount");
  const debitIndex = headerIndex(headers, "debit");
  const creditIndex = headerIndex(headers, "credit");
  const hasHeader = dateIndex >= 0 && (amountIndex >= 0 || debitIndex >= 0 || creditIndex >= 0);
  const descriptionIndex = hasHeader ? headerIndex(headers, "description") : 1;
  const directionIndex = hasHeader ? headerIndex(headers, "direction") : -1;
  const externalIdIndex = hasHeader ? headerIndex(headers, "externalId") : -1;
  if (hasHeader && descriptionIndex < 0) throw new StatementParseError("Não encontrei a coluna de descrição ou histórico.");
  const start = hasHeader ? 1 : 0;
  const rows: ParsedStatementRow[] = [];
  let skippedRows = 0;
  for (let index = start; index < table.length; index++) {
    const row = table[index];
    let parsed: ParsedStatementRow | null = null;
    if (!hasHeader) parsed = buildRow(index + 1, row[0] ?? "", row[1] ?? "", row[2] ?? "", row[3] ?? "", row[4] ?? null);
    else {
      const debit = debitIndex >= 0 ? parseStatementAmount(row[debitIndex] ?? "") : null;
      const credit = creditIndex >= 0 ? parseStatementAmount(row[creditIndex] ?? "") : null;
      if (debit && credit) { skippedRows++; continue; }
      const amountRaw = amountIndex >= 0 ? row[amountIndex] ?? "" : debit ? `-${Math.abs(debit)}` : credit ? String(Math.abs(credit)) : "";
      parsed = buildRow(index + 1, row[dateIndex] ?? "", row[descriptionIndex] ?? "", amountRaw,
        directionIndex >= 0 ? row[directionIndex] ?? "" : debit ? "debito" : credit ? "credito" : "",
        externalIdIndex >= 0 ? row[externalIdIndex] ?? null : null);
    }
    if (parsed) rows.push(parsed); else skippedRows++;
  }
  return { rows, skippedRows };
}

function ofxValue(block: string, tag: string): string {
  const match = block.match(new RegExp(`<${tag}(?:\\s[^>]*)?>([^<]*)`, "i"));
  return match?.[1]?.trim() ?? "";
}

function parseOfx(content: string): ParsedStatement {
  const blocks = content.match(/<STMTTRN\b[^>]*>[\s\S]*?(?=<STMTTRN\b|<\/BANKTRANLIST|<\/STMTTRN>|$)/gi) ?? [];
  const rows: ParsedStatementRow[] = [];
  let skippedRows = 0;
  blocks.forEach((block, index) => {
    const type = ofxValue(block, "TRNTYPE");
    const description = [ofxValue(block, "NAME"), ofxValue(block, "MEMO")].filter(Boolean).join(" · ");
    const parsed = buildRow(index + 1, ofxValue(block, "DTPOSTED"), description, ofxValue(block, "TRNAMT"), type, ofxValue(block, "FITID") || null);
    if (parsed) rows.push(parsed); else skippedRows++;
  });
  if (!blocks.length) throw new StatementParseError("Não encontrei movimentações OFX neste arquivo.");
  return { rows, skippedRows };
}

export function parseStatement(content: string, format: "csv" | "ofx" | "txt"): ParsedStatement {
  if (!content.trim() || content.includes("\u0000")) throw new StatementParseError("O arquivo está vazio ou não contém texto legível.");
  const result = format === "ofx" || (format === "txt" && /<STMTTRN/i.test(content)) ? parseOfx(content) : parseCsv(content);
  if (!result.rows.length) throw new StatementParseError("Não foi possível identificar data, descrição e valor das movimentações. Confira o layout do arquivo.");
  if (result.rows.length > 500) throw new StatementParseError("O limite é de 500 movimentações por importação. Divida o extrato em arquivos menores.");
  return result;
}

export function decodeStatement(buffer: ArrayBuffer, format: "csv" | "ofx" | "txt"): string {
  const bytes = new Uint8Array(buffer);
  const header = new TextDecoder("ascii").decode(bytes.slice(0, 2048));
  if (format === "ofx" && /ENCODING\s*:\s*(1252|ISO-8859-1)/i.test(header)) return new TextDecoder("windows-1252").decode(bytes);
  try { return new TextDecoder("utf-8", { fatal: true }).decode(bytes); }
  catch { return new TextDecoder("windows-1252").decode(bytes); }
}
