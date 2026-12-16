import { BriefcaseBusiness, UserRound } from 'lucide-react';
import { useFinancialAccount } from '@/contexts/FinancialAccountContext';
import type { FinancialContext } from '@/types/statementImport';

const accounts: { value: FinancialContext; label: string; shortLabel: string; icon: typeof BriefcaseBusiness }[] = [
  { value: 'career', label: 'Minha Carreira / PJ', shortLabel: 'Carreira', icon: BriefcaseBusiness },
  { value: 'personal', label: 'Pessoal (PF)', shortLabel: 'Pessoal (PF)', icon: UserRound },
];

export default function FinancialAccountSwitcher({ sidebar = false }: { sidebar?: boolean }) {
  const { account, setAccount } = useFinancialAccount();
  return (
    <div className={`financial-account-switcher ${sidebar ? 'financial-account-switcher-sidebar' : ''}`}>
      <p className="financial-account-label">Conta em uso</p>
      <div className="financial-account-options" role="group" aria-label="Selecionar conta">
        {accounts.map(({ value, label, shortLabel, icon: Icon }) => (
          <button
            key={value}
            type="button"
            className="financial-account-option"
            aria-label={label}
            aria-pressed={account === value}
            onClick={() => setAccount(value)}
          >
            <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{shortLabel}</span>
          </button>
        ))}
      </div>
      <p className="sr-only" aria-live="polite">Conta selecionada: {account === 'career' ? 'Minha Carreira / PJ' : 'Pessoal (PF)'}</p>
    </div>
  );
}
