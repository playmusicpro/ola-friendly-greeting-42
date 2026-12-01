import { useId, type ReactNode } from 'react';
import { ChevronDown, type LucideIcon } from 'lucide-react';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { cn } from '@/lib/utils';

type CollapsibleSectionProps = {
  title: string;
  summary: ReactNode;
  children: ReactNode;
  icon?: LucideIcon;
  actions?: ReactNode;
  defaultOpen?: boolean;
  className?: string;
  contentClassName?: string;
};

export default function CollapsibleSection({
  title,
  summary,
  children,
  icon: Icon,
  actions,
  defaultOpen = false,
  className,
  contentClassName,
}: CollapsibleSectionProps) {
  const titleId = useId();

  return (
    <section aria-labelledby={titleId} className={cn('collapsible-block dashboard-block', className)}>
      <Collapsible defaultOpen={defaultOpen}>
        <div className="collapsible-block-header">
          <CollapsibleTrigger asChild>
            <button
              type="button"
              className="collapsible-block-trigger group"
              aria-label={`${title}: abrir ou fechar detalhes`}
            >
              <span className="collapsible-block-heading">
                {Icon && <Icon className="collapsible-block-icon" aria-hidden="true" />}
                <span className="min-w-0">
                  <span id={titleId} className="collapsible-block-title">{title}</span>
                  <span className="collapsible-block-summary">{summary}</span>
                </span>
              </span>
              <ChevronDown className="collapsible-block-chevron" aria-hidden="true" />
            </button>
          </CollapsibleTrigger>
          {actions && <div className="collapsible-block-actions">{actions}</div>}
        </div>
        <CollapsibleContent className="collapsible-block-content">
          <div className={cn('collapsible-block-inner', contentClassName)}>{children}</div>
        </CollapsibleContent>
      </Collapsible>
    </section>
  );
}
