import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import type { CustomExpenseCategory } from '@/lib/expenseCategories';

export function useExpenseCategories() {
  const { user } = useAuth();
  const userId = user?.id ?? null;
  const qc = useQueryClient();
  const key = ['playpro', 'expense_categories', userId];
  const query = useQuery({
    queryKey: key, enabled: !!userId,
    queryFn: async (): Promise<CustomExpenseCategory[]> => {
      const { data, error } = await supabase.from('expense_categories').select('id, name, color').eq('user_id', userId ?? '').order('created_at');
      if (error) throw error;
      return data ?? [];
    },
  });
  const create = useMutation({
    mutationFn: async (input: { name: string; color: string }) => {
      if (!userId) throw new Error('Entre na sua conta para criar categorias.');
      const { data, error } = await supabase.from('expense_categories').insert({ user_id: userId, name: input.name.trim(), color: input.color }).select('id, name, color').single();
      if (error) throw new Error(error.code === '23505' ? 'Essa categoria já existe.' : error.message);
      return data as CustomExpenseCategory;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: key }),
  });
  return { categories: query.data ?? [], createCategory: create.mutateAsync, creating: create.isPending };
}
