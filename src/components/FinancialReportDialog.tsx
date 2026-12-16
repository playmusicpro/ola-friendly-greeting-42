import { useEffect, useMemo, useState } from 'react';
import { Download, Share2 } from 'lucide-react';
import { toast } from 'sonner';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useExpenseCategories } from '@/hooks/useExpenseCategories';
import { buildFinancialReport, reportPeriod, type ReportInput, type ReportKind } from '@/lib/financialReport';
import { generateFinancialReportPdf } from '@/lib/financialReportPdf';
import { downloadDocument, shareDocument } from '@/lib/musicianDocumentPdf';
import { formatCurrency } from '@/lib/calculations';
import { Cell, Pie, PieChart, ResponsiveContainer } from 'recharts';

type Props = { open: boolean; onOpenChange: (open: boolean) => void; data: ReportInput; artist: string };
const ymOf = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
const pc = (v: number) => `${v.toLocaleString('pt-BR', { maximumFractionDigits: 1 })}%`;

export default function FinancialReportDialog({ open, onOpenChange, data, artist }: Props) {
  const now = new Date();
  const { categories } = useExpenseCategories();
  const [kind, setKind] = useState<ReportKind>('month');
  const [ym, setYm] = useState(ymOf(now));
  const [year, setYear] = useState(now.getFullYear());
  const [quarter, setQuarter] = useState(Math.floor(now.getMonth() / 3) + 1);
  const [semester, setSemester] = useState(now.getMonth() < 6 ? 1 : 2);
  const [fromYm, setFromYm] = useState(ymOf(new Date(now.getFullYear(), now.getMonth() - 2, 1)));
  const [toYm, setToYm] = useState(ymOf(now));
  const [blob, setBlob] = useState<Blob | null>(null);

  const period = useMemo(() => reportPeriod(kind, { ym, year, index: kind === 'quarter' ? quarter : semester, fromYm, toYm }), [kind, ym, year, quarter, semester, fromYm, toYm]);
  const report = useMemo(() => buildFinancialReport(data, period, categories), [data, period, categories]);
  const filename = `relatorio-financeiro-${period.label.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-')}.pdf`;

  useEffect(() => {
    if (!open) return;
    setBlob(null);
    const id = setTimeout(() => { try { setBlob(generateFinancialReportPdf(report, artist)); } catch { toast.error('Não foi possível gerar o PDF.'); } }, 120);
    return () => clearTimeout(id);
  }, [open, report, artist]);

  const monthOptions = Array.from({ length: 24 }, (_, i) => { const d = new Date(now.getFullYear(), now.getMonth() - i, 1); return { v: ymOf(d), l: d.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' }) }; });
  if (!monthOptions.some(o => o.v === ym)) { const [yy, mm] = ym.split('-').map(Number); monthOptions.unshift({ v: ym, l: new Date(yy, mm - 1, 1).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' }) }); }
  const years = Array.from({ length: 5 }, (_, i) => now.getFullYear() - i);
  const k = report.kpis;
  const tiles = [
    ['Shows realizados', String(k.showsRealizados)], ['Faturamento bruto', formatCurrency(k.faturamento)],
    ['Lucro líquido real', formatCurrency(k.lucro)], ['Margem de contribuição', pc(k.margemContribuicaoPct)],
    ['Ticket médio', formatCurrency(k.ticketMedio)], ['Taxa de reserva', pc(k.taxaReservaPct)],
  ];

  return <Dialog open={open} onOpenChange={onOpenChange}>
    <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
      <DialogHeader>
        <DialogTitle>Relatório financeiro</DialogTitle>
        <DialogDescription>Carreira nas páginas iniciais e resumo Pessoal (PF) na última página.</DialogDescription>
      </DialogHeader>
      <div className="space-y-4">
        <div className="space-y-4 rounded-xl border border-foreground/10 bg-card/50 p-4">
        <div className="space-y-1.5"><Label>Período de análise</Label>
          <Select value={kind} onValueChange={v => setKind(v as ReportKind)}>
            <SelectTrigger aria-label="Tipo de período"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="month">Mês específico</SelectItem>
              <SelectItem value="quarter">Trimestre</SelectItem>
              <SelectItem value="semester">Semestre</SelectItem>
              <SelectItem value="year">Relatório anual</SelectItem>
              <SelectItem value="custom">Intervalo personalizado</SelectItem>
            </SelectContent>
          </Select>
        </div>
        {kind === 'month' && <div className="space-y-1.5"><Label>Mês</Label>
          <Select value={ym} onValueChange={setYm}>
            <SelectTrigger aria-label="Mês" className="h-10 whitespace-nowrap capitalize [&>span]:truncate"><SelectValue /></SelectTrigger>
            <SelectContent>{monthOptions.map(o => <SelectItem key={o.v} value={o.v} className="capitalize">{o.l}</SelectItem>)}</SelectContent>
          </Select></div>}
        {(kind === 'quarter' || kind === 'semester' || kind === 'year') && <div className="grid grid-cols-2 gap-3">
          {kind !== 'year' && <div className="space-y-1.5"><Label>{kind === 'quarter' ? 'Trimestre' : 'Semestre'}</Label>
            <Select value={String(kind === 'quarter' ? quarter : semester)} onValueChange={v => kind === 'quarter' ? setQuarter(+v) : setSemester(+v)}>
              <SelectTrigger aria-label={kind === 'quarter' ? 'Trimestre' : 'Semestre'}><SelectValue /></SelectTrigger>
              <SelectContent>{(kind === 'quarter' ? [1, 2, 3, 4] : [1, 2]).map(i => <SelectItem key={i} value={String(i)}>{i}º {kind === 'quarter' ? 'trimestre' : 'semestre'}</SelectItem>)}</SelectContent>
            </Select></div>}
          <div className="space-y-1.5"><Label>Ano</Label>
            <Select value={String(year)} onValueChange={v => setYear(+v)}>
              <SelectTrigger aria-label="Ano"><SelectValue /></SelectTrigger>
              <SelectContent>{years.map(y => <SelectItem key={y} value={String(y)}>{y}</SelectItem>)}</SelectContent>
            </Select></div>
        </div>}
        {kind === 'custom' && <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5"><Label htmlFor="report-from">De</Label><Input id="report-from" type="month" value={fromYm} onChange={e => e.target.value && setFromYm(e.target.value)} /></div>
          <div className="space-y-1.5"><Label htmlFor="report-to">Até</Label><Input id="report-to" type="month" value={toYm} onChange={e => e.target.value && setToYm(e.target.value)} /></div>
          <p className="col-span-2 text-xs text-muted-foreground">Até 12 meses por relatório.</p>
        </div>}
        </div>

        <section aria-label="Prévia do relatório" className="space-y-3">
          <div className="rounded-xl border border-foreground/10 bg-card/50 p-4">
            <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">Prévia</p>
            <p className="mt-0.5 text-base font-semibold capitalize">{period.label}</p>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{report.insights.summary}</p>
          </div>
          <div className="grid grid-cols-2 gap-2">{tiles.map(([l, v]) => <div key={l} className="rounded-xl border border-foreground/10 bg-card/50 px-3 py-2.5"><p className="truncate text-[11px] text-muted-foreground">{l}</p><p className="mt-1 text-sm font-semibold tabular-nums">{v}</p></div>)}</div>
          <div className="rounded-xl border border-foreground/10 bg-card/50 p-4">
            <p className="mb-3 text-sm font-semibold">Despesas por categoria</p>
            {report.distribution.length === 0 ? <p className="text-sm text-muted-foreground">Nenhuma despesa registrada no período.</p> : <div className="flex flex-col items-center gap-4 sm:flex-row">
              <div className="h-36 w-36 shrink-0" aria-hidden="true"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={report.distribution} dataKey="value" nameKey="name" innerRadius={0} outerRadius="100%" stroke="hsl(var(--card))" strokeWidth={1.5} isAnimationActive={false}>{report.distribution.map(c => <Cell key={c.name} fill={c.color} />)}</Pie></PieChart></ResponsiveContainer></div>
              <ul className="w-full min-w-0 space-y-2 text-sm">{report.distribution.slice(0, 8).map(c => <li key={c.name} className="flex items-center justify-between gap-2"><span className="flex min-w-0 items-center gap-2"><i className="inline-block h-2.5 w-2.5 shrink-0 rounded-full ring-1 ring-foreground/25" style={{ backgroundColor: c.color }} aria-hidden="true" /><span className="truncate">{c.name}</span></span><span className="shrink-0 text-right tabular-nums"><span className="text-muted-foreground">{pc(c.pct)}</span> <span className="ml-1 font-medium">{formatCurrency(c.value)}</span></span></li>)}</ul>
            </div>}
          </div>
          {(report.insights.attention.length > 0 || report.insights.habits.length > 0) && <div className="rounded-xl border border-foreground/10 bg-card/50 p-4">
            <p className="mb-2 text-sm font-semibold">Diagnóstico</p>
            <ul className="space-y-1.5 text-sm leading-relaxed text-muted-foreground">{[...report.insights.attention.slice(0, 2), ...report.insights.habits.slice(0, 2)].map(t => <li key={t}>• {t}</li>)}</ul>
          </div>}
          <section aria-label="Resumo executivo da conta pessoal" className="space-y-3 rounded-xl border border-gold/20 bg-card/50 p-4">
            <div><p className="text-sm font-semibold text-gold">Resumo Pessoal (PF)</p><p className="mt-1 text-xs text-muted-foreground">Última página do PDF · não altera o lucro dos shows</p></div>
            <dl className="grid grid-cols-2 gap-2">
              {[['Saldo pessoal', report.personal.balance], ['Pró-labore recebido', report.personal.proLabore], ['Outras receitas PF', report.personal.otherIncome], ['Despesas pessoais', report.personal.totalExpenses]].map(([label, value]) => <div key={String(label)} className="rounded-lg border border-foreground/10 p-3"><dt className="text-[11px] text-muted-foreground">{label}</dt><dd className="mt-1 text-sm font-semibold tabular-nums">{formatCurrency(Number(value))}</dd></div>)}
            </dl>
            {report.personal.distribution.length > 0 && <ul className="space-y-1.5 text-xs">{report.personal.distribution.slice(0, 5).map(category => <li key={category.name} className="flex items-center justify-between gap-2"><span className="flex min-w-0 items-center gap-2"><i className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: category.color }} aria-hidden="true" /><span className="truncate">{category.name}</span></span><span className="shrink-0 tabular-nums">{pc(category.pct)} · {formatCurrency(category.value)}</span></li>)}</ul>}
          </section>
        </section>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <Button type="button" variant="outline" className="h-11 rounded-xl border-foreground/15 bg-card/50" disabled={!blob} onClick={() => { if (blob) { downloadDocument(blob, filename); toast.success('PDF baixado'); } }}><Download className="h-4 w-4" />Baixar PDF</Button>
          <Button type="button" className="h-11 rounded-xl" disabled={!blob} onClick={async () => { if (!blob) return; try { await shareDocument(blob, filename, `Relatório financeiro ${period.label}`); } catch (e) { if ((e as DOMException)?.name !== 'AbortError') toast.error('Não foi possível compartilhar.'); } }}><Share2 className="h-4 w-4" />Enviar / Compartilhar PDF</Button>
        </div>
        {!blob && <p className="text-center text-xs text-muted-foreground">Preparando PDF…</p>}
      </div>
    </DialogContent>
  </Dialog>;
}
