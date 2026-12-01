import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Calendar, CalendarDays, Clock, ArrowUpRight, Plus, ChevronRight, Music, Image, FileText, Eye, EyeOff, Edit, Copy, Share2, MoreHorizontal, ChevronDown, Receipt, Wallet, FileBarChart } from 'lucide-react';
import ProfileAvatar from '@/components/ProfileAvatar';
import concertImage from '@/assets/dashboard-concert.jpg';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Badge } from '@/components/ui/badge';
import { useProfile } from '@/hooks/useProfile';
import { useFinancialData } from '@/hooks/useFinancialData';
import { useShowNotifications } from '@/hooks/useShowNotifications';
import { useOnboarding } from '@/hooks/useOnboarding';
import { calculateMonthlyFinancials, calculateProjectedRevenue, formatCurrency, formatPercentage } from '@/lib/calculations';
import { PRIVATE_CURRENCY } from '@/lib/dashboardFinancialCharts';
import DashboardOperations from '@/components/DashboardOperations';
import CollapsibleSection from '@/components/CollapsibleSection';
import { formatDateBR } from '@/lib/dateUtils';
import Onboarding from '@/components/Onboarding';
import FounderVipDialog from '@/components/FounderVipDialog';
import { GoogleCalendarShowButton } from '@/components/GoogleCalendarShowButton';
import { OpenInMapsButton } from '@/components/OpenInMapsButton';
import { ExpenseForm } from '@/components/ExpenseForm';
import { ShowForm } from '@/components/ShowForm';
import FinancialReportDialog from '@/components/FinancialReportDialog';

export default function Dashboard() {
  const navigate = useNavigate();
  const { profile } = useProfile();
  const displayName = profile?.name?.trim() || 'Músico';
  const { nextShow, shows, expenses, fixedExpenses, incomes, piggyBanks, goalMovements, addShow, updateShow, duplicateShow, addGeneralExpense, generalExpenses } = useFinancialData();
  const [reportOpen, setReportOpen] = useState(false);
  const reportData = useMemo(() => ({ shows, expenses, fixedExpenses, incomes, generalExpenses: generalExpenses ?? [], piggyBanks, goalMovements }), [shows, expenses, fixedExpenses, incomes, generalExpenses, piggyBanks, goalMovements]);
  const [showExpenseForm, setShowExpenseForm] = useState(false);
  const [showEventForm, setShowEventForm] = useState(false);
  const [editingNextShow, setEditingNextShow] = useState(false);
  const [hidden, setHidden] = useState(false);
  // Só permite editar/duplicar quando o próximo show é um registro real de show (não um evento legado sem financeiro).
  const nextShowRecord = nextShow ? shows.find(s => s.id === nextShow.id) : undefined;
  const nextShowDays = nextShow ? Math.ceil((new Date(`${nextShow.date}T00:00:00`).getTime() - new Date(new Date().toDateString()).getTime()) / 86400000) : 0;
  const nextShowCountdown = !nextShow ? '' : nextShowDays <= 0 ? 'Hoje' : nextShowDays === 1 ? 'Amanhã' : `Em ${nextShowDays} dias`;
  const shareNextShow = () => {
    if (!nextShow) return;
    const msg = `*${nextShow.title || nextShow.local}*\nData: ${formatDateBR(nextShow.date)}\nHorário: ${nextShow.time}\nLocal: ${nextShow.local}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, '_blank');
  };
  const money = (value: number) => hidden ? PRIVATE_CURRENCY : formatCurrency(value);
  const { showOnboarding, setShowOnboarding, completeOnboarding } = useOnboarding();
  useShowNotifications(shows);
  const monthly = calculateMonthlyFinancials(shows, expenses, fixedExpenses, incomes, new Date(), { goalMovements, piggyBanks });
  const projection = calculateProjectedRevenue(shows);
  const details = [
    { title: 'Lucro líquido real', hint: hidden ? 'Entradas menos todos os custos' : `Entradas menos todos os custos · ${formatPercentage(monthly.dre.margemFinal)} de margem`, value: monthly.lucroLiquidoReal },
    { title: 'Faturamento projetado', hint: 'Cachês de shows ainda não realizados', value: projection.faturamentoProjetado },
    { title: 'Projeção de caixa futura', hint: 'Saldo esperado após receber o que falta', value: monthly.projecaoCaixa },
    { title: 'Reservas', hint: 'Total guardado nos cofrinhos', value: piggyBanks.reduce((sum, bank) => sum + bank.valorAtual, 0) },
  ];
  return <>
    <Onboarding isOpen={showOnboarding} onComplete={completeOnboarding} onClose={() => setShowOnboarding(false)} />
    <ExpenseForm open={showExpenseForm} onOpenChange={setShowExpenseForm} onSubmit={data => { void addGeneralExpense(data); }} />
    <ShowForm open={showEventForm} onOpenChange={setShowEventForm} onSubmit={addShow} />
    <ShowForm open={editingNextShow && !!nextShowRecord} onOpenChange={setEditingNextShow} initialData={nextShowRecord} onSubmit={data => nextShowRecord ? updateShow(nextShowRecord.id, data) : false} />
    <div className="dashboard-content space-y-5">
      <header className="flex items-center gap-3 pb-1"><ProfileAvatar name={displayName} /><h1 className="text-base font-bold min-w-0 truncate">Olá, {displayName.split(' ')[0].toUpperCase()}</h1><Button className="ml-auto shrink-0 text-gold" variant="ghost" size="icon" aria-label={hidden ? 'Mostrar valores' : 'Ocultar valores'} title={hidden ? 'Mostrar valores' : 'Ocultar valores'} aria-pressed={hidden} onClick={() => setHidden(value => !value)}>{hidden ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}</Button></header>
        <div
          className="next-show-vip"
          data-status={nextShow?.realizado ? 'realizado' : 'agendado'}
          role="button"
          tabIndex={0}
          aria-label={nextShow ? `Próximo show: ${nextShow.title || nextShow.local}` : 'Adicionar show'}
          onClick={() => nextShow ? navigate('/agenda') : setShowEventForm(true)}
          onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); nextShow ? navigate('/agenda') : setShowEventForm(true); } }}
        >
          <div className="dashboard-show-art" aria-hidden="true"><img src={concertImage} width={1024} height={768} alt="" /><CalendarDays className="dashboard-calendar-lit" /></div>
          <div className="relative z-10 p-5 sm:p-7">
            <div className="flex items-center justify-between gap-3 mb-5">
              <div className="flex items-center gap-2 text-gold text-sm font-medium"><Calendar className="h-4 w-4" />Próximo Show</div>
              {nextShow ? <span className="next-show-countdown" data-status={nextShow.realizado ? 'realizado' : 'agendado'}><Clock className="h-3.5 w-3.5" />{nextShowCountdown}</span> : <Badge variant="outline" className="border-gold/20 bg-gold/5 text-gold text-xs">Sua agenda</Badge>}
            </div>
            <div className="flex items-end justify-between gap-4">
              <div className="min-w-0">
                <h2 className="dashboard-show-title text-2xl sm:text-3xl font-semibold break-words">{nextShow?.title || nextShow?.local || 'O palco espera por você'}</h2>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2 mt-3 text-sm text-muted-foreground">
                  {nextShow ? <><span className="flex items-center gap-1.5"><CalendarDays className="h-4 w-4" />{formatDateBR(nextShow.date)}</span>{nextShow.time && <span className="flex items-center gap-1.5"><Clock className="h-4 w-4" />{nextShow.time}</span>}</> : <span>Nenhum show agendado</span>}
                </div>
              </div>
              <Button variant="ghost" size="icon" aria-label={nextShow ? 'Ver próximo show' : 'Adicionar show'} className="shrink-0 rounded-full border border-gold/20 text-gold" onClick={event => { event.stopPropagation(); nextShow ? navigate('/agenda') : setShowEventForm(true); }}>{nextShow ? <ArrowUpRight className="h-5 w-5" /> : <Plus className="h-5 w-5" />}</Button>
            </div>
            <div className="mt-5 flex flex-wrap items-center gap-2" onClick={event => event.stopPropagation()} onKeyDown={event => event.stopPropagation()}>
              <Button variant="outline" className="dashboard-itinerary gap-2 text-xs" onClick={() => navigate('/agenda')}>Ver Roteiro do Show<ChevronRight className="h-4 w-4" /></Button>
              {nextShow && <Popover>
                <PopoverTrigger asChild><Button variant="ghost" size="sm" className="gap-1.5 text-xs text-muted-foreground" aria-label="Mais ações do próximo show"><MoreHorizontal className="h-4 w-4" />Mais ações</Button></PopoverTrigger>
                <PopoverContent align="start" className="w-60 p-2"><div className="flex flex-col gap-1.5 [&>*]:w-full [&>*]:justify-start">
                  <GoogleCalendarShowButton show={nextShow} />
                  <OpenInMapsButton destination={nextShow.address || nextShow.local} />
                  {nextShowRecord && <>
                    <Button variant="outline" size="sm" aria-label="Editar próximo show" onClick={() => setEditingNextShow(true)}><Edit className="h-4 w-4 mr-1" />Editar</Button>
                    <Button variant="outline" size="sm" aria-label="Duplicar próximo show" onClick={() => duplicateShow(nextShowRecord.id)}><Copy className="h-4 w-4 mr-1" />Duplicar</Button>
                  </>}
                  <Button variant="outline" size="sm" aria-label="Compartilhar próximo show no WhatsApp" onClick={shareNextShow}><Share2 className="h-4 w-4 mr-1" />WhatsApp</Button>
                </div></PopoverContent>
              </Popover>}
            </div>
          </div>
        </div>

        <section aria-labelledby="dash-quick-title" className="dashboard-block">
          <h2 id="dash-quick-title" className="dashboard-block-title">Atalhos rápidos</h2>
          <div className="grid grid-cols-4 gap-2">
            {[
              { label: 'Cifras', icon: Music, onClick: () => navigate('/repertorio'), aria: 'Abrir Cifras' },
              { label: 'Gasto', icon: Receipt, onClick: () => setShowExpenseForm(true), aria: 'Adicionar Gasto' },
              { label: 'Flyer', icon: Image, onClick: () => navigate('/flyer'), aria: 'Abrir Gerador de Flyer' },
              { label: 'Contratos', icon: FileText, onClick: () => navigate('/contratos'), aria: 'Abrir Gerador de Contratos' },
            ].map(action => <Button key={action.label} type="button" variant="ghost" aria-label={action.aria} onClick={action.onClick} className="dashboard-quick-chip h-auto min-w-0 px-1"><action.icon className="h-5 w-5 text-gold" /><span>{action.label}</span></Button>)}
          </div>
        </section>

        <DashboardOperations
          hidden={hidden}
          afterEvents={
            <CollapsibleSection
              title="Finanças do mês"
              icon={Wallet}
              summary={<>Saldo disponível · <span className="font-semibold text-gold tabular-nums">{money(monthly.saldoDisponivel)}</span></>}
              actions={<Button variant="ghost" size="icon" className="h-8 w-8" aria-label="Abrir Finanças" onClick={() => navigate('/financas')}><ArrowUpRight className="h-4 w-4 text-gold" /></Button>}
              contentClassName="space-y-3"
            >
              <div className="grid grid-cols-2 gap-3">
                <div className="dashboard-mini-stat"><p className="text-xs text-muted-foreground">Entradas realizadas</p><p className="mt-1 font-semibold tabular-nums text-success">{money(monthly.faturamentoBruto)}</p></div>
                <div className="dashboard-mini-stat"><p className="text-xs text-muted-foreground">Gastos do mês</p><p className="mt-1 font-semibold tabular-nums text-destructive">{money(monthly.totalGastos)}</p></div>
              </div>
              <Collapsible>
                <CollapsibleTrigger className="group flex w-full items-center justify-between rounded-lg py-2 text-xs font-medium text-muted-foreground hover:text-foreground">Lucro, projeções e reservas<ChevronDown className="h-4 w-4 transition-transform group-data-[state=open]:rotate-180" /></CollapsibleTrigger>
                <CollapsibleContent><ul className="divide-y divide-border/60 text-sm">
                  {details.map(item => <li key={item.title} className="flex items-start justify-between gap-3 py-2.5"><div className="min-w-0"><p className="font-medium">{item.title}</p><p className="text-xs text-muted-foreground">{item.hint}</p></div><span className="shrink-0 font-semibold tabular-nums text-gold">{money(item.value)}</span></li>)}
                </ul></CollapsibleContent>
              </Collapsible>
            </CollapsibleSection>
          }
        />
        <DashboardOperations hidden={hidden} goalOnly />
        <section aria-label="Relatório" className="collapsible-block dashboard-block">
          <button type="button" className="collapsible-block-trigger group w-full" onClick={() => setReportOpen(true)} aria-label="Abrir Relatório financeiro">
            <span className="collapsible-block-heading">
              <FileBarChart className="collapsible-block-icon" aria-hidden="true" />
              <span className="min-w-0 text-left">
                <span className="collapsible-block-title">Relatório</span>
                <span className="collapsible-block-summary">Mês, trimestre, semestre ou ano em PDF</span>
              </span>
            </span>
            <ChevronRight className="h-5 w-5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
          </button>
        </section>
        {reportOpen && <FinancialReportDialog open={reportOpen} onOpenChange={setReportOpen} data={reportData} artist={displayName} />}
        <FounderVipDialog />
    </div>
  </>;
}
