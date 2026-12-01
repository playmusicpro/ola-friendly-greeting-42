import { useState } from 'react';
import { FileText } from 'lucide-react';
import { Button } from './ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from './ui/dialog';
import MusicianDocumentEditor from './MusicianDocumentEditor';
import type { Show } from '@/types';

export default function ShowDocumentAction({ show }: { show: Show }) {
  const [open, setOpen] = useState(false);
  const [snapshot, setSnapshot] = useState(show);
  return <><Button type="button" variant="outline" className="w-full h-auto min-h-10 whitespace-normal" onClick={() => { setSnapshot(show); setOpen(true); }}><FileText />Enviar Comprovante (PDF / WhatsApp)</Button>
    <Dialog open={open} onOpenChange={setOpen}><DialogContent className="max-w-3xl max-h-[90dvh] overflow-y-auto"><DialogHeader><DialogTitle>Comprovante do Show</DialogTitle></DialogHeader>{open && <MusicianDocumentEditor initialShow={snapshot} receiptOnly />}</DialogContent></Dialog>
  </>;
}