import { useState } from 'react';
import { Button } from '@/components/ui/Button';

export function StatisticsFilterChips({
  label,
  allLabel,
  options,
  selectedId,
  onChange,
}: {
  label: string;
  allLabel?: string;
  options: Array<[string, string]>;
  selectedId: string;
  onChange: (id: string) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const collapsed = options.filter(([id], index) => index < 8 || id === selectedId);
  const visible = expanded ? options : collapsed;
  const choices = allLabel ? [['', allLabel], ...visible] : visible;
  return (
    <section className="mt-5 space-y-2" aria-label={label + ' auswählen'}>
      <h3 className="text-sm font-medium text-[var(--text-secondary)]">{label}</h3>
      <div className="flex flex-wrap gap-2">
        {choices.map(([id, name]) => (
          <Button
            key={id}
            variant={id === selectedId ? 'primary' : 'secondary'}
            className="!rounded-full !min-h-0 !px-3 !py-1.5 max-w-full text-left"
            aria-pressed={id === selectedId}
            onClick={() => onChange(id)}
          >
            <span className="break-words min-w-0">{name}</span>
          </Button>
        ))}
        {options.length > collapsed.length && (
          <Button
            variant="ghost"
            className="!rounded-full !min-h-0 !px-3 !py-1.5 border-dashed !border-[var(--border-subtle)]"
            aria-expanded={expanded}
            onClick={() => setExpanded((value) => !value)}
          >
            {expanded ? 'Weniger anzeigen' : `${options.length - visible.length} weitere anzeigen`}
          </Button>
        )}
      </div>
    </section>
  );
}
