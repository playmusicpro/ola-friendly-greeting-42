import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import type { FinancialContext, StatementImportAnalysis, StatementImportBatch, StatementImportItem } from '@/types/statementImport';

async function readableError(error: unknown): Promise<Error> {
  const candidate = error as { message?: string; context?: { json?: () => Promise<{ error?: string }> } };
  try {
    const body = await candidate.context?.json?.();
    if (body?.error) return new Error(body.error);
  } catch { /* Mantém a mensagem original quando a resposta não tem JSON. */ }
  return new Error(candidate?.message || 'Não foi possível concluir a operação.');
}

async function invoke<T>(body: unknown): Promise<T> {
  const { data, error } = await supabase.functions.invoke('statement-import', { body });
  if (error) throw await readableError(error);
  if (data?.error) throw new Error(data.error);
  return data as T;
}

export function useStatementImports() {
  const { user } = useAuth();
  const userId = user?.id ?? null;
  const queryClient = useQueryClient();
  const key = ['playpro', 'statement-imports', userId];

  const listQuery = useQuery({
    queryKey: key,
    enabled: !!userId,
    queryFn: () => invoke<{ batches: StatementImportBatch[]; ownAccountIdentifier: string }>({ action: 'list' }),
  });

  const analyze = useMutation({
    mutationFn: (input: { file: File; context: FinancialContext; ownAccountIdentifier: string }) => {
      const body = new FormData();
      body.append('file', input.file);
      body.append('context', input.context);
      body.append('ownAccountIdentifier', input.ownAccountIdentifier);
      return invoke<StatementImportAnalysis>(body);
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: key }),
  });

  const refreshFinancialData = async () => {
    await queryClient.invalidateQueries({ queryKey: ['playpro'] });
  };

  const confirm = useMutation({
    mutationFn: (input: { batchId: string; items: StatementImportItem[] }) => invoke<{ result: { imported: number; linked: number } }>({
      action: 'confirm', batchId: input.batchId,
      items: input.items.map(item => ({
        id: item.id, selected: item.selected, action: item.action, date: item.date,
        description: item.description, amount: item.amount, direction: item.direction,
        context: item.context, category: item.category,
      })),
    }),
    onSuccess: refreshFinancialData,
  });

  const undo = useMutation({
    mutationFn: (batchId: string) => invoke<{ result: { expenses: number; incomes: number } }>({ action: 'undo', batchId }),
    onSuccess: refreshFinancialData,
  });

  return {
    batches: listQuery.data?.batches ?? [],
    ownAccountIdentifier: listQuery.data?.ownAccountIdentifier ?? '',
    isLoading: listQuery.isLoading,
    error: listQuery.error,
    analyze,
    confirm,
    undo,
  };
}
