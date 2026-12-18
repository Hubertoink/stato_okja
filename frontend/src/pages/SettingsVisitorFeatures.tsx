import { useRef, useState } from 'react';
import { Pencil, Plus, Save } from 'lucide-react';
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
import Modal from '@/components/Modal';
import { useEditorShortcuts } from '@/lib/useEditorShortcuts';
import { Tooltip } from '@/components/ui/Tooltip';
import { ArchiveIconButton, CloseButton, IconButton } from '@/components/ui/Button';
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
  const features = items.data ?? [];
  const archivedCount = features.filter((item) => !item.active).length;
  const rows = features.filter((item) => item.active || archive);
  const form = useRef<HTMLFormElement>(null);
  const error = (save.error as { response?: { data?: { message?: unknown } } } | null)?.response
    ?.data?.message;

  function open(feature?: VisitorFeature) {
    save.reset();
    setEditing(feature?.id);
    setDraft(feature ?? empty);
    setAnswers('');
  }

  const saveError = save.isError && (
    <FieldError>
      {typeof error === 'string'
        ? error
        : 'Merkmal konnte nicht gespeichert werden. Bitte Angaben prüfen.'}
    </FieldError>
  );

  function close() {
    if (save.isPending) return;
    save.reset();
    setDraft(null);
  }

  useEditorShortcuts({
    enabled: !!draft && !!canManage,
    onClose: close,
    onSave: () => form.current?.requestSubmit(),
  });

  return (
    <section className="modern-card p-4 md:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0 flex-1 basis-64">
          <h3 className="text-xl font-semibold text-viridian">Besuchermerkmale</h3>
          <p className="text-gray-600">
            Freiwillige Angaben pro Aktivität, unabhängig von Alter und Geschlecht
          </p>
          {access?.visitorFeatures?.canCreateOwn === false && (
            <p className="taxonomy-lock-hint">
              Eigene Besuchermerkmale sind durch die Vererbungsregeln gesperrt.
            </p>
          )}
        </div>
        <div className="ml-auto flex items-center gap-3">
          {archivedCount > 0 && (
            <Toggle
              checked={archive}
              onChange={setArchive}
              ariaLabel="Archiv"
              label={
                <span>
                  Archiv <span className="text-xs text-gray-500">({archivedCount})</span>
                </span>
              }
            />
          )}
          <Tooltip text="Neues Besuchermerkmal">
            <IconButton
              size="icon-touch"
              className="!rounded-full shadow"
              disabled={!canManage || save.isPending}
              onClick={() => open()}
              aria-label="Neues Besuchermerkmal"
            >
              <Plus aria-hidden />
            </IconButton>
          </Tooltip>
        </div>
      </div>
      {!draft && saveError}
      {items.isError && <FieldError>Besuchermerkmale konnten nicht geladen werden.</FieldError>}
      <div className="divide-y">
        {items.isSuccess && !rows.length && (
          <p className="py-6 text-gray-500">Noch keine aktiven Besuchermerkmale.</p>
        )}
        {rows.map((item) => (
          <article
            key={item.id}
            className={
              'flex items-center justify-between gap-3 py-3' +
              (item.isInherited ? ' bg-gray-50' : '')
            }
          >
            <div className="min-w-0 break-words">
              <h4 className="flex flex-wrap items-center gap-2 font-medium text-viridian">
                <span className="min-w-0 hyphens-auto">{item.name}</span>
                {item.isInherited && (
                  <span className="rounded bg-cambridge-blue/20 px-1.5 py-0.5 text-xs text-cambridge-blue">
                    Geerbt{item.sourceOrgName && ' aus ' + item.sourceOrgName}
                  </span>
                )}
                {!item.active && (
                  <span className="rounded bg-[var(--surface-2)] px-1.5 py-0.5 text-xs text-[var(--text-muted)]">
                    Archiviert
                  </span>
                )}
              </h4>
              <p className="text-sm text-gray-600">
                {kinds[item.kind]} ·{' '}
                {item.projectId
                  ? projects.find((p) => p.id === item.projectId)?.title || 'Projekt'
                  : types[item.activityType || ''] || 'Alle Aktivitäten'}
              </p>
              {item.kind === 'distribution' && (
                <p className="text-sm">{item.options.join(' · ')}</p>
              )}
              {item.description && <p className="mt-1 text-sm">{item.description}</p>}
            </div>
            {canManage && !item.isInherited && (
              <div className="flex shrink-0 items-center gap-2">
                <IconButton
                  variant="ghost"
                  size="icon-compact"
                  className="!h-7 !w-7 !rounded-full !bg-viridian/10 !text-viridian hover:!bg-viridian/20"
                  title="Bearbeiten"
                  aria-label={item.name + ' bearbeiten'}
                  disabled={save.isPending}
                  onClick={() => open(item)}
                >
                  <Pencil aria-hidden />
                </IconButton>
                <ArchiveIconButton
                  size="icon-compact"
                  restore={!item.active}
                  title={item.active ? 'Archivieren' : 'Wiederherstellen'}
                  aria-label={item.name + (item.active ? ' archivieren' : ' wiederherstellen')}
                  disabled={save.isPending}
                  onClick={() => save.mutate({ id: item.id, active: !item.active })}
                />
              </div>
            )}
          </article>
        ))}
      </div>
      {draft && canManage && (
        <Modal
          open
          onClose={close}
          maxWidth="lg"
          showCloseButton={false}
          title={editing ? 'Besuchermerkmal bearbeiten' : 'Neues Besuchermerkmal'}
        >
          <form
            ref={form}
            onSubmit={(event) => {
              event.preventDefault();
              if (save.isPending) return;
              const options =
                draft.kind === 'distribution'
                  ? answers
                      .split('\n')
                      .map((option) => option.trim())
                      .filter(Boolean)
                  : [];
              save.mutate(
                editing ? { id: editing, description: draft.description } : { ...draft, options },
                { onSuccess: () => setDraft(null) },
              );
            }}
          >
            <div className="space-y-4">
              <div className="grid gap-4">
                <FieldLabel className="space-y-1">
                  Bezeichnung *
                  <Input
                    required
                    disabled={!!editing}
                    maxLength={100}
                    value={draft.name}
                    placeholder="z. B. Erstbesuche"
                    onChange={(event) => setDraft({ ...draft, name: event.target.value })}
                  />
                </FieldLabel>
                <FieldLabel className="space-y-1">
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
                <FieldLabel className="space-y-1">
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
              <FieldLabel className="space-y-1">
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
                  <FieldLabel className="space-y-1">
                    Gültig für
                    <Select
                      value={draft.projectId || draft.activityType || ''}
                      onChange={(event) => {
                        const value = event.target.value;
                        const projectId = value && !types[value] ? value : null;
                        setDraft({
                          ...draft,
                          projectId,
                          activityType: types[value] ? value : null,
                        });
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
                      Projektgebundene Merkmale bleiben in dieser Organisation. Wähle einen
                      Angebotstyp oder alle Aktivitäten, um die Vererbung zu ermöglichen.
                    </FieldHint>
                  )}
                  <FieldHint>
                    Bitte keine Namen angeben. Nach dem Anlegen lässt sich nur der Hinweis ändern.
                  </FieldHint>
                </>
              )}

              {editing && (
                <FieldHint>Bei bestehenden Merkmalen lässt sich nur der Hinweis ändern.</FieldHint>
              )}
              {saveError}
            </div>
            <div
              data-scroll-footer
              className="settings-modal-actions entity-form-actions -mx-4 px-4 md:-mx-6 md:px-6"
            >
              <div className="flex flex-1 items-center">
                <Tooltip text="Abbrechen">
                  <CloseButton onClick={close} disabled={save.isPending} aria-label="Abbrechen" />
                </Tooltip>
              </div>
              <div className="flex flex-1 items-center justify-end">
                <Tooltip text="Speichern">
                  <IconButton type="submit" disabled={save.isPending} aria-label="Speichern">
                    <Save aria-hidden />
                  </IconButton>
                </Tooltip>
              </div>
            </div>
          </form>
        </Modal>
      )}
    </section>
  );
}
