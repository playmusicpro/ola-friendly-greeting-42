import type { DocumentDraft } from './musicianDocuments';

const fmtDate = (iso: string) => { const [y, m, d] = iso.split('-'); return y && m && d ? `${d}/${m}/${y}` : iso; };
const brl = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

/** Digits for wa.me: adds Brazil code 55 to 10/11-digit local numbers; null when unusable. */
export function whatsappDigits(phone: string | undefined | null): string | null {
  const d = (phone || '').replace(/\D/g, '');
  if (d.length === 10 || d.length === 11) return `55${d}`;
  if (d.length >= 12 && d.length <= 13) return d;
  return null;
}

export function buildContractMessage(d: Partial<DocumentDraft>, signed: boolean, model?: string): string {
  const client = d.client?.full_name?.trim().split(/\s+/)[0];
  const artist = d.contractor?.full_name?.trim() || 'Equipe Play Pro';
  const event = d.event?.trim() || 'apresentação musical';
  const doc = model === 'receipt' ? 'o comprovante de prestação de serviço' : signed ? 'o contrato assinado' : 'o contrato';
  const when = d.date ? ` realizado em ${fmtDate(d.date)}` : '';
  const whenC = d.date ? ` do dia ${fmtDate(d.date)}` : '';
  return [
    `Olá${client ? `, ${client}` : ''}! Tudo bem?`,
    '',
    `Segue em anexo ${doc} referente ao evento *${event}*${model === 'receipt' ? when : whenC}. Todos os detalhes constam no PDF.`,
    '',
    'Atenciosamente,',
    `*${artist}*`,
  ].join('\n');
}
