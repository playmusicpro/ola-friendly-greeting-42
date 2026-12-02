import { describe, expect, it } from "vitest";
import {
  formatBRL,
  installmentLabel,
  intervalLabel,
  isFounderPlan,
  planTitle,
} from "./billing";

/** O formatador do app usa espaço indivisível entre "R$" e o número; normaliza para comparar. */
const plain = (text: string) => text.replace(/\u00a0/g, " ");

describe("preço fixo do checkout", () => {
  it("formata os valores em reais como o app mostra", () => {
    expect(plain(formatBRL(37990))).toBe("R$ 379,90");
    expect(plain(formatBRL(2990))).toBe("R$ 29,90");
    expect(plain(formatBRL(29790))).toBe("R$ 297,90");
  });

  it("mostra a parcela de até 12x sem arredondar para baixo", () => {
    expect(plain(installmentLabel(37990))).toBe("12x de R$ 31,66");
  });

  it("distingue o lote fundador dos planos recorrentes", () => {
    expect(isFounderPlan("lifetime_founder")).toBe(true);
    expect(isFounderPlan("monthly")).toBe(false);
    expect(planTitle("lifetime_founder")).toBe("Membro Fundador");
    expect(planTitle("yearly")).toBe("Plano Anual");
    expect(intervalLabel("month")).toBe("/mês");
    expect(intervalLabel("year")).toBe("/ano");
    expect(intervalLabel(null)).toBe("");
  });
});
