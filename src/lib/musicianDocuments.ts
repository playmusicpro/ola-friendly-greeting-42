import { z } from 'zod';
import type { Show } from '@/types';
import { formatCurrency } from '@/lib/calculations';
import { showDuration } from '@/lib/musicianReceipt';

export const legalFields = [
  ['full_name', 'Nome completo / Razão Social'], ['nationality', 'Nacionalidade'],
  ['marital_status', 'Estado civil'], ['profession', 'Profissão'], ['rg', 'RG'], ['rg_issuer', 'Órgão emissor'],
  ['tax_id', 'CPF / CNPJ'], ['street', 'Rua'], ['number', 'Número'], ['complement', 'Complemento'],
  ['neighborhood', 'Bairro'], ['city', 'Cidade'], ['state', 'Estado / UF'], ['zip_code', 'CEP'],
  ['phone', 'Telefone / WhatsApp'], ['email', 'E-mail'], ['pix_key', 'Chave Pix'], ['bank_details', 'Dados bancários'],
] as const;
export type LegalField = typeof legalFields[number][0];
export type LegalProfile = Record<LegalField, string>;
export const emptyLegalProfile = (): LegalProfile => Object.fromEntries(legalFields.map(([key]) => [key, ''])) as LegalProfile;
export const legalProfileSchema = z.object(Object.fromEntries(legalFields.map(([key]) => [key, z.string().trim().max(key === 'bank_details' ? 1000 : 255)])) as Record<LegalField, z.ZodString>);
export const documentModels = {
  receipt: 'Comprovante de Prestação de Serviço Musical',
  social: 'Contrato de Festa Particular / Evento Social',
  complete: 'Contrato de Casamento / Evento Corporativo',
} as const;
export type DocumentModel = keyof typeof documentModels;
export interface DocumentDraft {
  model: DocumentModel; showId?: string; contractor: LegalProfile; client: LegalProfile;
  establishment: string; event: string; date: string; start: string; end: string; venue: string; address: string;
  fee: number; deposit: number; depositReceived: boolean; settled: boolean;
  paymentDeadline: string; sound: string; ceremony: string; reception: string;
  extraHour: number; rider: string; structure: string; cancellationPercent: number;
  cancellation: string; rescheduling: string; imagePermission: boolean; jurisdiction: string;
  witness1: string; witness2: string; notes: string;
}
export function newDocumentDraft(contractor: LegalProfile, show?: Partial<Show>): DocumentDraft {
  const client = emptyLegalProfile(); client.full_name = show?.contractor || '';
  return {
    model: 'receipt', showId: show?.id, contractor: { ...contractor }, client,
    establishment: show?.local || '', event: show?.title || '', date: show?.date || '', start: show?.time || '', end: show?.endTime || '',
    venue: show?.local || '', address: show?.address || '', fee: show?.cache || 0, deposit: show?.depositAmount || 0,
    depositReceived: !!show?.depositReceived, settled: !!show?.settled, paymentDeadline: show?.settlementDate || '',
    sound: '', ceremony: '', reception: '', extraHour: 0, rider: '', structure: '', cancellationPercent: 0,
    cancellation: '', rescheduling: '', imagePermission: false, jurisdiction: contractor.city ? `${contractor.city}/${contractor.state}` : '',
    witness1: '', witness2: '', notes: show?.notes || '',
  };
}
export function documentBalance(draft: Pick<DocumentDraft, 'fee' | 'deposit' | 'depositReceived' | 'settled'>) {
  return draft.settled ? 0 : Math.max(0, draft.fee - (draft.depositReceived ? draft.deposit : 0));
}
export function parseClientText(text: string): Partial<LegalProfile> {
  const result: Partial<LegalProfile> = {};
  const aliases: Record<string, LegalField> = { nome: 'full_name', 'nome completo': 'full_name', 'razão social': 'full_name', 'razao social': 'full_name', nacionalidade: 'nationality', 'estado civil': 'marital_status', profissão: 'profession', profissao: 'profession', rg: 'rg', 'órgão emissor': 'rg_issuer', 'orgao emissor': 'rg_issuer', cpf: 'tax_id', cnpj: 'tax_id', rua: 'street', endereço: 'street', endereco: 'street', número: 'number', numero: 'number', complemento: 'complement', bairro: 'neighborhood', cidade: 'city', estado: 'state', uf: 'state', cep: 'zip_code', telefone: 'phone', whatsapp: 'phone', email: 'email', 'e-mail': 'email' };
  for (const line of text.split(/\n/)) {
    const match = line.match(/^\s*([^:]+):\s*(.+)\s*$/);
    if (match) { const field = aliases[match[1].trim().toLowerCase()]; if (field) result[field] = match[2].trim().slice(0, 255); }
  }
  const email = text.match(/[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}/)?.[0];
  if (email && !result.email) result.email = email;
  const taxId = text.match(/\b\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2}\b|\b\d{3}\.\d{3}\.\d{3}-\d{2}\b/)?.[0];
  if (taxId && !result.tax_id) result.tax_id = taxId;
  return result;
}
export function validateDocument(draft: DocumentDraft): string | null {
  if (!draft.contractor.full_name.trim() || !draft.client.full_name.trim()) return 'Informe o nome do contratado e do contratante.';
  if (!draft.date || !draft.start || !draft.venue.trim()) return 'Informe data, horário e local do evento.';
  if (![draft.fee, draft.deposit, draft.extraHour, draft.cancellationPercent].every(Number.isFinite) || draft.fee <= 0 || draft.deposit < 0 || draft.deposit > draft.fee || draft.extraHour < 0 || draft.cancellationPercent < 0 || draft.cancellationPercent > 100) return 'Confira cachê, sinal, horas extras e multa (0 a 100%).';
  if (draft.model !== 'receipt' && (!draft.contractor.tax_id.trim() || !draft.client.tax_id.trim() || !draft.jurisdiction.trim())) return 'Informe CPF/CNPJ das partes e foro antes de gerar o contrato.';
  return null;
}
const dateLabel = (value: string) => value ? value.split('-').reverse().join('/') : 'Não informado';
function qualification(profile: LegalProfile) {
  return [profile.full_name, profile.nationality, profile.marital_status, profile.profession,
    profile.rg ? `RG ${profile.rg} ${profile.rg_issuer}` : '', profile.tax_id ? `CPF/CNPJ ${profile.tax_id}` : '',
    [profile.street, profile.number, profile.complement, profile.neighborhood, profile.city, profile.state, profile.zip_code ? `CEP ${profile.zip_code}` : ''].filter(Boolean).join(', '),
    profile.phone ? `Telefone: ${profile.phone}` : '', profile.email ? `E-mail: ${profile.email}` : ''].filter(Boolean).join(' · ');
}
export interface DocumentSection { heading: string; text: string }
export function buildDocumentSections(d: DocumentDraft): DocumentSection[] {
  if (d.model === 'receipt') {
    const received = d.settled ? d.fee : d.depositReceived ? d.deposit : 0;
    return [
      { heading: 'CONTRATADO', text: qualification(d.contractor) },
      { heading: 'CONTRATANTE', text: qualification(d.client) + (d.establishment ? `\nEstabelecimento / organização: ${d.establishment}` : '') },
      { heading: '1. Serviço realizado', text: `A prestação de serviço musical para ${d.event || 'evento musical'} foi realizada em ${dateLabel(d.date)}, no local ${d.venue}${d.address ? `, ${d.address}` : ''}. O contratado esteve presente e executou a apresentação musical. Início registrado: ${d.start}. Término registrado: ${d.end || 'não informado'}. Duração registrada: ${d.end ? showDuration({ time: d.start, endTime: d.end }) : 'não informada'}.` },
      { heading: '2. Registro de pagamentos', text: `O cachê acordado foi de ${formatCurrency(d.fee)}. Sinal registrado: ${formatCurrency(d.deposit)} (${d.depositReceived ? 'foi recebido' : 'não foi recebido'}). Valor recebido registrado: ${formatCurrency(received)}. ${d.settled ? 'O cachê foi quitado integralmente.' : 'Não foi registrada quitação integral do cachê.'} Saldo pendente registrado: ${formatCurrency(documentBalance(d))}. Data de quitação registrada: ${d.paymentDeadline ? dateLabel(d.paymentDeadline) : 'não informada'}. Este comprovante não atestou recebimento de valores pendentes nem substituiu a comprovação bancária dos pagamentos.` },
      { heading: '3. Registro da execução', text: `O serviço musical foi executado de forma autônoma. Som / equipamentos registrados: ${d.sound || 'não informados'}. Este registro não afastou direitos decorrentes das condições reais da prestação.` },
      ...(d.notes ? [{ heading: 'Observações registradas', text: d.notes }] : []),
      { heading: 'Emissão pelo contratado', text: `Contratado: ${d.contractor.full_name}\n\n________________________________________\nAssinatura do contratado` },
    ];
  }
  const result: DocumentSection[] = [
    { heading: 'CONTRATADO', text: qualification(d.contractor) },
    { heading: 'CONTRATANTE', text: qualification(d.client) + (d.establishment ? `\nEstabelecimento / organização: ${d.establishment}` : '') },
    { heading: '1. Objeto e evento', text: `Prestação de serviço musical para ${d.event || 'evento musical'}, em ${dateLabel(d.date)}, no local ${d.venue}${d.address ? `, ${d.address}` : ''}. Início: ${d.start}. Término: ${d.end || 'a combinar'}. Duração: ${showDuration({ time: d.start, endTime: d.end })}.` },
    { heading: '2. Cachê e pagamentos', text: `Cachê total: ${formatCurrency(d.fee)}. Sinal: ${formatCurrency(d.deposit)} (${d.depositReceived ? 'recebido' : 'não recebido'}). Situação: ${d.settled ? 'cachê quitado' : 'pagamento pendente / parcial'}. Saldo a pagar: ${formatCurrency(documentBalance(d))}. Prazo de quitação: ${d.paymentDeadline ? dateLabel(d.paymentDeadline) : 'a combinar por escrito'}. Pix do contratado: ${d.contractor.pix_key || 'não informado'}. Dados bancários: ${d.contractor.bank_details || 'não informados'}. Este documento não declara recebimento de valores ainda pendentes.` },
  ];
  {
    result.push(
      { heading: '3. Escopo, som e horários', text: `Repertório e formato serão alinhados previamente entre as partes. Som / equipamentos: ${d.sound || 'a definir por escrito'}. O contratante garante acesso ao local em tempo hábil. Serviços adicionais e prorrogação dependem de concordância expressa. Hora extra: ${formatCurrency(d.extraHour)} por hora, calculada proporcionalmente aos minutos autorizados.` },
      { heading: '4. Reserva da data e quitação', text: 'A reserva e o bloqueio da data dependem da confirmação escrita das partes e do sinal acordado. O sinal compõe o cachê total e não é cobrança adicional. O saldo será quitado no prazo indicado, mediante recibo e comprovação bancária.' },
      { heading: '5. Cancelamento e reagendamento', text: `Condições negociadas de cancelamento: ${d.cancellation || 'cancelamento comunicado por escrito, com apuração dos serviços executados e despesas comprovadas'}. Multa pactuada: ${d.cancellationPercent}% sobre a parcela não executada, observados a proporcionalidade, o motivo, a antecedência e os limites legais. Não há retenção automática integral do sinal; valores pagos serão compensados e eventual saldo devolvido após apuração. Reagendamento: ${d.rescheduling || 'sujeito à disponibilidade do contratado e a acordo escrito sobre nova data, valores e custos adicionais'}. A regra aplica-se às partes, sem excluir direitos legais de consumidores.` },
    );
    if (d.model === 'complete') result.push(
      { heading: '6. Cerimônia e recepção', text: `Cerimônia: ${d.ceremony || 'não contratada / definir por escrito'}. Recepção: ${d.reception || 'não contratada / definir por escrito'}. Momentos musicais, pausas, formação e repertório deverão ser aprovados por escrito antes do evento. Atrasos não ampliam automaticamente o período contratado; qualquer extensão exige autorização e observância do valor de hora extra.` },
      { heading: '7. Rider técnico, energia e estrutura', text: `Rider técnico / energia: ${d.rider || 'definir por escrito os equipamentos, potência, tomadas, aterramento e proteção contra chuva'}. Estrutura / camarim: ${d.structure || 'definir palco seguro, acesso para montagem, área protegida de descanso e guarda de equipamentos'}. O contratante responde pela estrutura sob sua gestão e pelas licenças exigíveis. Condições inseguras deverão ser corrigidas antes da apresentação, com registro e comunicação às partes.` },
      { heading: '8. Caso fortuito e força maior', text: 'Impedimentos comprovados fora do controle razoável das partes serão comunicados tão logo conhecidos. As partes priorizarão solução negociada ou reagendamento. Se inviável, serão apurados serviços efetivamente executados, despesas comprovadas e restituições devidas, sem penalidade automática por fato não imputável à parte, observada a legislação aplicável.' },
      { heading: '9. Uso de imagem e proteção de dados', text: `${d.imagePermission ? 'As partes autorizam o uso de suas próprias imagens da apresentação para divulgação profissional, sem expor dados pessoais sensíveis. Imagens de convidados e menores exigem autorização específica de seus titulares ou responsáveis.' : 'Não há autorização de uso promocional de imagem neste contrato; qualquer uso depende de consentimento específico por escrito.'} Dados das partes serão utilizados para execução e comprovação do contrato, observadas as obrigações legais e a LGPD.` },
    );
    result.push({ heading: 'Foro e disposições finais', text: `Fica eleito o foro de ${d.jurisdiction}, sem afastar competência legal obrigatória ou foro assegurado ao consumidor. Alterações exigem acordo escrito. As partes declaram ter lido e negociado as condições, observada a legislação brasileira. O contrato não afasta direitos trabalhistas que decorram das condições reais de execução.` });
  }
  if (d.notes) result.push({ heading: 'Condições adicionais', text: d.notes });
  result.push({ heading: 'Assinaturas', text: `Contratante: ${d.client.full_name}\n\n________________________________________\n\nContratado: ${d.contractor.full_name}\n\n________________________________________${d.model === 'complete' ? `\n\nTestemunha 1 (nome e CPF): ${d.witness1 || '________________________________'}\n\nTestemunha 2 (nome e CPF): ${d.witness2 || '________________________________'}` : ''}\n\nAssinatura eletrônica: baixe o PDF, acesse o serviço oficial de assinatura Gov.br, assine e encaminhe o arquivo para as demais partes assinarem. O Play Pro não realiza nem certifica a assinatura. Comprovante Pix anexado não substitui assinatura ou conferência de pagamento.` });
  return result;
}