import { jsPDF } from 'jspdf';
import { PDFDocument } from 'pdf-lib';
import { PLAY_PRO_LOGO_JPEG, PLAY_PRO_LOGO_RATIO } from './playProLogoData';
import { buildDocumentSections, documentModels, validateDocument, type DocumentDraft } from './musicianDocuments';

export const MAX_ATTACHMENT_BYTES = 15 * 1024 * 1024;
export function validateAttachment(file: Pick<File, 'type' | 'size'>): string | null {
  if (!['application/pdf', 'image/jpeg', 'image/png'].includes(file.type)) return 'Use PDF, JPG ou PNG.';
  if (file.size > MAX_ATTACHMENT_BYTES) return 'O anexo deve ter no máximo 15 MB.';
  return null;
}
export async function generateMusicianPdf(draft: DocumentDraft, attachment?: File | null): Promise<Blob> {
  const error = validateDocument(draft); if (error) throw new Error(error);
  if (attachment) { const invalid = validateAttachment(attachment); if (invalid) throw new Error(invalid); }
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  let y = 35;
  doc.setFillColor(245, 246, 250); doc.rect(0, 0, 210, 30, 'F');
  doc.setDrawColor(200, 170, 80); doc.setLineWidth(0.6); doc.line(0, 30, 210, 30);
  const logoH = 13; let textX = 20;
  try { doc.addImage(PLAY_PRO_LOGO_JPEG, 'JPEG', 20, 8.5, logoH * PLAY_PRO_LOGO_RATIO, logoH); textX = 20 + logoH * PLAY_PRO_LOGO_RATIO + 4; } catch { textX = 20; }
  doc.setTextColor(15, 20, 35);
  doc.setFont('helvetica', 'bold'); doc.setFontSize(16); doc.text('PLAY PRO', textX, 15.5);
  doc.setFont('helvetica', 'normal'); doc.setFontSize(10); doc.text('Assistente Pessoal de Gerenciamento Artístico', textX, 21.5);
  doc.setTextColor(0, 0, 0);
  y = 40;
  const write = (text: string, bold = false) => {
    doc.setFont('helvetica', bold ? 'bold' : 'normal'); doc.setFontSize(bold ? 12 : 10);
    const lines = doc.splitTextToSize(text, 170) as string[];
    for (const line of lines) { if (y > 269) { doc.addPage(); y = 22; } doc.text(line, 20, y); y += bold ? 6 : 5; }
    y += 4;
  };
  write(documentModels[draft.model], true);
  for (const section of buildDocumentSections(draft)) { if (y > 250) { doc.addPage(); y = 22; } write(section.heading, true); write(section.text); }
  if (attachment && attachment.type !== 'application/pdf') {
    doc.addPage(); y = 25; write('Anexo — Comprovante Pix', true);
    const image = await new Promise<string>((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(String(reader.result)); reader.onerror = () => reject(new Error('Não foi possível ler o anexo.')); reader.readAsDataURL(attachment); });
    const props = doc.getImageProperties(image); const scale = Math.min(170 / props.width, 220 / props.height);
    doc.addImage(image, attachment.type === 'image/png' ? 'PNG' : 'JPEG', 20, y, props.width * scale, props.height * scale);
  }
  const count = doc.getNumberOfPages();
  for (let page = 1; page <= count; page++) {
    doc.setPage(page); doc.setFontSize(8); doc.setFont('helvetica', 'normal');
    doc.text(doc.splitTextToSize('Play Pro é apenas um assistente pessoal de gestão de carreira para músicos e não possui responsabilidade sobre transações financeiras, pagamentos ou compromissos jurídicos firmados entre as partes.', 170), 20, 279);
    doc.text(`Play Pro · ${page}/${count}`, 20, 293);
  }
  if (attachment?.type === 'application/pdf') {
    const merged = await PDFDocument.load(new Uint8Array(doc.output('arraybuffer')));
    const annex = await PDFDocument.load(new Uint8Array(await attachment.arrayBuffer()));
    for (const page of await merged.copyPages(annex, annex.getPageIndices())) merged.addPage(page);
    const bytes = await merged.save(); return new Blob([new Uint8Array(bytes)], { type: 'application/pdf' });
  }
  return doc.output('blob');
}
export function downloadDocument(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob); const anchor = document.createElement('a'); anchor.href = url; anchor.download = filename; anchor.click(); setTimeout(() => URL.revokeObjectURL(url), 10000);
}
export async function shareDocument(blob: Blob, filename: string, message: string): Promise<'shared' | 'manual'> {
  const file = new File([blob], filename, { type: 'application/pdf' });
  if (navigator.canShare?.({ files: [file] }) && navigator.share) { await navigator.share({ files: [file], text: message, title: 'Play Pro' }); return 'shared'; }
  downloadDocument(blob, filename);
  window.open(`https://wa.me/?text=${encodeURIComponent(message + '\nSegue o documento em PDF.')}`, '_blank', 'noopener,noreferrer');
  return 'manual';
}