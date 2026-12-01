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
  it('usa o tom de assistente pessoal no comprovante', () => {
    const m = buildContractMessage({ event: 'Show', date: '2026-01-05', client: { full_name: 'Ana Souza' } as never, contractor: { full_name: 'João Silva' } as never }, false, 'receipt');
    expect(m).toBe('Olá, Ana! Sou o assistente pessoal do João Silva e estava aguardando a assinatura digital dele para enviar seu comprovante referente ao evento *Show* em 05/01/2026.\n\nQualquer dúvida, estou à disposição.');
    expect(m).not.toContain('R$');
    expect(m).not.toMatch(/[-–—]/);
  });
  it('ajusta a frase do comprovante sem contratante, músico ou data', () => {
    expect(buildContractMessage({ date: '2026-03-08' }, false, 'receipt')).toBe('Olá! Sou o assistente pessoal e estava aguardando a assinatura digital para enviar seu comprovante referente ao evento em 08/03/2026.\n\nQualquer dúvida, estou à disposição.');
    expect(buildContractMessage({ event: 'Casamento', client: { full_name: 'Ana' } as never }, true, 'receipt')).toBe('Olá, Ana! Sou o assistente pessoal e estava aguardando a assinatura digital para enviar seu comprovante referente ao evento *Casamento*.\n\nQualquer dúvida, estou à disposição.');
  });
});
