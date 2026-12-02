/** Regra do paywall: o acesso usa o plano gravado no Supabase pelo Mercado Pago. */
export type AccessProfile = {
  status?: string | null;
  has_active_subscription?: boolean | null;
  is_vip?: boolean | null;
  vip_expires_at?: string | null;
  plan_type?: string | null;
  plan_expires_at?: string | null;
};

export type RenewalReminder = {
  planType: 'monthly' | 'yearly';
  expiresAt: string;
  daysRemaining: number;
};

const DAY_IN_MS = 24 * 60 * 60 * 1000;

function hasPaidStatus(profile: AccessProfile): boolean {
  return profile.status === 'active' || profile.has_active_subscription === true;
}

function expirationTime(value: string | null | undefined): number | null {
  if (!value) return null;
  const time = new Date(value).getTime();
  return Number.isFinite(time) ? time : null;
}

/** VIP manual: is_vip true e sem validade ou validade no futuro. */
export function isVipActive(profile: AccessProfile | null | undefined, now: Date = new Date()): boolean {
  if (!profile || profile.is_vip !== true) return false;
  const expiresAt = expirationTime(profile.vip_expires_at);
  if (!profile.vip_expires_at) return true;
  return expiresAt !== null && expiresAt > now.getTime();
}

/** Acesso ao app: plano pago válido OU VIP válido. E-mail confirmado sozinho não libera. */
export function hasAppAccess(profile: AccessProfile | null | undefined, now: Date = new Date()): boolean {
  return isSubscriptionActive(profile, now) || isVipActive(profile, now);
}

/**
 * Vitalício não expira. Mensal e anual são avulsos e dependem de plan_expires_at;
 * um indicador legado de assinatura ativa nunca ignora uma validade vencida.
 */
export function isSubscriptionActive(profile: AccessProfile | null | undefined, now: Date = new Date()): boolean {
  if (!profile || !hasPaidStatus(profile)) return false;
  if (profile.plan_type === 'lifetime_founder') return true;

  const expiresAt = expirationTime(profile.plan_expires_at);
  if (profile.plan_type === 'monthly' || profile.plan_type === 'yearly') {
    return expiresAt !== null && expiresAt > now.getTime();
  }

  // Compatibilidade com registros antigos que não possuem plan_type.
  if (profile.plan_expires_at) return expiresAt !== null && expiresAt > now.getTime();
  return true;
}

/** Identifica apenas Mensal/Anual cuja data de validade já passou. */
export function isTimedPlanExpired(profile: AccessProfile | null | undefined, now: Date = new Date()): boolean {
  if (!profile || (profile.plan_type !== 'monthly' && profile.plan_type !== 'yearly')) return false;
  const expiresAt = expirationTime(profile.plan_expires_at);
  return expiresAt !== null && expiresAt <= now.getTime();
}

/** Aviso somente para Mensal/Anual ativos a cinco dias ou menos do vencimento. */
export function getRenewalReminder(profile: AccessProfile | null | undefined, now: Date = new Date()): RenewalReminder | null {
  if (!profile || !hasPaidStatus(profile) || (profile.plan_type !== 'monthly' && profile.plan_type !== 'yearly')) return null;
  const expiresAt = expirationTime(profile.plan_expires_at);
  if (expiresAt === null) return null;

  const daysRemaining = Math.ceil((expiresAt - now.getTime()) / DAY_IN_MS);
  if (daysRemaining <= 0 || daysRemaining > 5) return null;
  return { planType: profile.plan_type, expiresAt: profile.plan_expires_at as string, daysRemaining };
}

/** Rotas acessíveis sem assinatura ativa. */
export const PAYWALL_ALLOWED_PATHS = ['/planos'];

export function isPaywallAllowedPath(pathname: string): boolean {
  return PAYWALL_ALLOWED_PATHS.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}
