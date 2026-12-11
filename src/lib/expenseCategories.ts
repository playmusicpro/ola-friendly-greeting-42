/** Categorias de gasto: padrões do app + personalizadas do músico (tabela expense_categories). */
export type CustomExpenseCategory = { id: string; name: string; color: string };

export const builtinExpenseOptions = [
  { value: 'combustivel', label: 'Combustível' },
  { value: 'roupas', label: 'Visual e cuidados pessoais' },
  { value: 'equipamentos', label: 'Equipamentos' },
  { value: 'alimentacao', label: 'Alimentação' },
  { value: 'transporte', label: 'Transporte' },
  { value: 'manutencao', label: 'Manutenção' },
  { value: 'prolabore', label: 'Pró-labore' },
  { value: 'outros', label: 'Outros' },
] as const;

/** Paleta das personalizadas, distinta das 5 cores fixas (ciano, âmbar, violeta, esmeralda, rosa). */
export const customCategoryPalette = ['#3B82F6', '#F97316', '#84CC16', '#EAB308', '#14B8A6', '#A855F7', '#EF4444', '#06B6D4', '#D946EF', '#22C55E', '#F59E0B', '#6366F1'] as const;

export const normalizeCategoryName = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase();

/** Primeira cor da paleta ainda não usada; se todas usadas, gira pela quantidade. */
export function autoCategoryColor(used: string[]): string {
  const taken = new Set(used.map(c => c.toUpperCase()));
  return customCategoryPalette.find(c => !taken.has(c)) ?? customCategoryPalette[used.length % customCategoryPalette.length];
}

export function validateCategoryName(name: string, existing: CustomExpenseCategory[]): string | null {
  const clean = name.trim();
  if (clean.length < 2) return 'Use pelo menos 2 letras.';
  if (clean.length > 40) return 'Use no máximo 40 caracteres.';
  const key = normalizeCategoryName(clean);
  if (builtinExpenseOptions.some(o => normalizeCategoryName(o.label) === key || o.value === key)) return 'Essa categoria já existe.';
  if (existing.some(c => normalizeCategoryName(c.name) === key)) return 'Essa categoria já existe.';
  return null;
}

/** Pró-labore é a categoria nativa (ou personalizada com o mesmo nome) das retiradas do músico para si. */
export const isProLaboreCategory = (categoria: string) => ['prolabore', 'pro-labore', 'pro labore'].includes(normalizeCategoryName(categoria ?? ''));

/** Soma automática do pró-labore no intervalo, a partir das despesas lançadas nessa categoria. */
export function calculateProLabore(expenses: { categoria: string; valor: number; data: string }[], start: string, end: string) {
  const rows = expenses.filter(e => isProLaboreCategory(e.categoria) && e.data >= start && e.data <= end);
  return { total: rows.reduce((sum, e) => sum + (Number(e.valor) || 0), 0), count: rows.length };
}
