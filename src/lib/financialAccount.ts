import type { FinancialPeriodInput } from '@/lib/financialPeriod';
import type { Income } from '@/types';
import { normalizeCategoryName } from '@/lib/expenseCategories';
import type { FinancialContext } from '@/types/statementImport';

export const financialAccountLabels: Record<FinancialContext, string> = {
  career: 'Minha Carreira / PJ',
  personal: 'Pessoal (PF)',
};

/** Isola as duas contas sem misturar despesas PF com a operação dos shows. */
export function financialInputForAccount(input: FinancialPeriodInput, account: FinancialContext): FinancialPeriodInput {
  const inAccount = (row: { financialContext?: FinancialContext }) => (row.financialContext ?? 'career') === account;
  return {
    ...input,
    shows: account === 'career' ? input.shows : [],
    expenses: input.expenses.filter(inAccount),
    generalExpenses: input.generalExpenses.filter(inAccount),
    fixedExpenses: account === 'career' ? input.fixedExpenses : [],
    incomes: input.incomes.filter(inAccount),
    goalMovements: account === 'career' ? input.goalMovements : [],
    piggyBanks: account === 'career' ? input.piggyBanks : [],
    includeInternalTransfers: account === 'personal',
  };
}

export function isProLaboreIncome(income: Income) {
  return (income.financialContext ?? 'career') === 'personal'
    && (income.internalTransfer === true || normalizeCategoryName(income.category ?? '') === 'prolabore');
}
