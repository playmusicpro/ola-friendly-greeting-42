import type {} from "../_shared/ai-gateway/models.d.ts";
import { z } from "npm:zod@3.25.76";
import { corsHeaders, getAdminClient, getPublicClient, json } from "../_shared/offers.ts";
import { decodeStatement, parseStatement, StatementParseError, type ParsedStatementRow } from "../_shared/statementParser.ts";
import { detectOwnTransfer, shouldSelectStatementRow, type FinancialContext } from "../_shared/statementRules.ts";
import { classifyStatementRows } from "../_shared/statementClassifier.ts";
import { findManualMatch, type ManualMovement } from "../_shared/statementMatching.ts";

const MAX_FILE_BYTES = 2 * 1024 * 1024;
const formats = new Set(["csv", "ofx", "txt"]);
const ConfirmSchema = z.object({
  action: z.literal("confirm"),
  batchId: z.string().uuid(),
  items: z.array(z.object({
    id: z.string().uuid(), selected: z.boolean(), action: z.enum(["import", "link"]).default("import"),
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), description: z.string().trim().min(2).max(240),
    amount: z.number().positive().max(999999999999), direction: z.enum(["in", "out"]),
    context: z.enum(["career", "personal"]), category: z.string().trim().min(1).max(80),
  })).max(500),
});
const ActionSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("list") }),
  z.object({ action: z.literal("undo"), batchId: z.string().uuid() }),
  ConfirmSchema,
]);

type DbRow = Record<string, any>;
async function readAll<T>(query: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: { message: string } | null }>): Promise<T[]> {
  const rows: T[] = [];
  for (let from = 0; ; from += 500) {
    const { data, error } = await query(from, from + 499);
    if (error) throw new Error(error.message);
    rows.push(...(data ?? []));
    if (!data || data.length < 500) return rows;
  }
}

const shiftDate = (date: string, amount: number) => {
  const value = new Date(`${date}T12:00:00Z`); value.setUTCDate(value.getUTCDate() + amount);
  return value.toISOString().slice(0, 10);
};

const clientBatch = (row: DbRow) => ({
  id: row.id, fileName: row.file_name, fileFormat: row.file_format, context: row.financial_context,
  periodStart: row.period_start, periodEnd: row.period_end, status: row.status, totalRows: row.total_rows,
  selectedCount: row.selected_count, importedCount: row.imported_count, linkedCount: row.linked_count,
  duplicateCount: row.duplicate_count, matchedCount: row.matched_count, aiStatus: row.ai_status,
  createdAt: row.created_at, confirmedAt: row.confirmed_at, undoneAt: row.undone_at,
});

async function manualMovements(admin: ReturnType<typeof getAdminClient>, userId: string, start: string, end: string): Promise<ManualMovement[]> {
  const [incomes, expenses, shows, musicians] = await Promise.all([
    readAll<DbRow>((from, to) => admin.from("incomes").select("id,descricao,valor,data,financial_context").eq("user_id", userId).is("import_batch_id", null).gte("data", start).lte("data", end).order("data").range(from, to)),
    readAll<DbRow>((from, to) => admin.from("expenses").select("id,descricao,valor,data,financial_context").eq("user_id", userId).is("import_batch_id", null).gte("data", start).lte("data", end).order("data").range(from, to)),
    readAll<DbRow>((from, to) => admin.from("shows").select("id,title,local,date,cache,realizado,cash_tracking,deposit_received,deposit_amount,deposit_date,settled,settlement_date").eq("user_id", userId).order("date").range(from, to)),
    readAll<DbRow>((from, to) => admin.from("show_musicians").select("id,name,cache,paid_date").eq("user_id", userId).eq("paid", true).not("paid_date", "is", null).gte("paid_date", start).lte("paid_date", end).order("paid_date").range(from, to)),
  ]);
  const movements: ManualMovement[] = [
    ...incomes.map(row => ({ type: "income" as const, id: row.id, label: `Receita · ${row.descricao}`, date: row.data,
      amount: Number(row.valor), direction: "in" as const, context: row.financial_context === "personal" ? "personal" as const : "career" as const })),
    ...expenses.map(row => ({ type: "expense" as const, id: row.id, label: `Despesa · ${row.descricao}`, date: row.data,
      amount: Number(row.valor), direction: "out" as const, context: row.financial_context === "personal" ? "personal" as const : "career" as const })),
    ...musicians.map(row => ({ type: "musician" as const, id: row.id, label: `Cachê de músico · ${row.name}`, date: row.paid_date,
      amount: Number(row.cache), direction: "out" as const, context: "career" as const })),
  ];
  for (const show of shows) {
    const label = `Cachê · ${show.title || show.local}`;
    const cache = Number(show.cache);
    if (!show.cash_tracking) {
      if (show.realizado && cache > 0 && show.date >= start && show.date <= end) movements.push({ type: "show", id: show.id, label, date: show.date, amount: cache, direction: "in", context: "career" });
      continue;
    }
    const deposit = show.deposit_received ? Number(show.deposit_amount) : 0;
    if (deposit > 0 && show.deposit_date >= start && show.deposit_date <= end) movements.push({ type: "show", id: show.id, label: `${label} · sinal`, date: show.deposit_date, amount: deposit, direction: "in", context: "career" });
    const remainder = Math.max(0, cache - deposit);
    if (show.settled && remainder > 0 && show.settlement_date >= start && show.settlement_date <= end) movements.push({ type: "show", id: show.id, label: `${label} · quitação`, date: show.settlement_date, amount: remainder, direction: "in", context: "career" });
  }
  return movements;
}

async function analyze(req: Request, admin: ReturnType<typeof getAdminClient>, userId: string) {
  const form = await req.formData();
  const file = form.get("file");
  if (!(file instanceof File)) return json({ error: "Selecione um arquivo CSV, OFX ou TXT." }, 400);
  if (file.size <= 0 || file.size > MAX_FILE_BYTES) return json({ error: "O arquivo deve ter entre 1 byte e 2 MB." }, 400);
  const extension = file.name.toLowerCase().split(".").pop() ?? "";
  if (!formats.has(extension)) return json({ error: "Formato incompatível. Use um arquivo .csv, .ofx ou .txt." }, 400);
  const context: FinancialContext = form.get("context") === "personal" ? "personal" : "career";
  const ownAccountIdentifier = String(form.get("ownAccountIdentifier") ?? "").trim().slice(0, 120) || null;
  const buffer = await file.arrayBuffer();
  const digest = await crypto.subtle.digest("SHA-256", buffer);
  const fileSha256 = [...new Uint8Array(digest)].map(byte => byte.toString(16).padStart(2, "0")).join("");
  let parsed;
  try { parsed = parseStatement(decodeStatement(buffer, extension as "csv" | "ofx" | "txt"), extension as "csv" | "ofx" | "txt"); }
  catch (error) {
    if (error instanceof StatementParseError) return json({ error: error.message }, 422);
    throw error;
  }
  const rows: ParsedStatementRow[] = parsed.rows;
  const periodStart = rows.map(row => row.date).sort()[0];
  const periodEnd = rows.map(row => row.date).sort().at(-1)!;
  const { data: batch, error: batchError } = await admin.from("statement_import_batches").insert({
    user_id: userId, file_name: file.name.slice(0, 240), file_format: extension, file_sha256: fileSha256,
    financial_context: context, own_account_identifier: ownAccountIdentifier, period_start: periodStart, period_end: periodEnd,
    status: "processing", total_rows: rows.length,
  }).select("*").single();
  if (batchError || !batch) return json({ error: "Não foi possível iniciar o lote de importação." }, 500);

  const { data: categoryRows } = await admin.from("expense_categories").select("name").eq("user_id", userId);
  const ownTransfers = new Map(rows.map(row => [row.lineNumber, row.direction === "out" && detectOwnTransfer(row.description, ownAccountIdentifier ?? "")]));
  const classification = await classifyStatementRows(rows, ownTransfers, context, (categoryRows ?? []).map(row => row.name));
  const duplicates: DbRow[] = [];
  for (let offset = 0; offset < rows.length; offset += 100) {
    const fingerprints = rows.slice(offset, offset + 100).map(row => row.fingerprint);
    const { data, error } = await admin.from("statement_import_items").select("id,fingerprint,status").eq("user_id", userId)
      .in("fingerprint", fingerprints).in("status", ["imported", "linked"]);
    if (error) throw new Error(error.message);
    duplicates.push(...(data ?? []));
  }
  const duplicateMap = new Map(duplicates.map(row => [row.fingerprint, row]));
  const movements = await manualMovements(admin, userId, shiftDate(periodStart, -3), shiftDate(periodEnd, 3));
  const itemPayload = rows.map(row => {
    const duplicate = duplicateMap.get(row.fingerprint);
    const suggestion = classification.suggestions.get(row.lineNumber)!;
    const match = findManualMatch(row, suggestion.context, movements);
    return {
      user_id: userId, batch_id: batch.id, line_number: row.lineNumber, transaction_date: row.date,
      original_description: row.description, description: row.description, amount: row.amount, direction: row.direction,
      external_id: row.externalId, fingerprint: row.fingerprint, suggested_category: suggestion.category,
      suggested_context: suggestion.context, is_own_transfer: ownTransfers.get(row.lineNumber) ?? false,
      duplicate_of_item_id: duplicate?.id ?? null, match_type: match?.type ?? null, match_id: match?.id ?? null,
      match_label: match?.label ?? null, status: "pending",
    };
  });
  const { data: inserted, error: itemsError } = await admin.from("statement_import_items").insert(itemPayload).select("*");
  if (itemsError || !inserted) {
    await admin.from("statement_import_batches").update({ status: "failed", error_message: "Falha ao salvar a revisão." }).eq("id", batch.id);
    return json({ error: "Não foi possível preparar a revisão do extrato." }, 500);
  }
  const duplicateCount = itemPayload.filter(row => row.duplicate_of_item_id).length;
  const matchedCount = itemPayload.filter(row => row.match_id && !row.duplicate_of_item_id).length;
  const { data: completed, error: completeError } = await admin.from("statement_import_batches").update({
    status: "preview", ai_status: classification.status, duplicate_count: duplicateCount, matched_count: matchedCount,
  }).eq("id", batch.id).select("*").single();
  if (completeError) throw new Error(completeError.message);
  const byLine = new Map(inserted.map(row => [row.line_number, row]));
  const items = rows.map(row => {
    const saved = byLine.get(row.lineNumber)!;
    const selected = shouldSelectStatementRow(!!saved.duplicate_of_item_id, !!saved.match_id);
    return {
      id: saved.id, lineNumber: row.lineNumber, date: row.date, description: row.description,
      originalDescription: row.description, amount: row.amount, direction: row.direction, externalId: row.externalId,
      category: saved.suggested_category, context: saved.suggested_context, ownTransfer: saved.is_own_transfer,
      duplicate: !!saved.duplicate_of_item_id, match: saved.match_id ? { type: saved.match_type, id: saved.match_id, label: saved.match_label } : null,
      selected, action: saved.match_id ? "link" : "import",
    };
  });
  return json({ batch: clientBatch(completed), items, warning: classification.warning, skippedRows: parsed.skippedRows });
}

Deno.serve(async req => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Use POST." }, 405);
  const token = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "").trim();
  if (!token) return json({ error: "Faça login para importar um extrato." }, 401);
  const { data: authData, error: authError } = await getPublicClient().auth.getUser(token);
  if (authError || !authData.user) return json({ error: "Sua sessão expirou. Entre novamente." }, 401);
  const admin = getAdminClient();
  const userId = authData.user.id;
  try {
    if ((req.headers.get("content-type") ?? "").includes("multipart/form-data")) return await analyze(req, admin, userId);
    const parsed = ActionSchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return json({ error: "Revise os dados enviados.", details: parsed.error.flatten().fieldErrors }, 400);
    const body = parsed.data;
    if (body.action === "list") {
      const { data, error } = await admin.from("statement_import_batches").select("*").eq("user_id", userId).order("created_at", { ascending: false }).limit(10);
      if (error) throw new Error(error.message);
      return json({ batches: (data ?? []).map(clientBatch), ownAccountIdentifier: data?.find(row => row.own_account_identifier)?.own_account_identifier ?? "" });
    }
    if (body.action === "undo") {
      const { data, error } = await admin.rpc("undo_statement_import", { p_user_id: userId, p_batch_id: body.batchId });
      if (error) return json({ error: error.message }, 400);
      return json({ result: data });
    }
    const { data, error } = await admin.rpc("confirm_statement_import", { p_user_id: userId, p_batch_id: body.batchId, p_items: body.items });
    if (error) return json({ error: error.message }, 400);
    return json({ result: data });
  } catch (error) {
    console.error("[statement-import]", error instanceof Error ? error.message : "erro desconhecido");
    return json({ error: "Não foi possível processar o extrato. Tente novamente sem fechar esta tela." }, 500);
  }
});
