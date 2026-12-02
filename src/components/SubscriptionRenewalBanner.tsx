import { CalendarClock } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { useSubscription } from '@/hooks/useSubscription';

export default function SubscriptionRenewalBanner() {
  const { renewalReminder } = useSubscription();
  if (!renewalReminder) return null;

  const planLabel = renewalReminder.planType === 'monthly' ? 'Plano Mensal' : 'Plano Anual';
  const daysLabel = `${renewalReminder.daysRemaining} ${renewalReminder.daysRemaining === 1 ? 'dia' : 'dias'}`;

  return (
    <section
      role="status"
      aria-label="Aviso de renovação do plano"
      className="mb-5 flex flex-col gap-3 rounded-xl border border-gold/25 bg-card/70 px-4 py-3 backdrop-blur-xl sm:flex-row sm:items-center"
    >
      <div className="flex min-w-0 flex-1 items-start gap-3">
        <CalendarClock className="mt-0.5 h-5 w-5 shrink-0 text-gold" aria-hidden="true" />
        <div className="min-w-0">
          <p className="text-sm font-medium text-foreground">Seu {planLabel} vence em {daysLabel}.</p>
          <p className="mt-0.5 text-xs text-muted-foreground">Renove para continuar usando as ferramentas sem interrupção.</p>
        </div>
      </div>
      <Button asChild size="sm" variant="outline" className="shrink-0 border-gold/30 hover:bg-gold/10">
        <Link to="/planos">Renovar agora</Link>
      </Button>
    </section>
  );
}
