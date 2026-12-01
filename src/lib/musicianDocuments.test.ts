import { describe, expect, it } from 'vitest';
import { newDocumentDraft, emptyLegalProfile, documentBalance, parseClientText, validateDocument, legalFields, legalProfileSchema } from './musicianDocuments';

const legal = { ...emptyLegalProfile(), full_name: 'Ana Silva', tax_id: '123.456.789-00', city: 'Recife', state: 'PE', pix_key: 'ana@example.test' };
const draft = () => { const value = newDocumentDraft(legal, { id: 'show-1', contractor: 'Bar Central', title: 'Noite de MPB', local: 'Bar Central', date: '2026-12-10', time: '20:00', endTime: '23:00', cache: 2000, depositAmount: 500, depositReceived: true }); return value; };
describe('Documentos musicais', () => {
  it('preenche contratado e dados reais do show, sem alterar os objetos originais', () => {
    const value = draft(); expect(value.contractor).toEqual(legal); expect(value.showId).toBe('show-1'); expect(value.client.full_name).toBe('Bar Central'); expect(value.fee).toBe(2000); expect(value.deposit).toBe(500);
    value.contractor.full_name = 'Novo nome'; expect(legal.full_name).toBe('Ana Silva');
  });
  it('sinal recebido reduz o saldo; sinal não recebido não reduz o saldo', () => {
    expect(documentBalance(draft())).toBe(1500); expect(documentBalance({ ...draft(), depositReceived: false })).toBe(2000);
  });
  it('quitação elimina o saldo a pagar', () => { expect(documentBalance({ ...draft(), settled: true })).toBe(0); });
  it('perfil jurídico inclui todos os campos pessoais, endereço e pagamento', () => {
    const required = ['full_name', 'nationality', 'marital_status', 'profession', 'rg', 'rg_issuer', 'tax_id', 'street', 'number', 'complement', 'neighborhood', 'city', 'state', 'zip_code', 'phone', 'email', 'pix_key', 'bank_details'];
    expect(legalFields.map(([key]) => key)).toEqual(required); expect(Object.keys(legalProfileSchema.parse(legal))).toHaveLength(18);
  });
  it('extrai dados do WhatsApp sem inventar dados ausentes', () => {
    expect(parseClientText('Nome: Maria Costa\nCPF: 123.456.789-00\nCidade: Natal\nTelefone: 84999999999\nE-mail: maria@example.test')).toEqual({ full_name: 'Maria Costa', tax_id: '123.456.789-00', city: 'Natal', phone: '84999999999', email: 'maria@example.test' });
    expect(parseClientText('Olá, tudo bem?')).toEqual({});
  });
  it('impede gerar documento sem partes ou dados básicos do evento', () => { expect(validateDocument({ ...draft(), client: emptyLegalProfile() })).not.toBeNull(); expect(validateDocument({ ...draft(), date: '' })).not.toBeNull(); expect(validateDocument(draft())).toBeNull(); });
  it('contrato exige documentos das partes e foro', () => { expect(validateDocument({ ...draft(), model: 'social' })).not.toBeNull(); expect(validateDocument({ ...draft(), model: 'complete', client: { ...draft().client, tax_id: '123.456.789-10' } })).toBeNull(); });
  it('recusa sinal maior que cachê e multa fora do percentual válido', () => { expect(validateDocument({ ...draft(), deposit: 2001 })).not.toBeNull(); expect(validateDocument({ ...draft(), cancellationPercent: 101 })).not.toBeNull(); });
});