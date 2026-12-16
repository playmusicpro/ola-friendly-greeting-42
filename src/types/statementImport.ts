export type FinancialContext = 'career' | 'personal';
export type StatementDirection = 'in' | 'out';

export type StatementImportBatch = {
  id: string;
  fileName: string;
  fileFormat: 'csv' | 'ofx' | 'txt';
  context: FinancialContext;
  periodStart: string | null;
  periodEnd: string | null;
  status: 'processing' | 'preview' | 'confirmed' | 'undone' | 'failed';
  totalRows: number;
  selectedCount: number;
  importedCount: number;
  linkedCount: number;
  duplicateCount: number;
  matchedCount: number;
  aiStatus: 'pending' | 'completed' | 'partial' | 'fallback';
  createdAt: string;
  confirmedAt: string | null;
  undoneAt: string | null;
};

export type StatementImportItem = {
  id: string;
  lineNumber: number;
  date: string;
  description: string;
  originalDescription: string;
  amount: number;
  direction: StatementDirection;
  externalId: string | null;
  category: string;
  context: FinancialContext;
  ownTransfer: boolean;
  duplicate: boolean;
  match: { type: 'show' | 'income' | 'expense' | 'musician'; id: string; label: string } | null;
  selected: boolean;
  action: 'import' | 'link';
};

export type StatementImportAnalysis = {
  batch: StatementImportBatch;
  items: StatementImportItem[];
  warning: string | null;
  skippedRows: number;
};
