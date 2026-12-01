import { useState } from 'react';
import { FileText, Receipt } from 'lucide-react';
import { Button } from './ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from './ui/dialog';
import MusicianDocumentEditor from './MusicianDocumentEditor';
import type { Show } from '@/types';
import type { DocumentModel } from '@/lib/musicianDocuments';

export default function ShowDocumentAction({ show }: { show: Show }) {
  const [open, setOpen] = useState(false);
  const [snapshot, setSnapshot] = useState(show);
  const [model, setModel] = useState<DocumentModel>('receipt');
  const create = (value: DocumentModel) => { setSnapshot(show); setModel(value); setOpen(true); };
  return <><section aria-label="Documentos do show" className="space-y-3 border-t border-border pt-5">
    <h3 className="text-sm font-semibold">Documentos do show</h3>
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      <Button type="button" variant="outline" className="rounded-lg h-auto min-h-12 whitespace-normal gap-2" onClick={() => create('social')}><FileText className="shrink-0" />Gerar / Criar Contrato</Button>
      <Button type="button" variant="outline" className="rounded-lg h-auto min-h-12 whitespace-normal gap-2" onClick={() => create('receipt')}><Receipt className="shrink-0" />Gerar Comprovante</Button>
    </div>
  </section>
    <Dialog open={open} onOpenChange={setOpen}><DialogContent className="max-w-3xl max-h-[90dvh] overflow-y-auto p-4 sm:p-6"><DialogHeader><DialogTitle>{model === 'receipt' ? 'Comprovante do Show' : 'Contrato do Show'}</DialogTitle></DialogHeader>{open && <MusicianDocumentEditor initialShow={snapshot} initialModel={model} receiptOnly={model === 'receipt'} />}</DialogContent></Dialog>
  </>;
}