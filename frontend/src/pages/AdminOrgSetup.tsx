import { InvitationMessageField } from '@/components/InvitationMessageField';
import { invitationFeedback } from '@/lib/invitationFeedback';
import { OrganizationModuleControls } from '@/components/OrganizationModulesMenu';
import { updateOrganizationModule, type OrganizationModule } from '@/lib/organizationModules';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import Modal from '@/components/Modal';
import { useToast } from '@/components/Toast';
import {
  createOrgApi,
  createLocalUserApi,
  inviteUserApi,
  listOrgs,
  type OrgDto,
  type OrgMoveImpactItem,
  type OrgMovePreview,
  type OrgTaxonomySettingsSnapshot,
  listUsersByOrg,
  previewMoveOrgApi,
  moveOrgWithConfirmationApi,
  getOrgTaxonomySettings,
  updateOrgTaxonomySettings,
  updateOrgDefaultLocale,
  updateOrgBranding,
  uploadOrganizationBanner,
} from '@/lib/orgs';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { ActionMenu } from '@/components/UserActions';
import { MenuItem } from '@/components/ui/Menu';
import { Tooltip } from '@/components/ui/Tooltip';
import { canAccessOrgMove } from '@/lib/orgMoveConfig';
import {
  Shield,
  User as UserIcon,
  Building2,
  ChevronDown,
  ChevronRight,
  Users,
  Settings2,
  ArrowRightLeft,
  Network, Workflow, Plus, House, CornerDownRight, ContactRound, Pencil, LockKeyhole, Info,
  ChevronLeft, Check, Layers, Languages, Trash2,
  Save as SaveIcon,
  X as XIcon,
  Mail,
  Download,
  FileUp,
  FileText,
  Upload,
  FolderOpen,
  Tag,
  UsersRound,
  ImagePlus,
} from 'lucide-react';
import ProtectedImage, { useResolvedImageSrc } from '@/components/ProtectedImage';
import DeleteOrgModal from '@/components/DeleteOrgModal';
import DemoHoverHint from '@/demo/DemoHoverHint';
import Toggle from '@/components/Toggle';
import { DEFAULT_PUBLIC_CONFIG, fetchPublicConfig, type PublicConfig } from '@/lib/publicConfig';
import PasswordRequirementsHint from '@/components/PasswordRequirementsHint';
import { getPasswordValidationMessage } from '@/lib/passwordPolicy';
import { getEmailValidationMessage } from '@/lib/emailValidation';
import { autoT } from '@/i18n/auto';
import { APP_LOCALES, type AppLocale } from '@/i18n/locales';
import { Button, CreateButton, IconButton } from '@/components/ui/Button';
import { EditorActions } from '@/components/ui/EditorFrame';
import './OrgUserManagement.css';
import './AdminOrgSetup.css';
import { ColorPicker } from '@/components/ui/ColorPicker';
import {
  areas, defaultsForChildren, inherited, itemLabel, local, resolved, sameRules, sourceOf,
  type Area, type Item, type Rule,
} from '@/lib/organizationRules';
import { extractAccentColorFromImage } from '@/lib/imageAccentColor';
import { Input, Select } from '@/components/ui/Field';
import { PageHeader } from '@/components/ui/PageHeader';
import { HeaderSearchAction } from '@/components/ui/HeaderActions';
import { FilterChip } from '@/components/ui/FilterChip';
import { getSelectableTaxonomyChipStyle } from '@/lib/taxonomyChipStyles';
import {
  downloadBlob,
  downloadOrgMasterData,
  downloadOrgMasterDataTemplate,
  importOrgMasterData,
  previewOrgMasterDataImport,
  type OrgMasterDataPreview,
} from '@/lib/orgMasterData';

const taxonomyNeutralButtonClass =
  'min-h-11 touch-manipulation rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-1)] px-3 py-2 text-sm text-[var(--text-secondary)] transition-colors hover:bg-[var(--interactive-soft)]';

function MasterDataTransferModal({
  org,
  open,
  onClose,
  onImported,
}: {
  org: OrgDto | null;
  open: boolean;
  onClose: () => void;
  onImported: () => void;
}) {
  const { t } = useTranslation('common');
  const { showToast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [content, setContent] = useState('');
  const [preview, setPreview] = useState<OrgMasterDataPreview | null>(null);
  const [previewing, setPreviewing] = useState(false);
  const [importing, setImporting] = useState(false);
  const [downloading, setDownloading] = useState<'export' | 'template' | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) return;
    setContent('');
    setPreview(null);
    setPreviewing(false);
    setImporting(false);
    setDownloading(null);
    setError(null);
  }, [open]);

  const updateContent = (value: string) => {
    setContent(value);
    setPreview(null);
    setError(null);
  };

  const readError = (err: unknown) => {
    const message = (err as { response?: { data?: { message?: unknown } } })?.response?.data
      ?.message;
    return Array.isArray(message)
      ? message.join(' ')
      : String(message || t('masterData.errorGeneric'));
  };

  const inspect = async () => {
    if (!org || !content.trim()) {
      setError(t('masterData.noContent'));
      return;
    }
    try {
      setPreviewing(true);
      setError(null);
      setPreview(await previewOrgMasterDataImport(org.id, content));
    } catch (err) {
      setPreview(null);
      setError(readError(err));
    } finally {
      setPreviewing(false);
    }
  };

  const itemLabels: Record<keyof OrgMasterDataPreview['counts'], string> = {
    categories: t('masterData.categories'),
    tags: t('masterData.tags'),
    cohorts: t('masterData.cohorts'),
    locations: t('masterData.locations'),
  };
  const createdTotal = preview
    ? Object.values(preview.counts).reduce((sum, count) => sum + count.create, 0)
    : 0;
  const blockedSections = preview
    ? Object.entries(preview.counts).filter(([, count]) => count.blocked)
    : [];

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={t('masterData.title', { name: org?.name || '' })}
      maxWidth="2xl"
      variant="information"
    >
      <div className="space-y-5 pt-5">
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-2)] p-4">
          <div className="flex items-start gap-3">
            <FileText className="mt-0.5 h-5 w-5 shrink-0 text-viridian" />
            <div>
              <h4 className="font-semibold text-[var(--text-primary)]">
                {t('masterData.exportTitle')}
              </h4>
              <p className="mt-1 text-sm text-[var(--text-secondary)]">
                {t('masterData.exportDescription')}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={downloading !== null}
                  className={taxonomyNeutralButtonClass}
                  onClick={async () => {
                    if (!org) return;
                    try {
                      setDownloading('export');
                      const exported = await downloadOrgMasterData(org.id);
                      downloadBlob(exported.blob, exported.filename);
                    } catch (err) {
                      showToast(readError(err), { type: 'error' });
                    } finally {
                      setDownloading(null);
                    }
                  }}
                >
                  <Download className="h-4 w-4" />{' '}
                  {downloading === 'export' ? t('masterData.downloading') : t('masterData.export')}
                </button>
                <button
                  type="button"
                  disabled={downloading !== null}
                  className={taxonomyNeutralButtonClass}
                  onClick={async () => {
                    try {
                      setDownloading('template');
                      const template = await downloadOrgMasterDataTemplate();
                      downloadBlob(template.blob, template.filename);
                    } catch (err) {
                      showToast(readError(err), { type: 'error' });
                    } finally {
                      setDownloading(null);
                    }
                  }}
                >
                  <FileText className="h-4 w-4" />{' '}
                  {downloading === 'template'
                    ? t('masterData.downloading')
                    : t('masterData.template')}
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-3">
          <div>
            <h4 className="font-semibold text-[var(--text-primary)]">
              {t('masterData.importTitle')}
            </h4>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              {t('masterData.importDescription')}
            </p>
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept=".yaml,.yml,text/yaml,application/x-yaml"
            className="hidden"
            onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = '';
              if (!file) return;
              void file
                .text()
                .then(updateContent)
                .catch(() => setError(t('masterData.fileReadError')));
            }}
          />
          <button
            type="button"
            className={taxonomyNeutralButtonClass}
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload className="h-4 w-4" /> {t('masterData.selectFile')}
          </button>
          <label
            className="block text-sm font-medium text-[var(--text-primary)]"
            htmlFor="master-data-yaml"
          >
            {t('masterData.pasteLabel')}
          </label>
          <textarea
            id="master-data-yaml"
            value={content}
            onChange={(event) => updateContent(event.target.value)}
            placeholder={t('masterData.placeholder')}
            className="min-h-52 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--input-bg)] p-3 font-mono text-xs text-[var(--text-primary)] outline-none focus:border-viridian focus:ring-2 focus:ring-viridian/20"
            spellCheck={false}
          />
          <Button
            type="button"
            disabled={previewing || !content.trim()}
            onClick={() => void inspect()}
          >
            <FileUp className="h-4 w-4" />{' '}
            {previewing ? t('masterData.inspecting') : t('masterData.preview')}
          </Button>
        </div>

        {error && (
          <div className="rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </div>
        )}
        {preview && (
          <div className="space-y-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-2)] p-4">
            <div>
              <h4 className="font-semibold text-[var(--text-primary)]">
                {t('masterData.previewTitle')}
              </h4>
              {preview.sourceOrganization && (
                <p className="mt-1 text-sm text-[var(--text-secondary)]">
                  {t('masterData.source', { name: preview.sourceOrganization })}
                </p>
              )}
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {Object.entries(preview.counts).map(([kind, count]) => (
                <div
                  key={kind}
                  className={`rounded-lg border px-3 py-2 ${count.blocked ? 'border-[var(--status-danger-text)] bg-[var(--status-danger-bg)] text-[var(--status-danger-text)]' : 'border-[var(--border-subtle)] bg-[var(--surface-1)]'}`}
                >
                  <div
                    className={`text-xs font-medium ${count.blocked ? 'text-[var(--status-danger-text)]' : 'text-[var(--text-muted)]'}`}
                  >
                    {itemLabels[kind as keyof OrgMasterDataPreview['counts']]}
                  </div>
                  {count.blocked ? (
                    <div className="mt-1 text-sm font-semibold">{t('masterData.blocked')}</div>
                  ) : (
                    <div className="mt-1 text-sm font-semibold text-[var(--text-primary)]">
                      +{count.create}{' '}
                      <span className="font-normal text-[var(--text-muted)]">
                        · {count.existing} {t('masterData.existing')}
                      </span>
                    </div>
                  )}
                </div>
              ))}
            </div>
            {blockedSections.length > 0 && (
              <div className="rounded-lg border border-[var(--status-danger-text)] bg-[var(--status-danger-bg)] px-3 py-2 text-sm text-[var(--status-danger-text)]">
                {blockedSections.map(([kind, count]) => (
                  <p key={kind}>
                    {t('masterData.blockedHint', {
                      count: count.total,
                      label: itemLabels[kind as keyof OrgMasterDataPreview['counts']],
                    })}
                  </p>
                ))}
              </div>
            )}
            {preview.errors.length > 0 && (
              <div className="rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-700">
                <div className="font-semibold">{t('masterData.errorsTitle')}</div>
                <ul className="mt-1 list-disc space-y-1 pl-5">
                  {preview.errors.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            )}
            {preview.warnings.length > 0 && (
              <div className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-800">
                <ul className="list-disc space-y-1 pl-5">
                  {preview.warnings.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            )}
            <div className="flex flex-wrap items-center justify-end gap-2 border-t border-[var(--border-subtle)] pt-3">
              <button
                type="button"
                className={taxonomyNeutralButtonClass}
                onClick={() => setPreview(null)}
              >
                {t('actions.cancel')}
              </button>
              <Button
                type="button"
                disabled={!preview.valid || createdTotal === 0 || importing}
                onClick={async () => {
                  if (!org) return;
                  try {
                    setImporting(true);
                    const result = await importOrgMasterData(org.id, content);
                    const total = Object.values(result.created).reduce(
                      (sum, count) => sum + count,
                      0,
                    );
                    showToast(t('masterData.success', { count: total }), { type: 'success' });
                    onImported();
                    onClose();
                  } catch (err) {
                    setError(readError(err));
                  } finally {
                    setImporting(false);
                  }
                }}
              >
                <FileUp className="h-4 w-4" />{' '}
                {importing
                  ? t('masterData.importing')
                  : t('masterData.confirmImport', { count: createdTotal })}
              </Button>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}

type Snapshot = OrgTaxonomySettingsSnapshot;
const areaIcons = { categories: FolderOpen, tags: Tag, visitorFeatures: ContactRound, cohorts: UsersRound };

function OrgTaxonomySettingsModal({ org, orgs, onClose, onSaved }: {
  org: OrgDto;
  orgs: OrgDto[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const { t } = useTranslation('common');
  const { user } = useAuth();
  const [snapshot, setSnapshot] = useState<Snapshot>();
  const [failed, setFailed] = useState(false);
  const [revision, setRevision] = useState(0);
  const [masterDataOpen, setMasterDataOpen] = useState(false);
  useEffect(() => {
    let current = true;
    setFailed(false);
    setSnapshot(undefined);
    void getOrgTaxonomySettings(org.id).then(
      data => { if (current) setSnapshot(data); },
      () => { if (current) setFailed(true); },
    );
    return () => { current = false; };
  }, [org.id, revision]);

  return <>
    <Modal open onClose={onClose} title={t('orgDirectory.rulesFor', { name: org.name })} maxWidth="5xl" variant="form"
      headerActions={(user?.role === 'superadmin' || user?.role === 'org_admin') && (
        <Tooltip text={t('masterData.button')}>
          <IconButton variant="ghost" aria-label={t('masterData.button')} onClick={() => setMasterDataOpen(true)}>
            <ArrowRightLeft className="rotate-90" />
          </IconButton>
        </Tooltip>
      )}>
      {failed ? <p role="alert" className="p-6">{t('orgDirectory.failed')}</p> : !snapshot ?
        <p role="status" className="rule-loading p-6">{autoT('ui_2c9d36fbce1b')}</p> :
        <RuleEditor snapshot={snapshot} orgs={orgs} onClose={onClose} onSaved={onSaved}
          canInspectChildren={user?.role === 'superadmin'} />}
    </Modal>
    <MasterDataTransferModal org={org} open={masterDataOpen} onClose={() => setMasterDataOpen(false)}
      onImported={() => { setRevision(r => r + 1); onSaved(); }} />
  </>;
}

export function RuleEditor({ snapshot, orgs, onClose, onSaved, canInspectChildren }: {
  snapshot: Snapshot;
  orgs: OrgDto[];
  onClose: () => void;
  onSaved: () => void;
  canInspectChildren: boolean;
}) {
  const { t, i18n } = useTranslation('common', { keyPrefix: 'orgDirectory' });
  const { showToast } = useToast();
  const [saving, setSaving] = useState(false);
  const [outgoing, setOutgoing] = useState(!snapshot.parentId && snapshot.directChildCount > 0);
  const [area, setArea] = useState<Area>('categories');
  const initial = useMemo(() => resolved(snapshot), [snapshot]);
  const initialDefaults = useMemo(() => defaultsForChildren(snapshot, initial), [snapshot, initial]);
  const [settings, setSettings] = useState(initial);
  const [defaults, setDefaults] = useState(initialDefaults);
  const [clearSelf, setClearSelf] = useState(false);
  const [clearDefaults, setClearDefaults] = useState(false);
  const selfRules = clearSelf ? resolved(snapshot, true) : settings;
  const selfDirty = clearSelf || !sameRules(settings, initial);
  const defaultsDirty = clearDefaults || !sameRules(defaults, initialDefaults) ||
    defaults.allowChildAdminOverrides !== initialDefaults.allowChildAdminOverrides;
  const childRules = clearDefaults || (!snapshot.hasChildDefaults && !defaultsDirty)
    ? defaultsForChildren(snapshot, selfRules, true) : defaults;
  const rules = outgoing ? childRules : selfRules;
  const rule = rules[area];
  const clearing = outgoing ? clearDefaults : clearSelf;
  const readOnly = outgoing ? !snapshot.permissions.canEditChildDefaults : !snapshot.permissions.canEditSelf;
  const disabled = readOnly || saving || clearing;
  const root = !outgoing && !snapshot.parentId;
  const children = orgs.filter(org => canInspectChildren && org.parentId === snapshot.orgId);
  const [childId, setChildId] = useState(children[0]?.id);
  const [childData, setChildData] = useState<Snapshot>();
  const [childFailed, setChildFailed] = useState(false);
  const child = canInspectChildren && childData?.orgId === childId ? childData : undefined;
  useEffect(() => {
    if (!outgoing || !canInspectChildren || !childId) return;
    let active = true;
    setChildFailed(false);
    void getOrgTaxonomySettings(childId).then(
      data => { if (active) setChildData(data); },
      () => { if (active) setChildFailed(true); },
    );
    return () => { active = false; };
  }, [outgoing, canInspectChildren, childId]);

  function options(key: Area): Item[] {
    if (!outgoing) return snapshot.parentOptions[key];
    return [...local(snapshot, key), ...inherited(selfRules[key], snapshot.parentOptions[key])];
  }
  function change(patch: Partial<Rule>, key = area) {
    if (outgoing) setDefaults({ ...childRules, [key]: { ...childRules[key], ...patch } });
    else setSettings({ ...settings, [key]: { ...settings[key], ...patch } });
  }
  // Keep the manual selection when switching between all, some and none.
  const [selections, setSelections] = useState<Record<string, { active: boolean; ids: string[] }>>({});
  const slot = `${outgoing ? 'children' : 'self'}-${area}`;
  const choices = options(area);
  const mode = rule.inheritAll ? 'all' : rule.inheritedIds.length || (!clearing && selections[slot]?.active) ? 'some' : 'none';
  const empty = Object.keys(selections).some(key => {
    const reset = key.startsWith('self-') ? clearSelf : clearDefaults;
    return !reset && selections[key].active && !selections[key].ids.length;
  });
  function choose(next: 'all' | 'some' | 'none') {
    const ids = selections[slot]?.ids ?? (rule.inheritedIds.length ? rule.inheritedIds : choices.map(item => item.id));
    setSelections({ ...selections, [slot]: { active: next === 'some', ids } });
    change({ inheritAll: next === 'all', inheritedIds: next === 'some' ? ids : [] });
  }

  const target = outgoing ? child : snapshot;
  const source = outgoing ? snapshot.orgName : snapshot.parentName ?? t('external');
  const exception = outgoing && child?.settingsSource[area].mode === 'explicit';
  const effective = exception && child ? child.settings[area] : rule;
  const own = target ? local(target, area) : [];
  const visible = inherited(effective, choices);
  const before = target?.childDefaultOptions[area].filter(item => item.isInherited) ?? [];
  const gain = visible.filter(x => !before.some(y => x.id === y.id));
  const loss = before.filter(x => !visible.some(y => x.id === y.id));
  const kind = t(area);
  const name = target?.orgName;
  const format = (items: Item[]) => new Intl.ListFormat(i18n.language).format(items.map(itemLabel));
  const changed = selfDirty || defaultsDirty;
  const selfSource = clearSelf ? snapshot.fallbackSource[area] : snapshot.settingsSource[area];
  const canSave = changed && !saving && !empty &&
    (!selfDirty || snapshot.permissions.canEditSelf) && (!defaultsDirty || snapshot.permissions.canEditChildDefaults);
  async function save() {
    if (!canSave) return;
    setSaving(true);
    try {
      await updateOrgTaxonomySettings(snapshot.orgId, {
        ...(selfDirty && { settings: clearSelf ? null : settings }),
        ...(defaultsDirty && { childDefaults: clearDefaults ? null : defaults }),
      });
      showToast(autoT('ui_1a66f2dda092'), { type: 'success' });
      onSaved();
      onClose();
    } catch (error) {
      const message = (error as { response?: { data?: { message?: string } } }).response?.data?.message;
      showToast(message || autoT('ui_892c38bb9803'), { type: 'error' });
    } finally { setSaving(false); }
  }

  function origin(from: string, items: Item[], editable: boolean, localRow = false) {
    return <div className="rule-origin">
      <span>{localRow ? <House /> : <CornerDownRight />}{t('from', { name: from })}</span>
      <strong>{items.length ? format(items) : t('none')}</strong>
      {items.length > 0 && <span className={editable ? 'text-viridian' : ''}>
        {editable ? <Pencil /> : <LockKeyhole />}{t(editable ? 'editable' : 'use')}
      </span>}
    </div>;
  }
  const reset = (outgoing ? snapshot.hasChildDefaults || defaultsDirty : snapshot.hasExplicitSettings || selfDirty) &&
    <Button size="sm" variant="ghost" disabled={saving || readOnly} onClick={() => {
      if (outgoing) setClearDefaults(!clearDefaults);
      else setClearSelf(!clearSelf);
    }}>{t(clearing ? 'undo' : outgoing ? 'clear' : 'useDefault')}</Button>;

  return <div className="rule-modal">
    <div className="rule-scroll">
      <div className="rule-tabs">
        <Button variant="ghost" aria-pressed={!outgoing} onClick={() => setOutgoing(false)}>
          <Building2 />{t('self', { name: snapshot.orgName })}
        </Button>
        <Button variant="ghost" aria-pressed={outgoing} onClick={() => setOutgoing(true)}>
          <Network />{t('outgoing')}<span>{snapshot.directChildCount}</span>
        </Button>
      </div>
      {root ? <div className="rule-root">
        <h3>{t('rootQuestion', { name: snapshot.orgName })}</h3>
        <p>{t('rootHint')}</p>
        <div className="rule-table">
          <div className="rule-tr"><span>{t('area')}</span><span>{t('ownEntries')}</span><span>{t('manage')}</span></div>
          {areas.map(key => {
            const Icon = areaIcons[key];
            return <div key={key} className="rule-tr">
              <strong><Icon />{t(key)}</strong>
              <span>{t(rules[key].allowOwn ? 'edit' : 'use')}</span>
              <Toggle checked={rules[key].allowOwn} disabled={disabled}
                ariaLabel={t('ownTitle', { kind: t(key) })} onChange={allowOwn => change({ allowOwn }, key)} />
            </div>;
          })}
        </div>
      </div> : <div className="rule-editor">
        <div className="rule-rail" role="group" aria-label={t('area')}>
          {areas.map(key => {
            const Icon = areaIcons[key], entry = rules[key], items = options(key);
            const amount = entry.inheritAll ? t('all') : entry.inheritedIds.length ?
              t('part', { n: inherited(entry, items).length, total: items.length }) : t('none');
            return <Button key={key} variant="ghost" aria-pressed={area === key} onClick={() => setArea(key)}>
              <Icon /><span>{t(key)}<small>{t(outgoing ? 'pass' : 'take', { amount })}</small></span>
            </Button>;
          })}
        </div>
        <div key={slot} className="rule-detail">
          <h3>{name && !exception ? t('question', { kind, target: name, source }) : t('generic', { kind })}</h3>
          <div className="rule-choices" role="radiogroup" aria-label={kind}>
            {(['all', 'some', 'none'] as const).map(value => <label key={value}>
              <input type="radio" name="inherit-mode" disabled={disabled || (value === 'some' && !choices.length)}
                checked={mode === value} onChange={() => choose(value)} />{t(value)}
            </label>)}
          </div>
          {mode === 'some' ? <div className="rule-picks" role="group" aria-label={kind}>
            {choices.length === 0 && <p>{t('noOptions')}</p>}
            {choices.map(item => {
              const active = rule.inheritedIds.includes(item.id);
              return <Button key={item.id} variant="ghost" size="sm" disabled={disabled}
                className="!rounded-full !px-2 !py-1 !font-normal"
                style={getSelectableTaxonomyChipStyle(active, item.color)}
                aria-pressed={active}
                onClick={() => {
                  const ids = active ? rule.inheritedIds.filter(id => id !== item.id) : [...rule.inheritedIds, item.id];
                  setSelections({ ...selections, [slot]: { active: true, ids } });
                  change({ inheritedIds: ids });
                }}>
                {itemLabel(item)}
              </Button>;
            })}
          </div> : <p>{t(mode === 'all' ? 'alsoNew' : 'nothing', { kind })}</p>}
          <div className="rule-option">
            <div><strong>{t('ownTitle', { kind })}</strong>
              <p>{name && !exception ? t(rule.allowOwn ? 'can' : 'cannot', { name, kind }) : t(rule.allowOwn ? 'canGeneric' : 'cannotGeneric')}</p>
            </div>
            <Toggle checked={rule.allowOwn} disabled={disabled} ariaLabel={t('ownTitle', { kind })}
              onChange={allowOwn => change({ allowOwn })} />
          </div>
          <div className="rule-impact" aria-live="polite">
            {outgoing && children.length > 1 && <label className="rule-target">{t('preview')}
              <Select value={childId} onChange={e => setChildId(e.target.value)}>
                {children.map(o => <option key={o.id} value={o.id}>{o.name}</option>)}
              </Select>
            </label>}
            <h4>{target ? t(exception ? 'unchanged' : 'visible', { name }) : t('defaults')}</h4>
            {origin(source, visible, false)}
            {target && origin(target.orgName, own, effective.allowOwn, true)}
            {exception && <p>{t('exception', { name })}</p>}
            {!target && <p>{!snapshot.directChildCount ? t('future') :
              childId && !childFailed ? autoT('ui_2c9d36fbce1b') : t('unavailable')}</p>}
            {target && <div className="rule-changes">
              {gain.length > 0 && <p>{t('gain', { name, items: format(gain) })}</p>}
              {loss.length > 0 && <p>{t('loss', { name, items: format(loss) })}</p>}
              {own.length > 0 && target.settings[area].allowOwn !== effective.allowOwn &&
                <p>{t(effective.allowOwn ? 'unlocked' : 'locked')}</p>}
            </div>}
          </div>
        </div>
      </div>}
      {outgoing ? <div className="rule-bar">
        <div className="rule-permission">
          <Toggle disabled={disabled} checked={childRules.allowChildAdminOverrides} ariaLabel={t('admins')}
            onChange={allowChildAdminOverrides => setDefaults({ ...childRules, allowChildAdminOverrides })} />
          {t('admins')}
          <Tooltip text={t('help')} trigger={window.matchMedia?.('(pointer: coarse)').matches ? 'click' : 'hover'}>
            <IconButton variant="ghost" size="icon-compact" aria-label={t('info')}><Info /></IconButton>
          </Tooltip>
        </div>{reset}
      </div> : (!root || reset) && <div className="rule-bar">
        <span>{!root && (!clearSelf && (selfSource.mode === 'explicit' || selfDirty) ? t('own') :
          selfSource.sourceOrgName ? t('from', { name: selfSource.sourceOrgName }) : t('standard'))}</span>
        {reset}
      </div>}
      {readOnly && <p className="rule-note">{t('readOnly')}</p>}
      {clearing ? <p className="rule-note">{t('cleared')}</p> :
        outgoing && snapshot.descendantCount > 1 ? <p className="rule-note">{t('allChildren')}</p> :
        !outgoing && !root && !snapshot.hasExplicitSettings && !readOnly && <p className="rule-note">{t('notice')}</p>}
    </div>
    <EditorActions leading={(changed || empty) && <p role="status">{t(empty ? 'emptySelection' : 'changed')}</p>}
      secondary={<Button variant="secondary" onClick={onClose} disabled={saving}><XIcon />{autoT('ui_07af7cb30fca')}</Button>}
      primary={<Button disabled={!canSave} onClick={() => void save()}><SaveIcon />{autoT(saving ? 'ui_b28e5e6d9ac7' : 'ui_70b73bbc118d')}</Button>} />
  </div>;
}

function MoveImpactList({ title, items }: { title: string; items: OrgMoveImpactItem[] }) {
  if (items.length === 0) return null;
  return (
    <div>
      <h5 className="text-sm font-medium text-gray-800 mb-1">{title}</h5>
      <ul className="space-y-1 text-sm text-gray-700">
        {items.slice(0, 6).map((item) => (
          <li key={item.id}>
            {item.name}
            {item.sourceOrgName ? ` (${item.sourceOrgName})` : ''}
          </li>
        ))}
        {items.length > 6 && (
          <li className="text-gray-500">
            {autoT('ui_12023cf943b2')} {items.length - 6} {autoT('ui_4e3936d10c2b')}
          </li>
        )}
      </ul>
    </div>
  );
}

export default function AdminOrgSetup() {
  const { t } = useTranslation('common');
  const { user } = useAuth();
  const { showToast } = useToast();
  const qc = useQueryClient();
  const [orgs, setOrgs] = useState<OrgDto[]>([]);
  const [filter, setFilter] = useState<'all' | 'roots' | 'children'>('all');
  const [query, setQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const clearSearch = () => {
    setQuery('');
    setSearchOpen(false);
  };
  const [loading, setLoading] = useState(true);
  const isSuperadmin = user?.role === 'superadmin';
  const [settingsOrg, setSettingsOrg] = useState<OrgDto | null>(null);
  const [brandingOrg, setBrandingOrg] = useState<OrgDto | null>(null);
  const [savingDefaultLocale, setSavingDefaultLocale] = useState(false);

  // Create org modal state
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [orgName, setOrgName] = useState('');
  const [parentId, setParentId] = useState<string | 'root' | ''>('root');
  const [withAdmin, setWithAdmin] = useState(false);
  const [adminMessage, setAdminMessage] = useState('');
  const [adminEmail, setAdminEmail] = useState('');
  const [adminName, setAdminName] = useState('');
  const [adminTemporaryPassword, setAdminTemporaryPassword] = useState('');
  const [creating, setCreating] = useState(false);
  const [publicConfig, setPublicConfig] = useState<PublicConfig>(DEFAULT_PUBLIC_CONFIG);
  const adminEmailValidationMessage = getEmailValidationMessage(adminEmail);

  useEffect(() => {
    let cancelled = false;
    void fetchPublicConfig()
      .then((config) => {
        if (!cancelled) setPublicConfig(config);
      })
      .catch(() => {
        /* Keep the secure email-invitation default when config loading fails. */
      });
    return () => {
      cancelled = true;
    };
  }, []);

  async function reloadOrgs() {
    setLoading(true);
    try {
      let nextOrgs: OrgDto[];
      if (user?.role === 'superadmin') {
        nextOrgs = await listOrgs();
      } else if (user?.orgId) {
        const res = await api.get<OrgDto[]>('/orgs/subtree');
        nextOrgs = res.data;
      } else {
        nextOrgs = [];
      }
      setOrgs(nextOrgs);
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    reloadOrgs();
  }, [user?.id, user?.role, user?.orgId]);

  async function handleModule(orgId: string, module: OrganizationModule, enabled: boolean) {
    try {
      const updated = await updateOrganizationModule(orgId, module, enabled);
      setOrgs((current) => current.map((org) => (org.id === updated.id ? updated : org)));
      await qc.invalidateQueries({ queryKey: ['organization-modules', orgId] });
      await qc.invalidateQueries({ queryKey: ['processes', 'access', orgId] });
      showToast(enabled ? 'Modul für die Organisation freigeschaltet.' : 'Modul deaktiviert. Alle Daten bleiben erhalten.');
    } catch {
      showToast('Die Modulfreigabe konnte nicht geändert werden.', { type: 'error' });
    }
  }

  async function invalidateTaxonomyQueriesForOrgTree(rootOrgId: string) {
    const rootOrg = orgs.find((candidate) => candidate.id === rootOrgId);
    const affectedScopeKeys = new Set<string>([rootOrgId]);

    if (rootOrg?.path) {
      for (const candidate of orgs) {
        if (candidate.id === rootOrgId) continue;
        if ((candidate.path || '').startsWith(`${rootOrg.path}/`)) {
          affectedScopeKeys.add(candidate.id);
        }
      }
    } else {
      const childrenByParent = new Map<string, string[]>();
      for (const candidate of orgs) {
        if (!candidate.parentId) continue;
        const siblings = childrenByParent.get(candidate.parentId) || [];
        siblings.push(candidate.id);
        childrenByParent.set(candidate.parentId, siblings);
      }
      const queue = [rootOrgId];
      while (queue.length > 0) {
        const current = queue.shift();
        if (!current) continue;
        for (const childId of childrenByParent.get(current) || []) {
          if (affectedScopeKeys.has(childId)) continue;
          affectedScopeKeys.add(childId);
          queue.push(childId);
        }
      }
    }

    await Promise.all(
      Array.from(affectedScopeKeys).flatMap((scopeKey) => [
        qc.invalidateQueries({ queryKey: ['categories', scopeKey] }),
        qc.invalidateQueries({ queryKey: ['tags', scopeKey] }),
        qc.invalidateQueries({ queryKey: ['cohorts', scopeKey] }),
        qc.invalidateQueries({ queryKey: ['visitor-features', scopeKey] }),
        qc.invalidateQueries({ queryKey: ['stats:visitor-features', scopeKey] }),
        qc.invalidateQueries({ queryKey: ['taxonomy-access', scopeKey] }),
      ]),
    );
  }

  // Build a simple org tree and helpers for indentation
  type OrgNode = { org: OrgDto; children: OrgNode[] };
  const tree = useMemo<OrgNode[]>(() => {
    const byId = new Map(orgs.map((o) => [o.id, { org: o, children: [] as OrgNode[] }]));
    const roots: OrgNode[] = [];
    for (const n of byId.values()) {
      const p = n.org.parentId ? byId.get(n.org.parentId) : undefined;
      if (p) p.children.push(n);
      else roots.push(n);
    }
    // Sort children by name for consistent display
    const sortRec = (nodes: OrgNode[]) => {
      nodes.sort((a, b) => a.org.name.localeCompare(b.org.name, 'de'));
      nodes.forEach((n) => sortRec(n.children));
    };
    sortRec(roots);
    return roots;
  }, [orgs]);
  const fixedParentName = useMemo(() => {
    if (!user?.orgId) return user?.orgName || autoT('ui_89e32a6a5474');
    return orgs.find((o) => o.id === user.orgId)?.name || user.orgName || autoT('ui_89e32a6a5474');
  }, [orgs, user?.orgId, user?.orgName]);
  const byId = useMemo(() => new Map(orgs.map(org => [org.id, org])), [orgs]);
  const roots = orgs.filter(org => !org.parentId).length;
  const search = query.trim().toLocaleLowerCase();
  const filtered = filter !== 'all' || !!search;
  const visible = filtered ? orgs
    .filter(org => (filter === 'all' || (filter === 'roots') === !org.parentId) &&
      org.name.toLocaleLowerCase().includes(search))
    .sort((a, b) => a.name.localeCompare(b.name))
    .map(org => ({ org, children: [] })) : tree;

  const handleDefaultLocaleChange = async (selectedOrg: OrgDto, locale: AppLocale) => {
    if (!selectedOrg || savingDefaultLocale || selectedOrg.defaultLocale === locale) return;
    setSavingDefaultLocale(true);
    try {
      const updated = await updateOrgDefaultLocale(selectedOrg.id, locale);
      setOrgs((current) =>
        current.map((org) =>
          org.id === updated.id ? { ...org, defaultLocale: updated.defaultLocale } : org,
        ),
      );
      showToast(t('language.organizationSaved'), { type: 'success' });
    } catch {
      showToast(t('language.organizationError'), { type: 'error' });
    } finally {
      setSavingDefaultLocale(false);
    }
  };

  const resetCreateForm = () => {
    setOrgName('');
    setParentId(isSuperadmin ? 'root' : (user?.orgId ?? 'root'));
    setWithAdmin(false);
    setAdminEmail('');
    setAdminMessage('');
    setAdminName('');
    setAdminTemporaryPassword('');
  };

  const handleCreate = async () => {
    if (!orgName.trim()) return;
    if (withAdmin && !adminEmail.trim()) return;
    if (withAdmin && adminEmailValidationMessage) return;
    const localProvisioning = publicConfig.userProvisioningMode === 'local';
    if (
      withAdmin &&
      localProvisioning &&
      (!adminTemporaryPassword || getPasswordValidationMessage(adminTemporaryPassword))
    )
      return;

    setCreating(true);
    try {
      const effectiveParentId = isSuperadmin
        ? parentId === 'root'
          ? null
          : parentId || null
        : (user?.orgId ?? null);
      const org = await createOrgApi(orgName.trim(), effectiveParentId);
      void qc.invalidateQueries({ queryKey: ['sidebar-organizations'] });

      let adminInvitationMessage = '';
      if (withAdmin && adminEmail.trim()) {
        if (localProvisioning) {
          await createLocalUserApi({
            email: adminEmail.trim(),
            name: adminName.trim() || adminEmail.split('@')[0],
            role: 'org_admin',
            orgId: org.id,
            temporaryPassword: adminTemporaryPassword,
          });
        } else {
          const invitation = await inviteUserApi({
            email: adminEmail.trim(),
            message: adminMessage,
            name: adminName.trim() || adminEmail.split('@')[0],
            role: 'org_admin',
            orgId: org.id,
          });
          adminInvitationMessage = invitationFeedback(invitation);
        }
      }

      resetCreateForm();
      setCreateModalOpen(false);
      await reloadOrgs();
      showToast(
        withAdmin
          ? localProvisioning
            ? autoT('ui_382a758a5739', { value0: org.name })
            : `${autoT('ui_cd9e04bd6469', { value0: org.name })} ${adminInvitationMessage}`
          : autoT('ui_cd9e04bd6469', { value0: org.name }),
        { type: 'success' },
      );
    } catch (e: unknown) {
      const msg =
        (e as { response?: { data?: { message?: unknown } } })?.response?.data?.message ||
        autoT('ui_23277c7f6107');
      showToast(String(msg), { type: 'error' });
    } finally {
      setCreating(false);
    }
  };

  const openCreate = () => {
    resetCreateForm();
    setCreateModalOpen(true);
  };

  return (
    <div className="user-directory mx-auto px-3 sm:px-4">
      {new URLSearchParams(window.location.search).get('welcome') === '1' && (
        <section className="mb-6 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-2)] p-5" aria-label="Erste Schritte">
          <h1 className="text-xl font-semibold">Willkommen bei StatO</h1>
          <ol className="mt-3 list-decimal space-y-2 pl-5">
            <li>{orgs.length ? 'Organisation angelegt. Weitere Einrichtungen kannst du darunter ergänzen.' : 'Lege über „Organisation erstellen“ deinen Träger oder deine Einrichtung an.'}</li>
            <li>Öffne die Organisation und füge dein erstes Teammitglied hinzu. Ohne Mailversand vergibst du ein temporäres Passwort.</li>
            <li>Prüfe die Rechtstexte im Benutzermenü und lasse die betreuende IT den Backup-Status kontrollieren.</li>
          </ol>
          <p className="mt-3 text-sm">Verbindung: {window.location.protocol === 'https:' ? 'HTTPS aktiv' : 'HTTP – für den produktiven Zugriff HTTPS einrichten lassen'}.</p>
          <a className="mt-3 inline-block underline" href="/dashboard">Zum Dashboard</a>
        </section>
      )}
      <PageHeader mobileInlineActions className="mb-4"
        title={<span className="flex items-center gap-2">
          <Network aria-hidden="true" className="hidden md:block" />{autoT('ui_4048d8ed39f2')}
        </span>}
        actions={
          <DemoHoverHint title={autoT('ui_4048d8ed39f2')} description={autoT('ui_cc1f1be5005f')} placement="bottom" align="end">
            <div className="flex justify-end gap-2">
              <HeaderSearchAction
                clearLabel={t('activities:search.clear')}
                closeLabel={t('activities:search.close')}
                openLabel={t('activities:search.open')}
                placeholder={t('orgDirectory.search')}
                open={searchOpen}
                value={query}
                onClear={clearSearch}
                onOpenChange={setSearchOpen}
                onValueChange={setQuery}
              />
              <IconButton className="rounded-full md:hidden" aria-label={autoT('ui_e769bc597b64')} onClick={openCreate}>
                <Plus />
              </IconButton>
              <CreateButton className="hidden md:inline-flex" onClick={openCreate}>
                {autoT('ui_e769bc597b64')}
              </CreateButton>
            </div>
          </DemoHoverHint>
        }
        secondaryActions={
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="overview-filters" role="group" aria-label={t('orgDirectory.filter')}>
              {(['all', 'roots', 'children'] as const).map(key => (
                <Button key={key} size="sm" variant={filter === key ? 'primary' : 'secondary'}
                  aria-pressed={filter === key} onClick={() => setFilter(key)}>
                  {t(`orgDirectory.${key}`)} ({key === 'all' ? orgs.length : key === 'roots' ? roots : orgs.length - roots})
                </Button>
              ))}
            </div>
            {search && <FilterChip onRemove={clearSearch}>
              <span className="max-w-[min(22rem,55vw)] truncate" title={query.trim()}>
                {t('activities:search.label', { value: query.trim() })}
              </span>
            </FilterChip>}
          </div>
        }
      />

      <DemoHoverHint title={autoT('ui_d215130fe3a4')} description={autoT('ui_d390d709c7cd')}>
        <section className="modern-card user-panel org-directory" aria-label={autoT('ui_4048d8ed39f2')}>
          {loading ? <p role="status" className="p-8 text-center">{autoT('ui_240c23fcdd31')}</p> :
            !visible.length ? <p className="p-8 text-center">{orgs.length ? t('orgDirectory.noResults') : autoT('ui_e7c1e646423c')}</p> :
            <>
              <div className="org-line org-labels" aria-hidden="true">
                <span>{t('workflow.organization')}</span><span>{autoT('ui_bd26f3d230af')}</span><span>{t('orgDirectory.source')}</span>
              </div>
              <ul>
                {visible.map(n => <OrgTree key={n.org.id} node={n} depth={0} filtered={filtered}
                  allOrgs={orgs} byId={byId} onMoved={reloadOrgs} onOpenSettings={setSettingsOrg}
                  onOpenBranding={setBrandingOrg} onSetModule={handleModule} onLocale={handleDefaultLocaleChange}
                  savingLocale={savingDefaultLocale} />)}
              </ul>
            </>}
        </section>
      </DemoHoverHint>

      {/* Neues einheitliches Create Modal */}
      <Modal
        open={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
        title={autoT('ui_2e3d756e557a')}
        maxWidth="md"
      >
        <div className="space-y-4">
          {/* Organisation Name */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              {autoT('ui_1e4cd494c5fd')}
            </label>
            <input
              value={orgName}
              onChange={(e) => setOrgName(e.target.value)}
              className="border rounded-lg px-3 py-2 w-full focus:ring-2 focus:ring-viridian focus:border-viridian"
              placeholder={autoT('ui_c07736c0505f')}
              autoFocus
            />
          </div>

          {/* Übergeordnete Organisation */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              {autoT('ui_ff5ba4d2f6c1')}
            </label>
            {isSuperadmin ? (
              <>
                <select
                  value={parentId}
                  onChange={(e) => setParentId((e.target.value || 'root') as 'root' | string)}
                  className="border rounded-lg px-3 py-2 w-full focus:ring-2 focus:ring-viridian focus:border-viridian"
                >
                  <option value="root">{autoT('ui_95da21abcbab')}</option>
                  {orgs.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.name}
                    </option>
                  ))}
                </select>
                <p className="text-xs text-gray-500 mt-1">{autoT('ui_79f38132024b')}</p>
              </>
            ) : (
              <>
                <input
                  value={fixedParentName}
                  disabled
                  className="border rounded-lg px-3 py-2 w-full bg-gray-50 text-gray-600 cursor-not-allowed"
                />
                <p className="text-xs text-gray-500 mt-1">{autoT('ui_264e18d56e8f')}</p>
              </>
            )}
          </div>

          {/* Admin gleich mit anlegen? */}
          <div className="border-t pt-4">
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={withAdmin}
                onChange={(e) => setWithAdmin(e.target.checked)}
                className="h-4 w-4 rounded border-gray-300 text-viridian focus:ring-viridian"
              />
              <div>
                <span className="font-medium text-gray-700">
                  {publicConfig.userProvisioningMode === 'local'
                    ? autoT('ui_de759568dc3f')
                    : autoT('ui_458c8eb542fa')}
                </span>
                <p className="text-xs text-gray-500">
                  {publicConfig.userProvisioningMode === 'local'
                    ? autoT('ui_689b09c840d6')
                    : autoT('ui_70300220d9a4')}
                </p>
              </div>
            </label>
          </div>

          {/* Admin-Felder (nur wenn Checkbox aktiv) */}
          {withAdmin && (
            <div className="bg-gray-50 rounded-lg p-4 space-y-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {autoT('ui_3103d22b6bd6')}
                </label>
                <input
                  type="email"
                  value={adminEmail}
                  onChange={(e) => setAdminEmail(e.target.value)}
                  className={`border rounded-lg px-3 py-2 w-full focus:ring-2 focus:ring-viridian focus:border-viridian ${adminEmailValidationMessage ? 'border-red-500' : ''}`}
                  placeholder={autoT('ui_11834f2e879a')}
                  aria-invalid={Boolean(adminEmailValidationMessage)}
                />
                {adminEmailValidationMessage && (
                  <p className="text-xs text-red-600 mt-1">{adminEmailValidationMessage}</p>
                )}
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {autoT('ui_0ec96e88bad2')}
                </label>
                <input
                  value={adminName}
                  onChange={(e) => setAdminName(e.target.value)}
                  className="border rounded-lg px-3 py-2 w-full focus:ring-2 focus:ring-viridian focus:border-viridian"
                  placeholder={autoT('ui_57d950a48336')}
                />
                <p className="text-xs text-gray-500 mt-1">{autoT('ui_14c8987e027b')}</p>
              </div>
              {publicConfig.userProvisioningMode !== 'local' && (
                <InvitationMessageField value={adminMessage} onChange={setAdminMessage} />
              )}
              {publicConfig.userProvisioningMode === 'local' && (
                <div className="rounded-lg border border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] p-3">
                  <label className="mb-1 block text-sm font-medium text-[var(--text-primary)]">
                    {autoT('ui_c07dc032f12a')}
                  </label>
                  <input
                    type="password"
                    value={adminTemporaryPassword}
                    onChange={(event) => setAdminTemporaryPassword(event.target.value)}
                    className="border rounded-lg px-3 py-2 w-full focus:ring-2 focus:ring-viridian focus:border-viridian"
                    autoComplete="new-password"
                  />
                  <PasswordRequirementsHint password={adminTemporaryPassword} className="mt-2" />
                  <p className="mt-2 text-xs text-[var(--text-secondary)]">{autoT('ui_198d169e7342')}</p>
                </div>
              )}
            </div>
          )}

          {/* Buttons */}
          <div className="flex items-center justify-end gap-3 pt-2 border-t">
            <Button
              variant="secondary"
              onClick={() => setCreateModalOpen(false)}
            >
              {autoT('ui_07af7cb30fca')}
            </Button>
            <Button
              disabled={
                !orgName.trim() ||
                (withAdmin &&
                  (!adminEmail.trim() ||
                    Boolean(adminEmailValidationMessage) ||
                    (publicConfig.userProvisioningMode === 'local' &&
                      (!adminTemporaryPassword ||
                        Boolean(getPasswordValidationMessage(adminTemporaryPassword)))))) ||
                creating ||
                (!isSuperadmin && !user?.orgId)
              }
              onClick={handleCreate}
            >
              {creating && (
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
              )}
              {withAdmin ? autoT('ui_6d62972efc1b') : autoT('ui_bf524c1f1672')}
            </Button>
          </div>
        </div>
      </Modal>

      {settingsOrg && <OrgTaxonomySettingsModal
        key={settingsOrg.id} org={settingsOrg} orgs={orgs}
        onClose={() => setSettingsOrg(null)}
        onSaved={() => {
          void Promise.all([reloadOrgs(), invalidateTaxonomyQueriesForOrgTree(settingsOrg.id)]);
        }}
      />}
      <OrganizationBrandingModal
        org={brandingOrg}
        open={!!brandingOrg}
        onClose={() => setBrandingOrg(null)}
        onSaved={(updated) => {
          setOrgs((current) => current.map((org) => (org.id === updated.id ? updated : org)));
          window.dispatchEvent(
            new CustomEvent<OrgDto>('stato:organization-branding-changed', { detail: updated }),
          );
          setBrandingOrg(null);
        }}
      />
    </div>
  );
}

type OrgTreeNode = { org: OrgDto; children: OrgTreeNode[] };
type DirectoryProps = {
  allOrgs: OrgDto[];
  byId: Map<string, OrgDto>;
  onMoved: () => void;
  onOpenSettings: (org: OrgDto) => void;
  onOpenBranding: (org: OrgDto) => void;
  onSetModule: (orgId: string, module: OrganizationModule, enabled: boolean) => Promise<void>;
  onLocale: (org: OrgDto, locale: AppLocale) => void;
  savingLocale: boolean;
};

function OrgTree({ node, depth, filtered, ...props }: DirectoryProps & {
  node: OrgTreeNode;
  depth: number;
  filtered: boolean;
}) {
  const [expanded, setExpanded] = useState(true);
  return <>
    <OrgRow {...props} org={node.org} depth={depth} expanded={expanded}
      childCount={node.children.length} onToggleExpand={filtered ? undefined : () => setExpanded(!expanded)} />
    {!filtered && expanded && node.children.map(child =>
      <OrgTree key={child.org.id} {...props} node={child} depth={depth + 1} filtered={false} />)}
  </>;
}

function OrgActions({ org, close, branding, move, remove, onLocale, onSetModule, savingLocale }:
  Pick<DirectoryProps, 'onSetModule' | 'onLocale' | 'savingLocale'> & {
    org: OrgDto; close: () => void; branding?: () => void; move?: () => void; remove?: () => void;
  }) {
  const { t } = useTranslation('common');
  const { user } = useAuth();
  const [section, setSection] = useState<'actions' | 'lang' | 'modules'>('actions');
  const back = <MenuItem key="back" autoFocus onClick={() => setSection('actions')}><ChevronLeft />{t('orgDirectory.back')}</MenuItem>;
  if (section === 'modules') return <>{back}<div className="p-3">
    <OrganizationModuleControls org={org} onChange={onSetModule} />
  </div></>;
  const current = org.defaultLocale || 'de';
  if (section === 'lang') return <>{back}<p>{t('orgDirectory.newUsers')}</p>
    {APP_LOCALES.map(locale => <MenuItem key={locale} aria-pressed={current === locale}
      disabled={savingLocale} onClick={() => { close(); onLocale(org, locale); }}>
      {t(`language.options.${locale}`)}{current === locale && <Check className="ml-auto text-viridian" />}
    </MenuItem>)}
  </>;
  return <>
    {branding && <MenuItem key="branding" autoFocus onClick={() => { close(); branding(); }}><ImagePlus />{t('orgDirectory.logo')}</MenuItem>}
    {user?.role === 'superadmin' && <MenuItem onClick={() => setSection('modules')}><Layers />{t('orgDirectory.modules')}</MenuItem>}
    {branding && <MenuItem onClick={() => setSection('lang')}><Languages />{t('orgDirectory.language')}
      <span className="ml-auto text-xs">{t(`language.options.${current}`)}</span><ChevronRight />
    </MenuItem>}
    {move && <MenuItem onClick={() => { close(); move(); }}><ArrowRightLeft />{autoT('ui_af0e56812bc6')}</MenuItem>}
    {remove && <MenuItem className="user-remove" onClick={() => { close(); remove(); }}><Trash2 />{t('orgDirectory.remove')}</MenuItem>}
  </>;
}

function OrgRow({
  org, depth, allOrgs, byId, onMoved, onOpenSettings, onOpenBranding, onSetModule,
  childCount, expanded, onToggleExpand, onLocale, savingLocale,
}: DirectoryProps & {
  org: OrgDto; depth: number; childCount: number; expanded: boolean; onToggleExpand?: () => void;
}) {
  const { t } = useTranslation('common');
  const { user } = useAuth();
  const { showToast } = useToast();
  const superadmin = user?.role === 'superadmin';
  const canConfigure = superadmin || (user?.role === 'org_admin' && org.id === user.orgId);
  const parent = org.parentId ? byId.get(org.parentId) : undefined;
  const source = sourceOf(org, byId);
  const [memberCount, setMemberCount] = useState<number | null>(null);
  const [copyMsg, setCopyMsg] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [members, setMembers] = useState<Array<{
    id: string;
    email: string;
    name: string;
    role: string;
  }> | null>(null);
  const [inviteMessage, setInviteMessage] = useState('');
  const [inviteEmail, setInviteEmail] = useState('');
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [inviteBusy, setInviteBusy] = useState(false);
  const [movePicker, setMovePicker] = useState<{ open: boolean; targetParentId: string | null }>({
    open: false,
    targetParentId: org.parentId ?? null,
  });
  const [moveDialog, setMoveDialog] = useState<{
    open: boolean;
    loading: boolean;
    preview: OrgMovePreview | null;
    targetParentId: string | null;
  }>({
    open: false,
    loading: false,
    preview: null,
    targetParentId: null,
  });

  // Compute valid parents (exclude self and descendants)
  const validParents = useMemo(() => {
    const currentPath = org.path || '';
    const isDescendant = (candidate: OrgDto) => {
      if (!currentPath || !candidate.path) return candidate.id !== org.id;
      return candidate.id !== org.id && !candidate.path.startsWith(currentPath + '/');
    };
    const withDepth = allOrgs
      .filter((candidate) => candidate.id !== (org.parentId ?? ''))
      .filter(isDescendant)
      .map((o) => ({
        o,
        depth: o.path ? Math.max(0, o.path.split('/').length - 1) : getDepthByChain(o, byId),
      }));
    withDepth.sort((a, b) => a.depth - b.depth || a.o.name.localeCompare(b.o.name, 'de'));
    return withDepth;
  }, [allOrgs, byId, org.id, org.path, org.parentId]);

  const canMoveOrg = canAccessOrgMove(user?.role) && validParents.length > 0;
  const defaultMoveTargetId = validParents[0]?.o.id ?? null;

  function getDepthByChain(o: OrgDto, map: Map<string, OrgDto>): number {
    let d = 0;
    let cur: OrgDto | undefined = o;
    const safe = new Set<string>();
    while (cur?.parentId && !safe.has(cur.parentId)) {
      d++;
      safe.add(cur.parentId);
      cur = map.get(cur.parentId);
    }
    return d;
  }

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        // Use listUsersByOrg to fetch users for this specific org, ignoring scope
        const list = await listUsersByOrg(org.id, false);
        if (mounted) setMemberCount(list.length);
      } catch {
        /* ignore */
      }
    })();
    return () => {
      mounted = false;
    };
  }, [org.id]);

  const targetParentName = moveDialog.targetParentId
    ? allOrgs.find((candidate) => candidate.id === moveDialog.targetParentId)?.name ||
      'Zielorganisation'
    : 'Obere Ebene';

  const selectedMoveParentName = movePicker.targetParentId
    ? allOrgs.find((candidate) => candidate.id === movePicker.targetParentId)?.name ||
      'Zielorganisation'
    : 'Obere Ebene';

  const openMembers = async () => {
    setInviteEmail('');
    setInviteMessage('');
    setMembers(null);
    setOpen(true);
    try {
      const list = await listUsersByOrg(org.id, false);
      setMembers(list);
      setMemberCount(list.length);
    } catch {
      setMembers([]);
      showToast(autoT('ui_c41069f95501'), { type: 'error' });
    }
  };

  const openMovePicker = () => {
    if (!canMoveOrg) return;
    setMovePicker({ open: true, targetParentId: defaultMoveTargetId });
  };

  const openMovePreview = async (parentId: string | null) => {
    try {
      setMoveDialog({ open: true, loading: true, preview: null, targetParentId: parentId });
      const preview = await previewMoveOrgApi(org.id, parentId);
      setMoveDialog({ open: true, loading: false, preview, targetParentId: parentId });
    } catch (error: unknown) {
      setMoveDialog({ open: false, loading: false, preview: null, targetParentId: null });
      const message =
        (error as { response?: { data?: { message?: unknown } } })?.response?.data?.message ||
        'Verschiebe-Vorschau konnte nicht geladen werden.';
      showToast(String(message), { type: 'error' });
    }
  };

  return (
    <li>
      <div className="org-line">
        <div className="org-name" data-nested={!!depth} style={{ paddingInlineStart: `${Math.min(depth, 4) * 1.8}rem` }}>
          <span className="org-symbol" data-child={!!org.parentId}>{org.parentId ? <House /> : <Building2 />}</span>
          <div className="min-w-0">
            <Button className="org-link" variant="ghost" onClick={openMembers}>{org.name}</Button>
            {childCount > 0 && onToggleExpand ?
              <Button variant="ghost" className="org-link org-desc" onClick={onToggleExpand} aria-expanded={expanded}>
                {expanded ? <ChevronDown /> : <ChevronRight />}{t('orgDirectory.direct', { count: childCount })}
              </Button> :
              <span className="org-desc">{parent ? t('orgDirectory.childOf', { name: parent.name })
                : t(org.parentId ? 'orgDirectory.child' : 'orgDirectory.root')}</span>}
          </div>
        </div>
        <Button className="org-members" variant="ghost" aria-label={t('orgDirectory.usersFor', { name: org.name })} onClick={openMembers}>
          <Users />{memberCount ?? '–'}<span>{autoT('ui_bd26f3d230af')}</span>
        </Button>
        <span className="org-source">
          {source.type === 'from' ? <CornerDownRight /> : <Settings2 />}
          {source.type === 'unknown' ? '–' : source.type === 'from' ? t('orgDirectory.from', { name: source.name }) :
            t(`orgDirectory.${source.type}`)}
        </span>
        <div className="org-actions">
          {canConfigure && <Button variant="secondary" size="sm" onClick={() => onOpenSettings(org)}
            aria-label={t('orgDirectory.rulesFor', { name: org.name })}><Workflow />{t('orgDirectory.inheritance')}</Button>}
          {(canConfigure || canMoveOrg) && <ActionMenu name={org.name} label={t('userManagement.actions', { name: org.name })}>
            {close => <OrgActions org={org} close={close} onLocale={onLocale} savingLocale={savingLocale}
              branding={canConfigure ? () => onOpenBranding(org) : undefined}
              move={canMoveOrg ? openMovePicker : undefined} onSetModule={onSetModule}
              remove={superadmin ? () => setDeleteModalOpen(true) : undefined} />}
          </ActionMenu>}
        </div>
      </div>

      {/* Benutzer Modal */}
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={autoT('ui_82d8ea07df8e', { value0: org.name })}
        maxWidth="md"
      >
        {!members && <div className="text-gray-500">{autoT('ui_fdfb01fa6df9')}</div>}
        {members && members.length === 0 && (
          <div className="text-center py-6">
            <Users className="w-10 h-10 text-gray-300 mx-auto mb-2" />
            <p className="text-gray-500">{autoT('ui_2a0f2de1cbae')}</p>
          </div>
        )}
        {members && members.length > 0 && (
          <ul className="divide-y">
            {members.map((m) => (
              <li key={m.id} className="py-3 flex items-center justify-between">
                <div>
                  <div className="font-medium">
                    {m.name} <span className="text-gray-500 font-normal">({m.email})</span>
                  </div>
                  <div className="text-xs text-gray-600">
                    {m.role === 'org_admin' ? (
                      <span className="inline-flex items-center gap-1">
                        <Shield className="w-3 h-3" /> {autoT('ui_4e7afebcfbae')}
                      </span>
                    ) : m.role === 'superadmin' ? (
                      <span className="text-viridian font-medium">{autoT('ui_8fc2130c51bf')}</span>
                    ) : (
                      <span className="inline-flex items-center gap-1">
                        <UserIcon className="w-3 h-3" /> {autoT('ui_bd26f3d230af')}
                      </span>
                    )}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
        <div className="mt-4 pt-4 border-t border-gray-200">
          <InvitationMessageField value={inviteMessage} onChange={setInviteMessage} />
          <label className="text-sm font-medium text-gray-700 mt-3 mb-2 block">
            {autoT('ui_be454fe3dbfd')}
          </label>
          <div className="flex gap-2">
            <input
              type="email"
              inputMode="email"
              placeholder={autoT('ui_ce8fdbcbfea8')}
              className="border rounded-lg px-3 py-2 text-sm flex-1"
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
            />
            <Button
              title={autoT('ui_18ababb1960c')}
              disabled={inviteBusy || !/[^\s@]+@[^\s@]+\.[^\s@]+/.test(inviteEmail)}
              onClick={async () => {
                try {
                  setInviteBusy(true);
                  const invitation = await inviteUserApi({
                    email: inviteEmail.trim(),
                    message: inviteMessage,
                    role: 'user',
                    orgId: org.id,
                  });
                  const message = invitationFeedback(invitation);
                  setInviteEmail('');
                  setInviteMessage('');
                  setCopyMsg(message);
                  setTimeout(() => setCopyMsg(null), 1500);
                  showToast(message, { type: 'success' });
                  onMoved();
                } catch (error: unknown) {
                  const message = (error as { response?: { data?: { message?: string | string[] } } }).response?.data?.message;
                  showToast(Array.isArray(message) ? message.join(' ') : message || autoT('ui_cc6688313c0a'), { type: 'error' });
                } finally {
                  setInviteBusy(false);
                }
              }}
            >
              <Mail className="w-4 h-4" />
              <span className="hidden sm:inline">{autoT('ui_871d0f64660b')}</span>
            </Button>
          </div>
          {copyMsg && <div className="text-xs text-viridian mt-1">{copyMsg}</div>}
        </div>
      </Modal>

      <Modal
        open={movePicker.open}
        onClose={() => setMovePicker({ open: false, targetParentId: defaultMoveTargetId })}
        title={autoT('ui_97aaf31a81b5', { value0: org.name })}
        maxWidth="md"
      >
        <div className="space-y-4">
          <div className="rounded-lg border border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-700">
            {autoT('ui_aa75557c36cd')}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              {autoT('ui_a8f567062b93')}
            </label>
            <select
              className="w-full border rounded-lg px-3 py-2 bg-white"
              value={movePicker.targetParentId ?? ''}
              onChange={(event) => {
                const nextValue = event.target.value;
                setMovePicker({ open: true, targetParentId: nextValue || null });
              }}
            >
              {validParents.map(({ o, depth: d }) => (
                <option key={o.id} value={o.id}>{`${'  '.repeat(d)}${o.name}`}</option>
              ))}
            </select>
            <p className="text-xs text-gray-500 mt-2">
              {autoT('ui_ef3870c3c5d7')}
              <strong>
                {org.parentId
                  ? allOrgs.find((candidate) => candidate.id === org.parentId)?.name || 'Unbekannt'
                  : autoT('ui_83096f5737aa')}
              </strong>
            </p>
          </div>

          <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
            {autoT('ui_394a0aa3d4e3')}
            <strong>{selectedMoveParentName}</strong>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2 border-t">
            <Button
              variant="secondary"
              onClick={() => setMovePicker({ open: false, targetParentId: defaultMoveTargetId })}
            >
              {autoT('ui_07af7cb30fca')}
            </Button>
            <Button
              disabled={!movePicker.targetParentId}
              onClick={async () => {
                if (!movePicker.targetParentId) return;
                setMovePicker({ open: false, targetParentId: movePicker.targetParentId });
                await openMovePreview(movePicker.targetParentId);
              }}
            >
              {autoT('ui_44f6292fbe78')}
            </Button>
          </div>
        </div>
      </Modal>

      <Modal
        open={moveDialog.open}
        onClose={() =>
          setMoveDialog({ open: false, loading: false, preview: null, targetParentId: null })
        }
        title={autoT('ui_97aaf31a81b5', { value0: org.name })}
        maxWidth="lg"
      >
        {moveDialog.loading && (
          <div className="py-8 text-center text-gray-500">{autoT('ui_c498228ed2ae')}</div>
        )}
        {!moveDialog.loading && moveDialog.preview && (
          <div className="space-y-4">
            <div className="rounded-lg border border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-700">
              {autoT('ui_d608664b9f54')}
              <strong>{targetParentName}</strong>
              <div className="mt-1 text-xs text-gray-500">
                {autoT('ui_416e2e25af82')} {moveDialog.preview.affectedOrgs}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <MoveImpactList
                title={autoT('ui_09e00d28d76d')}
                items={moveDialog.preview.lost.categories}
              />
              <MoveImpactList
                title={autoT('ui_dd8592c2e725')}
                items={moveDialog.preview.gained.categories}
              />
              <MoveImpactList
                title={autoT('ui_92c91f3f9745')}
                items={moveDialog.preview.lost.tags}
              />
              <MoveImpactList
                title={autoT('ui_aca7bec981bf')}
                items={moveDialog.preview.gained.tags}
              />
              <MoveImpactList
                title={autoT('ui_85a40fe4849e')}
                items={moveDialog.preview.lost.cohorts}
              />
              <MoveImpactList
                title={autoT('ui_34e44512beaa')}
                items={moveDialog.preview.gained.cohorts}
              />
              <MoveImpactList title="Wegfallende Besuchermerkmale" items={moveDialog.preview.lost.visitorFeatures} />
              <MoveImpactList title="Neue Besuchermerkmale" items={moveDialog.preview.gained.visitorFeatures} />
            </div>

            <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
              {moveDialog.preview.resetNotice}
            </div>

            <div className="space-y-2 text-sm text-gray-700">
              <div>
                {autoT('ui_e8de5044fdc1')}{' '}
                <strong>{moveDialog.preview.activityConflicts.categories.activities}</strong>
              </div>
              <div>
                {autoT('ui_032ec008590c')}{' '}
                <strong>{moveDialog.preview.activityConflicts.tags.activities}</strong>
              </div>
              <div>
                {autoT('ui_326edcb1f44e')}{' '}
                <strong>{moveDialog.preview.activityConflicts.cohorts.activities}</strong>
              </div>
              <div>
                Aktivitäten mit nicht mehr verfügbaren Besuchermerkmalen <strong>{moveDialog.preview.activityConflicts.visitorFeatures.activities}</strong>
              </div>
              <div>
                {autoT('ui_9bec8c0d2012')}{' '}
                <strong>{moveDialog.preview.projectConflicts.categories.projects}</strong>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <MoveImpactList
                title={autoT('ui_432dba66d4d1')}
                items={moveDialog.preview.activityConflicts.categories.items}
              />
              <MoveImpactList
                title={autoT('ui_72af3a336c6a')}
                items={moveDialog.preview.activityConflicts.tags.items}
              />
              <MoveImpactList
                title={autoT('ui_d18f4a6126e7')}
                items={moveDialog.preview.activityConflicts.cohorts.items}
              />
              <MoveImpactList title="Betroffene Besuchermerkmale" items={moveDialog.preview.activityConflicts.visitorFeatures.items} />
              <MoveImpactList
                title={autoT('ui_ea80ef79974c')}
                items={moveDialog.preview.projectConflicts.categories.items}
              />
            </div>

            <div className="flex items-center justify-end gap-3 pt-2 border-t">
              <Button
                variant="secondary"
                onClick={() =>
                  setMoveDialog({
                    open: false,
                    loading: false,
                    preview: null,
                    targetParentId: null,
                  })
                }
              >
                {autoT('ui_07af7cb30fca')}
              </Button>
              <Button
                onClick={async () => {
                  try {
                    await moveOrgWithConfirmationApi(org.id, moveDialog.targetParentId, true);
                    showToast(autoT('ui_51f8f87907b0'), { type: 'success' });
                    setMoveDialog({
                      open: false,
                      loading: false,
                      preview: null,
                      targetParentId: null,
                    });
                    onMoved();
                  } catch (error: unknown) {
                    const message =
                      (error as { response?: { data?: { message?: unknown } } })?.response?.data
                        ?.message || 'Verschieben fehlgeschlagen.';
                    showToast(String(message), { type: 'error' });
                  }
                }}
              >
                {autoT('ui_7168eaa1dc95')}
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {user?.role === 'superadmin' && (
        <DeleteOrgModal
          orgId={org.id}
          orgName={org.name}
          open={deleteModalOpen}
          onClose={() => setDeleteModalOpen(false)}
          onDeleted={() => {
            setDeleteModalOpen(false);
            onMoved();
          }}
            />
        )}
    </li>
  );
}

function OrganizationBrandingModal({
  org,
  open,
  onClose,
  onSaved,
}: {
  org: OrgDto | null;
  open: boolean;
  onClose: () => void;
  onSaved: (updated: OrgDto) => void;
}) {
  const { showToast } = useToast();
  const [bannerUrl, setBannerUrl] = useState<string | null>(null);
  const [brandColor, setBrandColor] = useState<string>('#4f46e5');
  const [bannerPosition, setBannerPosition] = useState(50);
  const [uploading, setUploading] = useState(false);
  const [extractingColor, setExtractingColor] = useState(false);
  const [saving, setSaving] = useState(false);
  const resolvedBannerSrc = useResolvedImageSrc(bannerUrl);

  useEffect(() => {
    if (!open || !org) return;
    setBannerUrl(org.bannerUrl ?? null);
    setBrandColor(org.brandColor ?? '#4f46e5');
    setBannerPosition(org.bannerPosition ?? 50);
  }, [open, org?.id, org?.bannerUrl, org?.brandColor, org?.bannerPosition]);

  const uploadBanner = async (file: File) => {
    if (!/^image\/(png|jpe?g|webp)$/.test(file.type)) {
      showToast('Bitte ein PNG-, JPG- oder WebP-Bild auswählen.', { type: 'error' });
      return;
    }
    setUploading(true);
    try {
      const [uploadedUrl, extractedColor] = await Promise.all([
        uploadOrganizationBanner(file),
        extractAccentColorFromImage(file),
      ]);
      setBannerUrl(uploadedUrl);
      if (extractedColor) setBrandColor(extractedColor);
    } catch (error: unknown) {
      const message =
        (error as { response?: { data?: { message?: unknown } } })?.response?.data?.message ||
        'Das Banner konnte nicht hochgeladen werden.';
      showToast(String(message), { type: 'error' });
    } finally {
      setUploading(false);
    }
  };

  const applyAccentColorFromBanner = async () => {
    if (!resolvedBannerSrc || extractingColor) return;
    setExtractingColor(true);
    try {
      const extractedColor = await extractAccentColorFromImage(resolvedBannerSrc);
      if (!extractedColor) {
        showToast('Aus dem Banner konnte keine Akzentfarbe bestimmt werden.', { type: 'error' });
        return;
      }
      setBrandColor(extractedColor);
      showToast('Akzentfarbe aus dem Banner übernommen.', { type: 'success' });
    } finally {
      setExtractingColor(false);
    }
  };

  const save = async () => {
    if (!org || saving || uploading) return;
    setSaving(true);
    try {
      const updated = await updateOrgBranding(org.id, {
        bannerUrl,
        brandColor,
        bannerPosition,
      });
      showToast('Organisationsbanner gespeichert.', { type: 'success' });
      onSaved(updated);
    } catch (error: unknown) {
      const message =
        (error as { response?: { data?: { message?: unknown } } })?.response?.data?.message ||
        'Das Organisationsbanner konnte nicht gespeichert werden.';
      showToast(String(message), { type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={org ? `Organisationsbanner · ${org.name}` : 'Organisationsbanner'}
      maxWidth="md"
    >
      <div className="space-y-5">
        <p className="text-sm text-[var(--text-secondary)]">
          Das Banner erscheint im Kopfbereich, sobald diese Organisation aktiv ist.
        </p>

        <div className="overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-2)]">
          {bannerUrl ? (
            <div className="relative h-36">
              <ProtectedImage
                src={bannerUrl}
                alt="Vorschau des Organisationsbanners"
                className="h-full w-full object-cover"
                style={{ objectPosition: `center ${bannerPosition}%` }}
              />
              <div
                aria-hidden="true"
                className="absolute inset-x-0 top-0 h-1"
                style={{ backgroundColor: brandColor }}
              />
            </div>
          ) : (
            <div className="flex h-36 items-center justify-center text-sm text-[var(--text-muted)]">
              Noch kein Banner ausgewählt
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-1)] px-4 py-2 text-sm font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--interactive-soft)]">
            <Upload className="h-4 w-4" aria-hidden="true" />
            {uploading ? 'Banner wird hochgeladen…' : 'Banner auswählen'}
            <Input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="sr-only"
              disabled={uploading || saving}
              onChange={(event) => {
                const file = event.target.files?.[0];
                event.currentTarget.value = '';
                if (file) void uploadBanner(file);
              }}
            />
          </label>
          {bannerUrl ? (
            <Button variant="danger-ghost" onClick={() => setBannerUrl(null)} disabled={uploading || saving}>
              Banner entfernen
            </Button>
          ) : null}
        </div>

        <div className="grid gap-4 sm:grid-cols-[1fr_auto] sm:items-end">
          <label className="block text-sm font-medium text-[var(--text-secondary)]">
            Akzentfarbe
            <span className="mt-1 block">
              <ColorPicker
                id="organization-banner-accent-color"
                value={brandColor}
                onChange={setBrandColor}
                disabled={saving}
              />
            </span>
          </label>
          <div className="text-xs text-[var(--text-muted)]">Die Farbe markiert auch Banner ohne Bild.</div>
        </div>

        {bannerUrl ? (
          <div className="flex justify-start">
            <Button
              variant="secondary"
              onClick={() => void applyAccentColorFromBanner()}
              disabled={!resolvedBannerSrc || extractingColor || saving}
            >
              {extractingColor ? 'Farbe wird bestimmt…' : 'Farbe aus Bild übernehmen'}
            </Button>
          </div>
        ) : null}

        {bannerUrl ? (
          <label className="block text-sm font-medium text-[var(--text-secondary)]">
            Bildausschnitt vertikal
            <Input
              type="range"
              min="0"
              max="100"
              value={bannerPosition}
              className="mt-3 w-full accent-viridian"
              disabled={saving}
              onChange={(event) => setBannerPosition(Number(event.target.value))}
            />
          </label>
        ) : null}

        <div className="flex justify-end gap-3 border-t border-[var(--border-subtle)] pt-4">
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            Abbrechen
          </Button>
          <Button onClick={() => void save()} disabled={saving || uploading}>
            {saving ? 'Speichert…' : 'Speichern'}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
