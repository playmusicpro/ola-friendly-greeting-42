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

export function buildContractMessage(d: Partial<DocumentDraft>, signed: boolean): string {
  const client = d.client?.full_name?.trim().split(/\s+/)[0];
  const artist = d.contractor?.full_name?.trim() || 'Equipe Play Pro';
  const event = d.event?.trim() || 'apresentação musical';
  const when = [d.date ? fmtDate(d.date) : '', d.start ? `às ${d.start}` : ''].filter(Boolean).join(' ');
  const place = [d.venue, d.address].map(s => s?.trim()).filter(Boolean).join(', ');
  const lines = [
    `Olá${client ? `, ${client}` : ''}! Tudo bem?`,
    '',
    signed
      ? `Segue o *contrato assinado* referente ao evento *${event}*, já com as assinaturas registradas, para o seu arquivo.`
      : `Segue o *contrato* referente ao evento *${event}* para sua leitura e assinatura.`,
    '',
    '*Dados do evento*',
    when ? `📅 ${when}` : '',
    place ? `📍 ${place}` : '',
    '',
    '*Principais combinados*',
    '🎵 Apresentação musical conforme descrito no contrato',
    d.fee ? `💰 Valor acordado: ${brl(d.fee)}${d.deposit ? `, com sinal de ${brl(d.deposit)}` : ''}` : '',
    d.paymentDeadline ? `🗓️ Prazo de pagamento: ${d.paymentDeadline}` : '',
    '',
    signed ? 'Fico à disposição para qualquer dúvida.' : 'Qualquer dúvida sobre as cláusulas, fico à disposição para conversarmos.',
    'Muito obrigado pela confiança e pela parceria. Será um prazer fazer parte desse momento!',
    '',
    'Atenciosamente,',
    `*${artist}*`,
  ];
  return lines.filter((l, i, a) => l !== '' || (a[i - 1] !== '' && i > 0)).join('\n').trim();
}
