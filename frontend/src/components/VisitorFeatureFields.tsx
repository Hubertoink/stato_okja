import { Button } from './ui/Button';
import { FieldError, FieldHint, FieldLabel, Input } from './ui/Field';
import {
  featureLabels,
  featureValues,
  invalidVisitorCounts,
  useVisitorFeatures,
  type VisitorCounts,
} from '@/lib/visitorFeatures';

type Props = {
  total: number;
  projectId?: string | null;
  type?: string;
  value?: VisitorCounts[] | null;
  onChange?: (entries: VisitorCounts[]) => void;
};

export function VisitorFeatureFields({ total, type, projectId, value, onChange }: Props) {
  const definitions = useVisitorFeatures();
  const entries = value || [];
  const visible = (definitions.data || []).filter(
    (feature) =>
      entries.some((entry) => entry.featureId === feature.id) ||
      (onChange &&
        feature.active &&
        (!feature.projectId || feature.projectId === projectId) &&
        (!feature.activityType || feature.activityType === type)),
  );
  const missing = entries.filter(
    (entry) => !visible.some((feature) => feature.id === entry.featureId),
  );
  if (definitions.isError)
    return (
      <FieldError>
        Besuchermerkmale konnten nicht geladen werden.
        <Button variant="ghost" onClick={() => void definitions.refetch()}>
          Erneut versuchen
        </Button>
      </FieldError>
    );
  if (!definitions.isSuccess || (!visible.length && !missing.length)) return null;
  const remove = (id: string) => entries.filter((item) => item.featureId !== id);
  const invalid = invalidVisitorCounts(entries, total);
  return (
    <details
      className="my-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-1)] p-3 md:p-4"
      open={!onChange || invalid || undefined}
    >
      <summary className="cursor-pointer font-medium">
        Besuchermerkmale
        <span className="ml-2 text-xs font-normal text-[var(--text-secondary)]">
          {entries.length} erfasst
        </span>
      </summary>
      {onChange && (
        <FieldHint>
          Freiwillige Angaben für insgesamt {total} Teilnahmen. Jedes Merkmal wird unabhängig
          gezählt. Nicht erfasste Merkmale bleiben leer.
        </FieldHint>
      )}
      {visible.map((feature) => {
        const entry = entries.find((item) => item.featureId === feature.id);
        const rest = total - (entry?.counts.reduce((sum, n) => sum + n, 0) ?? 0);
        const matches =
          (!feature.projectId || feature.projectId === projectId) &&
          (!feature.activityType || feature.activityType === type);
        const edit = onChange && feature.active && matches;
        const update = (counts: number[]) =>
          onChange?.([...remove(feature.id), { featureId: feature.id, counts }]);
        return (
          <div
            key={feature.id}
            className="mt-3 space-y-2 border-t border-[var(--border-subtle)] pt-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <strong className="text-sm break-words">
                {feature.name}
                {feature.active ? '' : ' (archiviert)'}
              </strong>
              {onChange && (
                <Button
                  size="sm"
                  variant="secondary"
                  aria-label={(entry ? 'Zurücksetzen ' : 'Erfassen ') + feature.name}
                  onClick={() =>
                    entry ? onChange(remove(feature.id)) : update(feature.options.map(() => 0))
                  }
                >
                  {entry ? 'Zurücksetzen' : 'Erfassen'}
                </Button>
              )}
            </div>
            {feature.description && <FieldHint>{feature.description}</FieldHint>}
            {entry && edit && (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {feature.options.map((label, index) => (
                  <FieldLabel key={label} className="break-words">
                    {label}
                    <Input
                      type="number"
                      inputMode="numeric"
                      min={0}
                      step={1}
                      max={total}
                      aria-label={feature.name + ' – ' + label}
                      value={entry.counts[index]}
                      onFocus={(event) => event.target.select()}
                      invalid={rest < 0}
                      onChange={(event) =>
                        update(
                          entry.counts.map((n, i) =>
                            i === index ? Number(event.target.value) : n,
                          ),
                        )
                      }
                    />
                  </FieldLabel>
                ))}
                {feature.kind !== 'count' && rest >= 0 && (
                  <div className="text-sm">
                    Keine Angabe
                    <div className="mt-1 py-2 font-semibold tabular-nums">{rest}</div>
                  </div>
                )}
              </div>
            )}
            {entry && !edit && (
              <p className="text-sm">
                {featureLabels(feature)
                  .map((label, i) => label + ' ' + featureValues(feature, entry.counts, total)[i])
                  .join(' · ')}
              </p>
            )}
            {entry && onChange && !matches && (
              <FieldError>
                Dieses Merkmal passt nicht zum gewählten Projekt. Bitte zurücksetzen oder das
                Projekt ändern.
              </FieldError>
            )}
            {entry && invalidVisitorCounts([entry], total) && (
              <FieldError>
                Bitte nur ganze Zahlen ab 0 eintragen, zusammen höchstens {total}.
              </FieldError>
            )}
          </div>
        );
      })}
      {missing.map((entry) => (
        <div key={entry.featureId} className="mt-2 text-sm">
          Merkmal nicht mehr verfügbar.
          {onChange && (
            <Button variant="ghost" onClick={() => onChange(remove(entry.featureId))}>
              Zurücksetzen
            </Button>
          )}
        </div>
      ))}
    </details>
  );
}
