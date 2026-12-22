import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import AdminOrgSetup, { RuleEditor } from './AdminOrgSetup';
import {
  getOrgTaxonomySettings, listOrgs, listUsersByOrg, updateOrgDefaultLocale,
  updateOrgTaxonomySettings, type OrgTaxonomySettingsSnapshot as Snapshot,
} from '@/lib/orgs';
import { api } from '@/lib/api';
import { resolved, sourceOf } from '@/lib/organizationRules';

vi.mock('@/lib/auth', () => ({ useAuth: () => ({ user: { role: 'superadmin' } }) }));
vi.mock('@/lib/orgScope', () => ({ useOrgScopeKey: () => 'a', useOrgScope: () => ({ scope: 'a', setScope: vi.fn() }) }));
vi.mock('@/components/Toast', () => ({ useToast: () => ({ showToast: vi.fn() }) }));
vi.mock('@/lib/orgs', async importOriginal => ({
  ...await importOriginal<typeof import('@/lib/orgs')>(),
  listOrgs: vi.fn(), listUsersByOrg: vi.fn(), getOrgTaxonomySettings: vi.fn(),
  updateOrgTaxonomySettings: vi.fn(), updateOrgDefaultLocale: vi.fn(),
}));
vi.mock('@/lib/publicConfig', async importOriginal => {
  const config = await importOriginal<typeof import('@/lib/publicConfig')>();
  return { ...config, fetchPublicConfig: async () => config.DEFAULT_PUBLIC_CONFIG };
});

const root = { id: 'a', name: 'Hochi', childTaxonomyDefaults: {} };
const child = { id: 'b', name: 'Dudu', parentId: 'a' };
const orgs = [root, child];
const sport = { id: 's', name: 'Sport', isInherited: false };
const music = { id: 'm', name: 'Musik', isInherited: false };
const local = { id: 'k', name: 'Kochen', isInherited: false };
function snapshot(nested = false): Snapshot {
  const rule = { allowOwn: true, inheritAll: false, inheritedIds: [] };
  const src = { mode: 'legacy', sourceOrgName: null, sourceOrgId: null } as const;
  const fromRoot = { mode: 'default', sourceOrgName: 'Hochi', sourceOrgId: 'a' } as const;
  const source = { categories: nested ? fromRoot : src, tags: src, cohorts: src, visitorFeatures: src };
  const settings = { categories: rule, tags: rule, cohorts: rule, visitorFeatures: rule };
  const inherited = { ...settings, categories: { ...rule, inheritAll: true } };
  const access = { canCreateOwn: true };
  const empty = { tags: [], cohorts: [], visitorFeatures: [] };
  return {
    orgId: nested ? 'b' : 'a', orgName: nested ? 'Dudu' : 'Hochi',
    parentId: nested ? 'a' : null, parentName: nested ? 'Hochi' : null,
    hasExplicitSettings: false, hasChildDefaults: !nested, childCount: nested ? 0 : 1,
    directChildCount: nested ? 0 : 1, descendantCount: nested ? 0 : 1,
    settings: nested ? inherited : settings, settingsSource: source,
    fallbackSettings: nested ? inherited : settings, fallbackSource: source,
    childDefaults: { ...inherited, allowChildAdminOverrides: true },
    ownAdminPolicy: { allowChildAdminOverrides: true, sourceOrgId: null, sourceOrgName: null },
    permissions: { canEditSelf: true, canEditChildDefaults: true },
    access: { categories: access, tags: access, cohorts: access, visitorFeatures: access },
    parentOptions: { ...empty, categories: nested ? [sport, music] : [] },
    childDefaultOptions: { ...empty, categories: nested ?
      [local, { ...sport, isInherited: true }, { ...music, isInherited: true }] : [sport, music] },
  };
}

function editor(data = snapshot(), inspect = true) {
  render(<RuleEditor snapshot={data} orgs={orgs} onClose={vi.fn()} onSaved={vi.fn()} canInspectChildren={inspect} />);
}
const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(getOrgTaxonomySettings).mockResolvedValue(snapshot(true));
  vi.mocked(updateOrgTaxonomySettings).mockResolvedValue(snapshot());
});

describe('organisation directory', () => {
  it('prefills the opened organisation and submits the chosen organisation and role', async () => {
    const target = { id: 'c', name: 'West' };
    vi.mocked(listOrgs).mockResolvedValue([...orgs, target]);
    vi.mocked(listUsersByOrg).mockResolvedValue([]);
    const email = 'alex@example.org';
    const post = vi.spyOn(api, 'post').mockResolvedValueOnce({ data: {
      invitationSent: true, emailQueued: true,
      user: { id: 'new', name: 'alex', email, role: 'editor', orgId: target.id },
    } });
    render(<QueryClientProvider client={new QueryClient()}><AdminOrgSetup /></QueryClientProvider>);
    fireEvent.click(await screen.findByRole('button', { name: 'Benutzer von Dudu' }));
    expect(screen.queryByLabelText('E-Mail *')).not.toBeInTheDocument();
    click('Neuen Benutzer einladen');
    expect(screen.getAllByRole('dialog')).toHaveLength(1);
    expect(screen.getByLabelText('Organisation *')).toHaveValue(child.id);
    fireEvent.change(screen.getByLabelText('Organisation *'), { target: { value: target.id } });
    click('Abbrechen');
    click('Neuen Benutzer einladen');
    expect(screen.getByLabelText('Organisation *')).toHaveValue(child.id);
    fireEvent.change(screen.getByLabelText('Organisation *'), { target: { value: target.id } });
    fireEvent.change(screen.getByLabelText('Rolle'), { target: { value: 'editor' } });
    fireEvent.change(screen.getByLabelText('E-Mail *'), { target: { value: email } });
    fireEvent.change(screen.getByLabelText(/Persönliche Nachricht/), { target: { value: 'Hallo!' } });
    click('Einladung erstellen');
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(post).toHaveBeenCalledWith('/auth/invite', {
      email, name: 'alex', role: 'editor', orgId: target.id, message: 'Hallo!',
    }, { headers: { 'X-Org-Scope': target.id } });
    post.mockRestore();
  });

  it('keeps siblings visible when a branch closes and identifies parents in flat results', async () => {
    vi.mocked(listOrgs).mockResolvedValue([
      root, child, { id: 'c', name: 'West', parentId: 'b' },
      { id: 'd', name: 'Nord', parentId: 'a' }, { id: 'e', name: 'Treff', parentId: 'c' },
    ]);
    vi.mocked(listUsersByOrg).mockResolvedValue([]);
    render(<QueryClientProvider client={new QueryClient()}><AdminOrgSetup /></QueryClientProvider>);
    const branch = (await screen.findByText('Dudu')).closest('li')!;
    expect(within(branch).getByText('Gehört zu West')).toBeInTheDocument();
    const toggle = within(branch).getAllByRole('button', { name: '1 Unterorganisation' })[0];
    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByText('West')).not.toBeInTheDocument();
    expect(screen.getByText('Nord')).toBeVisible();
    fireEvent.click(toggle);
    expect(screen.getByText('Treff')).toBeVisible();
    click('Unterorganisationen (4)');
    expect(screen.getByText('Gehört zu Dudu')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: '1 Unterorganisation' })).not.toBeInTheDocument();
  });

  it('shows the hierarchy pills above the directory and selects one level at a time', async () => {
    vi.mocked(listOrgs).mockResolvedValue(orgs);
    vi.mocked(listUsersByOrg).mockResolvedValue([]);
    render(<QueryClientProvider client={new QueryClient()}><AdminOrgSetup /></QueryClientProvider>);
    const filters = within(screen.getByRole('group', { name: 'Organisationen filtern' }));
    expect(await filters.findByRole('button', { name: 'Alle (2)', pressed: true })).toBeVisible();
    click('Hauptorganisationen (1)');
    expect(screen.getByText('Hochi')).toBeVisible();
    expect(screen.queryByText('Dudu')).not.toBeInTheDocument();
    click('Unterorganisationen (1)');
    expect(filters.getByRole('button', { pressed: true })).toHaveTextContent('Unterorganisationen (1)');
    expect(screen.queryByText('Hochi')).not.toBeInTheDocument();
    expect(screen.getByText('Dudu')).toBeVisible();
    click('Alle (2)');
    expect(screen.getByText('Hochi')).toBeVisible();
    expect(screen.getByText('Dudu')).toBeVisible();
  });

  it('filters a nested organisation and binds the menu to the correct row', async () => {
    vi.mocked(listOrgs).mockResolvedValue(orgs);
    vi.mocked(listUsersByOrg).mockResolvedValue([]);
    vi.mocked(updateOrgDefaultLocale).mockResolvedValue({ ...child, defaultLocale: 'en' });
    render(<QueryClientProvider client={new QueryClient()}><AdminOrgSetup /></QueryClientProvider>);
    expect(await screen.findByText('Von Hochi')).toBeInTheDocument();
    click('1 Unterorganisation');
    expect(screen.queryByText('Dudu')).not.toBeInTheDocument();
    expect(screen.queryByRole('searchbox')).not.toBeInTheDocument();
    click('Suche öffnen');
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'dud' } });
    fireEvent.keyDown(screen.getByRole('searchbox'), { key: 'Escape' });
    expect(screen.getByText('Suche: dud')).toBeVisible();
    expect(screen.queryByText('Hochi')).not.toBeInTheDocument();
    click('Aktionen für Dudu');
    const popup = screen.getByRole('dialog', { name: 'Aktionen für Dudu' });
    expect(within(popup).getByText('Organisation löschen')).toBeInTheDocument();
    fireEvent.keyDown(popup, { key: 'Escape' });
    expect(screen.getByRole('button', { name: 'Aktionen für Dudu' })).toHaveFocus();
    click('Aktionen für Dudu');
    fireEvent.click(screen.getByText('Standardsprache'));
    click('Englisch');
    await waitFor(() => expect(updateOrgDefaultLocale).toHaveBeenCalledWith('b', 'en'));
    click('Filter entfernen');
    expect(screen.getByText('Hochi')).toBeVisible();
  });

  it('finds the closest default, detects local settings and handles missing ancestors', () => {
    const leaf = { id: 'c', name: 'Leaf', parentId: 'b' };
    const byId = new Map(orgs.map(item => [item.id, item]));
    expect(sourceOf(leaf, byId)).toEqual({ type: 'from', name: 'Hochi' });
    expect(sourceOf({ ...leaf, taxonomySettings: snapshot().settings }, byId).type).toBe('own');
    expect(sourceOf(leaf, new Map()).type).toBe('unknown');
  });
});

describe('inheritance preview', () => {
  it('separates visibility from editing and saves only the modified defaults', async () => {
    editor();
    expect(await screen.findByText('Kochen')).toBeVisible();
    fireEvent.click(screen.getByLabelText('Auswahl'));
    click('Musik');
    fireEvent.click(screen.getByLabelText('Alle'));
    fireEvent.click(screen.getByLabelText('Auswahl'));
    expect(screen.getByRole('button', { name: 'Musik' })).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByText('Dudu sieht Musik nicht mehr.')).toBeVisible();
    fireEvent.click(screen.getByRole('switch', { name: 'Eigene Kategorien verwalten' }));
    expect(screen.getByText('Kochen')).toBeVisible();
    expect(screen.getAllByText('Nur nutzen')).toHaveLength(2);
    click('Sport');
    expect(screen.getByRole('button', { name: 'Speichern' })).toBeDisabled();
    click('Sport');
    click('Speichern');
    expect(updateOrgTaxonomySettings).toHaveBeenCalledWith('a', {
      childDefaults: { ...snapshot().childDefaults, categories: { allowOwn: false, inheritAll: false, inheritedIds: ['s'] } },
    });
  });
  it.each([
    ['tags', 'Tags', 'Ferien'],
    ['cohorts', 'Kohorten', 'Jugend (12–17)'],
  ] as const)('toggles %s with coloured pills and preserves the selection', async (key, title, label) => {
    const data = snapshot();
    data.childDefaultOptions[key] = [
      { id: 'one', name: 'Ferien', isInherited: false, color: '#086b62',
        ...(key === 'cohorts' && { name: 'Jugend', minAge: 12, maxAge: 17 }) },
      { id: 'two', name: 'Weitere', isInherited: false },
    ];
    editor(data);
    await screen.findByText('Kochen');
    fireEvent.click(screen.getByRole('button', { name: new RegExp('^' + title) }));
    fireEvent.click(screen.getByLabelText('Auswahl'));
    const pill = screen.getByRole('button', { name: label });
    expect(pill).toHaveAttribute('aria-pressed', 'true');
    expect(pill).toHaveStyle({ backgroundColor: '#086b62' });
    fireEvent.click(pill);
    expect(pill).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(pill);
    click('Weitere');
    click('Speichern');
    expect(updateOrgTaxonomySettings).toHaveBeenCalledWith('a', {
      childDefaults: { ...data.childDefaults, [key]: { allowOwn: true, inheritAll: false, inheritedIds: ['one'] } },
    });
  });
  it('keeps explicit overrides when the parent changes defaults', async () => {
    const data = snapshot(true);
    data.settingsSource = { ...data.settingsSource, categories: { mode: 'explicit', sourceOrgId: 'b', sourceOrgName: 'Dudu' } };
    vi.mocked(getOrgTaxonomySettings).mockResolvedValue(data);
    editor();
    expect(await screen.findByText(/Dudu hat eigene Regeln/)).toBeVisible();
    fireEvent.click(screen.getByLabelText('Keine'));
    expect(screen.getByText('Sport und Musik')).toBeVisible();
  });
  it('restricts previews to available data and respects read-only rules', () => {
    const data = snapshot();
    data.permissions.canEditChildDefaults = false;
    editor(data, false);
    expect(getOrgTaxonomySettings).not.toHaveBeenCalled();
    expect(screen.getByLabelText('Keine')).toBeDisabled();
    expect(screen.getByText(/Vorschau zeigt nur/)).toBeVisible();
  });
  it('handles resetting and undoing before saving', async () => {
    editor();
    await screen.findByText('Kochen');
    click('Vorgaben entfernen');
    click('Rückgängig');
    expect(screen.getByRole('button', { name: 'Speichern' })).toBeDisabled();
    click('Vorgaben entfernen');
    click('Speichern');
    expect(updateOrgTaxonomySettings).toHaveBeenCalledWith('a', { childDefaults: null });
  });
  it('previews the selected child without changing the saved scope', async () => {
    const other = { ...child, id: 'c', name: 'Süd' };
    vi.mocked(getOrgTaxonomySettings).mockImplementation(async id => ({
      ...snapshot(true), orgId: id, orgName: id === other.id ? other.name : child.name,
    }));
    render(<RuleEditor snapshot={{ ...snapshot(), directChildCount: 2, descendantCount: 2 }}
      orgs={[...orgs, other]} onClose={vi.fn()} onSaved={vi.fn()} canInspectChildren />);
    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'c' } });
    expect(await screen.findByText('Nach dem Speichern bei Süd sichtbar')).toBeVisible();
    fireEvent.click(screen.getByLabelText('Keine'));
    click('Speichern');
    expect(updateOrgTaxonomySettings).toHaveBeenCalledWith('a', expect.objectContaining({ childDefaults: expect.anything() }));
  });
  it('saves a root permission independently and never submits hidden child edits', async () => {
    editor();
    await screen.findByText('Kochen');
    click('Für Hochi');
    fireEvent.click(screen.getByRole('switch', { name: 'Eigene Kategorien verwalten' }));
    click('Speichern');
    expect(updateOrgTaxonomySettings).toHaveBeenCalledWith('a', {
      settings: { ...snapshot().settings, categories: { allowOwn: false, inheritAll: false, inheritedIds: [] } },
    });
  });
  it('shows the permission information as a tooltip and keeps the reset separate', async () => {
    editor();
    await screen.findByText('Kochen');
    fireEvent.mouseEnter(screen.getByRole('button', { name: 'Wie wirken sich die Berechtigungen aus?' }));
    expect(await screen.findByRole('tooltip')).toHaveTextContent('Eigene Regeln haben Vorrang');
    expect(screen.getByRole('button', { name: 'Vorgaben entfernen' })).toBeVisible();
  });
  it('preserves implicit legacy cohorts when editing another section', () => {
    const data = snapshot(true);
    data.parentOptions.cohorts = [{ id: 'a', name: 'Teen', inheritToChildren: true }];
    expect(resolved(data).cohorts.inheritedIds).toEqual(['a']);
  });
});
