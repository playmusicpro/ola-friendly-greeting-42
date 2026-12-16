import { describe, expect, it } from "vitest";
import { parseStatement, parseStatementAmount, parseStatementDate, statementFingerprint } from "../../../supabase/functions/_shared/statementParser";
import { findManualMatch } from "../../../supabase/functions/_shared/statementMatching";
import { detectOwnTransfer, fallbackClassification, safeClassification, shouldSelectStatementRow } from "../../../supabase/functions/_shared/statementRules";

describe("leitura de extratos", () => {
  it("lê CSV brasileiro com data, descrição e sinais", () => {
    const result = parseStatement("Data;Histórico;Valor\n02/12/2026;Pix recebido show;1.250,00\n03/12/2026;Posto estrada;-85,40", "csv");
    expect(result.rows).toEqual([
      expect.objectContaining({ date: "2026-12-02", description: "Pix recebido show", amount: 1250, direction: "in" }),
      expect.objectContaining({ date: "2026-12-03", amount: 85.4, direction: "out" }),
    ]);
  });

  it("lê débito e crédito em colunas separadas", () => {
    const result = parseStatement("date,description,debit,credit,fitid\n2026-12-01,Cachê,,900.00,A1\n2026-12-02,Corda,75.90,,A2", "csv");
    expect(result.rows.map(row => [row.amount, row.direction, row.externalId])).toEqual([[900, "in", "A1"], [75.9, "out", "A2"]]);
  });

  it("lê OFX com FITID e data real", () => {
    const result = parseStatement("<BANKTRANLIST><STMTTRN><TRNTYPE>CREDIT<DTPOSTED>20261203120000[-3:BRT]<TRNAMT>379.90<FITID>ABC-1<NAME>SHOW VILA</STMTTRN></BANKTRANLIST>", "ofx");
    expect(result.rows[0]).toEqual(expect.objectContaining({ date: "2026-12-03", amount: 379.9, direction: "in", externalId: "ABC-1" }));
  });

  it("ignora saldo e recusa arquivo sem movimentações", () => {
    expect(parseStatement("Data;Histórico;Valor\n01/12/2026;Saldo anterior;900,00\n02/12/2026;Pix;-10,00", "csv").rows).toHaveLength(1);
    expect(() => parseStatement("Data;Histórico;Valor\n01/12/2026;Saldo final;900,00", "csv")).toThrow("Não foi possível identificar");
  });

  it("valida datas e valores sem aceitar formato ambíguo", () => {
    expect(parseStatementDate("31/02/2026")).toBeNull();
    expect(parseStatementAmount("1.250,35")).toBe(1250.35);
    expect(parseStatementAmount("(85,40)")).toBe(-85.4);
    expect(parseStatementAmount("abc")).toBeNull();
  });

  it("usa FITID para deduplicar entre arquivos", () => {
    expect(statementFingerprint("2026-12-01", "Pix", 10, "FIT-1")).toBe(statementFingerprint("2027-01-01", "Outro", 20, "FIT-1"));
  });
});

describe("conciliação e conta própria", () => {
  it("sugere lançamento manual por valor e até três dias sem duplicar", () => {
    const match = findManualMatch({ date: "2026-12-04", amount: 900, direction: "in" }, "career", [
      { type: "show", id: "show-1", label: "Show Vila", date: "2026-12-02", amount: 900, direction: "in", context: "career" },
    ]);
    expect(match).toEqual({ type: "show", id: "show-1", label: "Show Vila" });
    expect(findManualMatch({ date: "2026-12-07", amount: 900, direction: "in" }, "career", [
      { type: "show", id: "show-1", label: "Show Vila", date: "2026-12-02", amount: 900, direction: "in", context: "career" },
    ])).toBeNull();
  });

  it("não cruza contextos nem tipos incompatíveis", () => {
    expect(findManualMatch({ date: "2026-12-04", amount: 100, direction: "out" }, "personal", [
      { type: "expense", id: "e1", label: "Posto", date: "2026-12-04", amount: 100, direction: "out", context: "career" },
    ])).toBeNull();
  });

  it("identifica conta própria por CPF ou palavra-chave", () => {
    expect(detectOwnTransfer("PIX CPF 123.456.789-00", "12345678900")).toBe(true);
    expect(detectOwnTransfer("TRANSF MINHA CONTA", "")).toBe(true);
    expect(detectOwnTransfer("PIX MARIA SILVA", "12345678900")).toBe(false);
  });

  it("deixa duplicatas e correspondências desmarcadas por padrão", () => {
    expect(shouldSelectStatementRow(false, false)).toBe(true);
    expect(shouldSelectStatementRow(true, false)).toBe(false);
    expect(shouldSelectStatementRow(false, true)).toBe(false);
  });

  it("faz ponte Carreira para PF apenas em conta própria", () => {
    expect(fallbackClassification({ description: "PIX MINHA CONTA", direction: "out" }, "career", true)).toEqual({ category: "prolabore", context: "career", ownTransfer: true });
    const safe = safeClassification("prolabore", "career", "out", false, { category: "outros", context: "career", ownTransfer: false }, new Set(["prolabore", "outros"]));
    expect(safe.category).toBe("outros");
    expect(safe.ownTransfer).toBe(false);
  });
});
