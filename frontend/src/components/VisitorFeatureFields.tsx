import { useId, useState } from 'react';
import { Info } from 'lucide-react';
import ActivityCohortCountField from './ActivityCohortCountField';
import { Button, CloseButton } from './ui/Button';
import { FieldError } from './ui/Field';
import {
  featureLabels,
  featureValues,
  invalidVisitorCounts,
  useVisitorFeatures,
  type VisitorCounts,
  type VisitorFeature,
} from '@/lib/visitorFeatures';

type Props = {
  total: number;
  tapMode?: boolean;
  projectId?: string | null;
  type?: string;
  value?: VisitorCounts[] | null;
  onChange?: (entries: VisitorCounts[]) => void;
};

export function VisitorFeatureFields({ total, type, projectId, value, onChange, tapMode }: Props) {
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
  return (
    <section
      aria-label="Besuchermerkmale"
      className={
        onChange
          ? 'my-2 space-y-2 text-sm'
          : 'my-3 space-y-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-1)] p-3 text-sm'
      }
    >
      {!onChange && <h4 className="font-medium">Besuchermerkmale</h4>}
      {visible.map((feature) => {
        const entry = entries.find((item) => item.featureId === feature.id);
        const matches =
          (!feature.projectId || feature.projectId === projectId) &&
          (!feature.activityType || feature.activityType === type);
        return (
          <FeatureRow
            key={feature.id}
            feature={feature}
            total={total}
            tapMode={tapMode}
            entry={entry}
            matches={matches}
            onChange={
              onChange &&
              ((counts) => {
                const next = remove(feature.id);
                if (counts) next.push({ featureId: feature.id, counts });
                onChange(next);
              })
            }
          />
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
    </section>
  );
}

function FeatureRow({
  feature,
  total,
  entry,
  matches,
  tapMode,
  onChange,
}: {
  feature: VisitorFeature;
  total: number;
  entry?: VisitorCounts;
  matches: boolean;
  tapMode?: boolean;
  onChange?: (counts?: number[]) => void;
}) {
  const [hintOpen, setHintOpen] = useState(false);
  const id = useId();
  const editable = onChange && feature.active && matches;
  const single = feature.kind === 'count';
  const counts = entry?.counts ?? feature.options.map(() => 0);
  const remaining = total - counts.reduce((sum, n) => sum + n, 0);
  const invalid = entry && invalidVisitorCounts([entry], total);

  function field(index: number) {
    return (
      <ActivityCohortCountField
        mode={tapMode ? 'tap' : 'input'}
        ariaLabel={feature.name + ' – ' + feature.options[index]}
        describedBy={id + '-limit'}
        placeholder="–"
        empty={!entry}
        value={counts[index]}
        max={Math.max(0, remaining + counts[index])}
        onChange={(value) => onChange?.(counts.map((n, i) => (i === index ? value : n)))}
        onClear={() => {
          const next = counts.map((n, i) => (i === index ? 0 : n));
          onChange?.(next.some(Boolean) ? next : undefined);
        }}
      />
    );
  }

  return (
    <div>
      <div className="activity-cohort-grid">
        <div className={editable && single ? 'col-span-3 min-w-0' : 'col-span-4 min-w-0'}>
          <div className="flex flex-wrap items-center gap-x-2">
            {feature.description ? (
              <Button
                variant="ghost"
                size="sm"
                className="min-w-0 !justify-start !gap-1 !px-0 !py-0 text-left !text-sm !font-normal !text-viridian max-[359px]:!text-xs"
                aria-expanded={hintOpen}
                aria-controls={id + '-hint'}
                onClick={() => setHintOpen(!hintOpen)}
              >
                <span className="min-w-0 hyphens-auto break-words">{feature.name}</span>
                <Info aria-hidden className="shrink-0" />
              </Button>
            ) : (
              <span className="min-w-0 hyphens-auto break-words">{feature.name}</span>
            )}
            {!feature.active && <span className="text-xs">(archiviert)</span>}
            {editable && (
              <span id={id + '-limit'} className="text-xs text-[var(--text-secondary)]">
                {!single && 'zusammen '}max. {total}
              </span>
            )}
          </div>
        </div>
        {editable && single && field(0)}
        {entry && onChange && (
          <CloseButton
            size="icon-compact"
            className="justify-self-center"
            aria-label={'Zurücksetzen ' + feature.name}
            title="Zurücksetzen"
            onClick={() => onChange()}
          />
        )}
      </div>
      {feature.description && (
        <p
          id={id + '-hint'}
          hidden={!hintOpen}
          className="my-1 whitespace-pre-line break-words text-xs text-[var(--text-secondary)]"
        >
          {feature.description}
        </p>
      )}
      {editable && !single && (
        <div className="mt-1 flex flex-wrap items-end gap-x-4 gap-y-2">
          {feature.options.map((label, index) => (
            <div key={label} className="flex max-w-full items-center gap-2">
              <span className="min-w-0 break-words">{label}</span>
              <div className="w-[3.15rem] shrink-0 sm:w-[3.75rem]">{field(index)}</div>
            </div>
          ))}
          {entry && remaining >= 0 && (
            <span className="self-center text-xs text-[var(--text-secondary)]">
              Keine Angabe {remaining}
            </span>
          )}
        </div>
      )}
      {entry && !editable && (
        <p className="break-words text-[var(--text-secondary)]">
          {single
            ? counts[0]
            : featureLabels(feature)
                .map((label, i) => label + ' ' + featureValues(feature, counts, total)[i])
                .join(' · ')}
        </p>
      )}
      {entry && onChange && !matches && (
        <FieldError>
          Dieses Merkmal passt nicht zum gewählten Projekt. Bitte zurücksetzen oder das Projekt
          ändern.
        </FieldError>
      )}
      {invalid && (
        <FieldError>
          Bitte die Anzahl korrigieren. Erlaubt sind zusammen höchstens {total}.
        </FieldError>
      )}
    </div>
  );
}
