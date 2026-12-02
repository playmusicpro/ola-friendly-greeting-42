import { describe, it, expect } from 'vitest';
import { getRenewalReminder, isSubscriptionActive, isPaywallAllowedPath, isTimedPlanExpired } from './subscription';

describe('paywall', () => {
  it('bloqueia perfil inativo ou ausente', () => {
    expect(isSubscriptionActive({ status: 'inactive' })).toBe(false);
    expect(isSubscriptionActive({ status: 'canceled' })).toBe(false);
    expect(isSubscriptionActive(null)).toBe(false);
  });
  it('libera status active ou has_active_subscription true', () => {
    expect(isSubscriptionActive({ status: 'active' })).toBe(true);
    expect(isSubscriptionActive({ status: 'inactive', has_active_subscription: true })).toBe(true);
  });
  it('só /planos fica acessível sem assinatura', () => {
    expect(isPaywallAllowedPath('/planos')).toBe(true);
    expect(isPaywallAllowedPath('/')).toBe(false);
    expect(isPaywallAllowedPath('/repertorio')).toBe(false);
  });
});

import { hasAppAccess } from './subscription';
describe('acesso VIP', () => {
  const now = new Date('2026-11-13T12:00:00Z');
  it('VIP sem validade libera', () => expect(hasAppAccess({ status: 'inactive', is_vip: true }, now)).toBe(true));
  it('VIP com validade futura libera', () => expect(hasAppAccess({ is_vip: true, vip_expires_at: '2026-12-01T00:00:00Z' }, now)).toBe(true));
  it('VIP expirado bloqueia', () => expect(hasAppAccess({ is_vip: true, vip_expires_at: '2026-11-01T00:00:00Z' }, now)).toBe(false));
  it('sem VIP e sem assinatura bloqueia', () => expect(hasAppAccess({ status: 'inactive', is_vip: false }, now)).toBe(false));
});

describe('validade do plano pago (Mercado Pago)', () => {
  const now = new Date('2026-12-02T12:00:00Z');
  it('plano mensal vale até plan_expires_at', () => {
    expect(isSubscriptionActive({ status: 'active', plan_expires_at: '2027-01-02T12:00:00Z' }, now)).toBe(true);
    expect(isSubscriptionActive({ status: 'active', plan_expires_at: '2026-12-01T12:00:00Z' }, now)).toBe(false);
  });
  it('sem validade = vitalício para registros antigos sem plan_type', () => {
    expect(isSubscriptionActive({ status: 'active', plan_expires_at: null }, now)).toBe(true);
  });
  it('vitalício permanece ativo sem aviso, mesmo com uma data antiga preenchida', () => {
    const profile = { status: 'active', plan_type: 'lifetime_founder', plan_expires_at: '2026-12-01T12:00:00Z' };
    expect(isSubscriptionActive(profile, now)).toBe(true);
    expect(getRenewalReminder(profile, now)).toBeNull();
    expect(isTimedPlanExpired(profile, now)).toBe(false);
  });
  it('plano mensal vencido bloqueia mesmo com indicador legado de assinatura ativa', () => {
    const profile = { has_active_subscription: true, plan_type: 'monthly', plan_expires_at: '2026-12-02T11:59:59Z' };
    expect(isSubscriptionActive(profile, now)).toBe(false);
    expect(isTimedPlanExpired(profile, now)).toBe(true);
  });
  it('plano anual vencido bloqueia', () => {
    expect(isSubscriptionActive({ status: 'active', plan_type: 'yearly', plan_expires_at: '2026-12-01T12:00:00Z' }, now)).toBe(false);
  });
  it('plano mensal sem validade não é tratado como vitalício', () => {
    expect(isSubscriptionActive({ status: 'active', plan_type: 'monthly', plan_expires_at: null }, now)).toBe(false);
  });
});

describe('aviso de renovação', () => {
  const now = new Date('2026-12-02T12:00:00Z');
  it('avisa o plano mensal quando faltam exatamente 5 dias', () => {
    expect(getRenewalReminder({ status: 'active', plan_type: 'monthly', plan_expires_at: '2026-12-07T12:00:00Z' }, now)).toEqual({
      planType: 'monthly', expiresAt: '2026-12-07T12:00:00Z', daysRemaining: 5,
    });
  });
  it('avisa o plano anual quando falta 1 dia', () => {
    expect(getRenewalReminder({ status: 'active', plan_type: 'yearly', plan_expires_at: '2026-12-03T12:00:00Z' }, now)?.daysRemaining).toBe(1);
  });
  it('não avisa quando faltam 6 dias', () => {
    expect(getRenewalReminder({ status: 'active', plan_type: 'monthly', plan_expires_at: '2026-12-08T12:00:00Z' }, now)).toBeNull();
  });
  it('não avisa depois do vencimento', () => {
    expect(getRenewalReminder({ status: 'active', plan_type: 'monthly', plan_expires_at: '2026-12-02T11:59:59Z' }, now)).toBeNull();
  });
});
