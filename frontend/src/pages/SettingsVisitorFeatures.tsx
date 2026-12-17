import { useState } from 'react';
import { Archive, ArchiveRestore, Pencil, Plus } from 'lucide-react';
import { useAuth, canManageSettingsDestructiveActions } from '@/lib/auth';
import { useTaxonomyAccess } from '@/lib/taxonomy';
import { useProjects } from '@/lib/projects';
import { useOrgScopedQueryState } from '@/lib/orgScope';
import {
  useVisitorFeatures,
  useSaveVisitorFeature,
  type VisitorFeature,
  type FeatureInput,
} from '@/lib/visitorFeatures';
import { Button } from '@/components/ui/Button';
import { Input, Select, Textarea, FieldLabel, FieldHint, FieldError } from '@/components/ui/Field';
import Toggle from '@/components/Toggle';

const kinds = { count: 'Anzahl', binary: 'Ja / Nein', distribution: 'Eigene Verteilung' };
const types: Record<string, string> = {
  open_door: 'Offene Tür',
  project_open: 'Projekt (offen)',
  project_closed: 'Projekt (geschlossen)',
  event: 'Veranstaltung',
  outreach: 'Aufsuchend',
};
const empty: FeatureInput = {
  name: '',
  description: '',
  kind: 'count',
  options: [],
  activityType: null,
  projectId: null,
};

export default function SettingsVisitorFeatures() {
  const { scopeKey } = useOrgScopedQueryState();
  return <FeatureList key={scopeKey} />;
}

function FeatureList() {
  const { user } = useAuth();
  const { data: access } = useTaxonomyAccess();
  const canManage =
    canManageSettingsDestructiveActions(user?.role) && access?.visitorFeatures?.canCreateOwn;
  const items = useVisitorFeatures();
  const { data: projects = [] } = useProjects();
  const save = useSaveVisitorFeature();
  const [draft, setDraft] = useState<FeatureInput | null>(null);
  const [editing, setEditing] = useState<string>();
  const [answers, setAnswers] = useState('');
  const [archive, setArchive] = useState(false);
  const rows = (items.data || []).filter((item) => item.active !== archive);
  const error = (save.error as { response?: { data?: { message?: unknown } } } | null)?.response
    ?.data?.message;

  function open(feature?: VisitorFeature) {
    save.reset();
    setEditing(feature?.id);
    setDraft(feature ?? empty);
    setAnswers('');
  }

  return (
    <section className="modern-card space-y-4 p-4 md:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-xl font-semibold text-viridian">Besuchermerkmale</h3>
        {canManage && !draft && (
          <Button onClick={() => open()}>
            <Plus />
            Merkmal anlegen
          </Button>
        )}
      </div>
      <p className="max-w-3xl text-sm text-[var(--text-secondary)]">
        Erfasse zusätzliche Angaben als Summen pro Aktivität, unabhängig von Alter und Geschlecht.
        Verwende nur erforderliche, freiwillige Angaben und keine Namen.
      </p>
      {access?.visitorFeatures?.canCreateOwn === false && (
        <FieldHint>Eigene Besuchermerkmale sind durch die Vererbungsregeln gesperrt.</FieldHint>
      )}
      {draft && (
        <form
          className="space-y-4 rounded-xl border border-[var(--border-subtle)] p-4"
          onSubmit={(event) => {
            event.preventDefault();
            const options = answers
              .split('\n')
              .map((option) => option.trim())
              .filter(Boolean);
            save.mutate(
              editing ? { id: editing, description: draft.description } : { ...draft, options },
              {
                onSuccess: (feature) => {
                  setDraft(null);
                  setArchive(!feature.active);
                },
              },
            );
          }}
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <FieldLabel>
              Bezeichnung
              <Input
                required
                disabled={!!editing}
                maxLength={100}
                value={draft.name}
                placeholder="z. B. Erstbesuche"
                onChange={(event) => setDraft({ ...draft, name: event.target.value })}
              />
            </FieldLabel>
            <FieldLabel>
              Erfassungsart
              <Select
                disabled={!!editing}
                value={draft.kind}
                onChange={(event) =>
                  setDraft({ ...draft, kind: event.target.value as FeatureInput['kind'] })
                }
              >
                {Object.entries(kinds).map(([id, label]) => (
                  <option key={id} value={id}>
                    {label}
                  </option>
                ))}
              </Select>
            </FieldLabel>
          </div>
          {!editing && draft.kind === 'distribution' && (
            <FieldLabel>
              Antwortmöglichkeiten
              <Textarea
                required
                rows={4}
                placeholder="Eine Antwort pro Zeile"
                value={answers}
                onChange={(event) => setAnswers(event.target.value)}
              />
              <FieldHint>
                2 bis 30 eindeutige Antworten. „Keine Angabe“ wird automatisch ergänzt.
              </FieldHint>
            </FieldLabel>
          )}
          <FieldLabel>
            Hinweis zur Erfassung (optional)
            <Textarea
              maxLength={500}
              rows={2}
              value={draft.description}
              onChange={(event) => setDraft({ ...draft, description: event.target.value })}
            />
          </FieldLabel>
          {!editing && (
            <>
              <FieldLabel>
                Gültig für
                <Select
                  value={draft.projectId || draft.activityType || ''}
                  onChange={(event) => {
                    const value = event.target.value;
                    const projectId = value && !types[value] ? value : null;
                    setDraft({ ...draft, projectId, activityType: types[value] ? value : null });
                  }}
                >
                  <option value="">Alle Aktivitäten</option>
                  <optgroup label="Angebotstyp">
                    {Object.entries(types).map(([id, label]) => (
                      <option key={id} value={id}>
                        {label}
                      </option>
                    ))}
                  </optgroup>
                  <optgroup label="Projekt">
                    {projects
                      .filter((p) => !p.archived)
                      .map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.title}
                        </option>
                      ))}
                  </optgroup>
                </Select>
              </FieldLabel>
              {draft.projectId && (
                <FieldHint>
                  Projektgebundene Merkmale bleiben in dieser Organisation. Wähle einen Angebotstyp
                  oder alle Aktivitäten, um die Vererbung zu ermöglichen.
                </FieldHint>
              )}
              <FieldHint>
                Nach dem Anlegen lässt sich nur der Hinweis ändern. Für andere Antworten kannst du
                das Merkmal archivieren und ein neues anlegen.
              </FieldHint>
            </>
          )}
          <div className="flex flex-wrap gap-2">
            <Button type="submit" disabled={save.isPending}>
              Speichern
            </Button>
            <Button
              variant="secondary"
              disabled={save.isPending}
              onClick={() => {
                save.reset();
                setDraft(null);
              }}
            >
              Abbrechen
            </Button>
          </div>
        </form>
      )}
      {save.isError && (
        <FieldError>
          {typeof error === 'string'
            ? error
            : 'Merkmal konnte nicht gespeichert werden. Bitte Angaben prüfen.'}
        </FieldError>
      )}
      <Toggle checked={archive} onChange={setArchive} label="Archiv anzeigen" />
      {items.isError && <FieldError>Besuchermerkmale konnten nicht geladen werden.</FieldError>}
      {items.isSuccess && !rows.length && (
        <p className="py-4 text-sm">
          {archive ? 'Das Archiv ist leer.' : 'Noch keine aktiven Besuchermerkmale.'}
        </p>
      )}
      {rows.map((item) => (
        <article
          key={item.id}
          className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-4"
        >
          <div className="min-w-0 flex-1 break-words">
            <h4 className="font-semibold">
              {item.name}
              {item.isInherited && ' · Geerbt von ' + item.sourceOrgName}
            </h4>
            <p className="text-sm text-[var(--text-secondary)]">
              {kinds[item.kind]} ·{' '}
              {item.projectId
                ? projects.find((p) => p.id === item.projectId)?.title || 'Projekt'
                : types[item.activityType || ''] || 'Alle Aktivitäten'}
            </p>
            {item.kind === 'distribution' && <p className="text-sm">{item.options.join(' · ')}</p>}
            {item.description && <p className="mt-1 text-sm">{item.description}</p>}
          </div>
          {canManage && !item.isInherited && !draft && (
            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant="ghost" onClick={() => open(item)}>
                <Pencil />
                Hinweis
              </Button>
              <Button
                size="sm"
                variant="secondary"
                disabled={save.isPending}
                onClick={() => save.mutate({ id: item.id, active: !item.active })}
              >
                {item.active ? <Archive /> : <ArchiveRestore />}
                {item.active ? 'Archivieren' : 'Aktivieren'}
              </Button>
            </div>
          )}
        </article>
      ))}
    </section>
  );
}
