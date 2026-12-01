import { describe, it, expect } from 'vitest';
import { buildContractMessage, whatsappDigits } from './contractWhatsapp';

describe('contract WhatsApp', () => {
  it('normaliza telefone brasileiro', () => {
    expect(whatsappDigits('(11) 98765-4321')).toBe('5511987654321');
    expect(whatsappDigits('+55 11 98765-4321')).toBe('5511987654321');
    expect(whatsappDigits('123')).toBeNull();
  });
  it('preenche evento, data e assinatura', () => {
    const m = buildContractMessage({ event: 'Casamento Ana', date: '2026-12-20', start: '20:00', venue: 'Villa', fee: 2000, client: { full_name: 'Ana Souza' } as never, contractor: { full_name: 'João Silva' } as never }, true);
    expect(m).toContain('Olá, Ana!');
    expect(m).toContain('contrato assinado');
    expect(m).toContain('20/12/2026');
    expect(m).not.toContain('R$');
    expect(m).toMatch(/\*João Silva\*$/);
    expect(m).not.toContain(' - ');
  });
  it('usa referência ao comprovante', () => {
    expect(buildContractMessage({ event: 'Show', date: '2026-01-05' }, false, 'receipt')).toContain('comprovante de prestação de serviço referente ao evento *Show* realizado em 05/01/2026');
  });
});
