import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useAdmin } from '@/hooks/useAdmin';
import { getRenewalReminder, hasAppAccess, isVipActive, type AccessProfile } from '@/lib/subscription';

/**
 * Consulta o perfil no Supabase a cada entrada e ao retornar à janela.
 * Após o checkout (?concluido=1), consulta a cada 3s até o pagamento ser confirmado.
 */
export function useSubscription(awaitingConfirmation = false) {
  const { user, isAuthenticated } = useAuth();
  const { isAdmin, isLoading: adminLoading } = useAdmin();
  const query = useQuery({
    queryKey: ['subscription', user?.id],
    enabled: isAuthenticated && !!user?.id,
    queryFn: async (): Promise<AccessProfile | null> => {
      const { data, error } = await supabase.from('profiles').select('*').eq('id', user!.id).maybeSingle();
      if (error) throw error;
      return data as AccessProfile | null;
    },
    refetchOnWindowFocus: true,
    refetchInterval: (q) => (awaitingConfirmation && !hasAppAccess(q.state.data) ? 3000 : false),
  });

  const profile = query.data ?? null;
  const subscriptionAccess = hasAppAccess(profile);
  const vipAccess = isVipActive(profile);
  return {
    profile,
    isActive: isAdmin || subscriptionAccess,
    isLoading: adminLoading || query.isLoading,
    renewalReminder: !isAdmin && !vipAccess ? getRenewalReminder(profile) : null,
  };
}
