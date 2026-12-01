import { afterAll, describe, expect, it, vi } from 'vitest';
import { Blob as NodeBlob, File as NodeFile } from 'node:buffer';
import { PDFDocument } from 'pdf-lib';
import { newDocumentDraft, emptyLegalProfile } from './musicianDocuments';
import { generateMusicianPdf, validateAttachment } from './musicianDocumentPdf';
vi.stubGlobal('Blob', NodeBlob);
vi.stubGlobal('File', NodeFile);
afterAll(() => vi.unstubAllGlobals());

function draft() { const value = newDocumentDraft({ ...emptyLegalProfile(), full_name: 'Ana Silva', tax_id: '123.456.789-00', city: 'Recife', state: 'PE' }, { title: 'Evento Social', contractor: 'Maria Costa', date: '2026-12-12', time: '18:00', endTime: '23:00', local: 'Salão', cache: 2000 }); value.client.tax_id = '987.654.321-00'; return value; }
describe('PDF e anexos', () => {
  for (const model of ['receipt', 'social', 'complete'] as const) it(`gera PDF válido do modelo ${model}`, async () => {
    const blob = await generateMusicianPdf({ ...draft(), model }); const pdf = await PDFDocument.load(new Uint8Array(await blob.arrayBuffer())); expect(pdf.getPageCount()).toBeGreaterThan(0); expect(blob.type).toBe('application/pdf');
  });
  it('inclui todas as páginas do comprovante Pix PDF no documento final', async () => {
    const annex = await PDFDocument.create(); annex.addPage(); annex.addPage();
    const file = new File([new Uint8Array(await annex.save())], 'pix.pdf', { type: 'application/pdf' });
    const original = await generateMusicianPdf(draft()); const withAnnex = await generateMusicianPdf(draft(), file);
    expect((await PDFDocument.load(new Uint8Array(await withAnnex.arrayBuffer()))).getPageCount()).toBe((await PDFDocument.load(new Uint8Array(await original.arrayBuffer()))).getPageCount() + 2);
  });
  it('aceita apenas PDF/JPG/PNG até 15 MB', () => { expect(validateAttachment({ type: 'application/pdf', size: 15 * 1024 * 1024 })).toBeNull(); expect(validateAttachment({ type: 'application/pdf', size: 15 * 1024 * 1024 + 1 })).not.toBeNull(); expect(validateAttachment({ type: 'text/html', size: 100 })).not.toBeNull(); });
});