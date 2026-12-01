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
  const artist = d.contractor?.full_name?.trim() || '';
  const event = d.event?.trim() || '';
  const when = d.date ? fmtDate(d.date) : '';

  if (model === 'receipt') {
    const helper = artist
      ? `Sou o assistente pessoal do ${artist} e estava aguardando a assinatura digital dele`
      : 'Sou o assistente pessoal e estava aguardando a assinatura digital';
    const reference = [event ? `referente ao evento *${event}*` : 'referente ao evento', when ? `em ${when}` : ''].filter(Boolean).join(' ');
    return [
      `Olá${client ? `, ${client}` : ''}! ${helper} para enviar seu comprovante ${reference}.`,
      '',
      'Qualquer dúvida, estou à disposição.',
    ].join('\n');
  }

  const doc = signed ? 'o contrato assinado' : 'o contrato';
  const whenC = when ? ` do dia ${when}` : '';
  return [
    `Olá${client ? `, ${client}` : ''}! Tudo bem?`,
    '',
    `Segue em anexo ${doc} referente ao evento *${event || 'apresentação musical'}*${whenC}. Todos os detalhes constam no PDF.`,
    '',
    'Atenciosamente,',
    `*${artist || 'Equipe Play Pro'}*`,
  ].join('\n');
}
