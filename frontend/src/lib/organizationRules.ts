import type { OrgDto, OrgTaxonomySettingsSnapshot as Snapshot } from './orgs';

export const areas = ['categories', 'tags', 'visitorFeatures', 'cohorts'] as const;
export type Area = typeof areas[number];
export type Rules = Snapshot['settings'];
export type Rule = Rules[Area];
export type Item = Snapshot['parentOptions']['cohorts'][number];

export function sourceOf(org: OrgDto, byId: Map<string, OrgDto>) {
  const count = areas.filter(key => org.taxonomySettings?.[key] !== undefined).length;
  if (count) return { type: count === areas.length ? 'own' : 'mixed' } as const;
  const seen = new Set([org.id]);
  let id = org.parentId;
  while (id && !seen.has(id)) {
    seen.add(id);
    const parent = byId.get(id);
    if (!parent) return { type: 'unknown' } as const;
    if (parent.childTaxonomyDefaults) return { type: 'from', name: parent.name } as const;
    id = parent.parentId;
  }
  return { type: 'standard' } as const;
}

export function sameRules(a: Rules, b: Rules) {
  return areas.every(key => {
    const x = a[key], y = b[key];
    return x.allowOwn === y.allowOwn && x.inheritAll === y.inheritAll &&
      (x.inheritAll || (x.inheritedIds.length === y.inheritedIds.length &&
        x.inheritedIds.every(id => y.inheritedIds.includes(id))));
  });
}

export function inherited(rule: Rule, options: Item[]) {
  if (rule.inheritAll) return options;
  const ids = new Set(rule.inheritedIds);
  return options.filter(item => ids.has(item.id));
}

export function local(snapshot: Snapshot, key: Area) {
  return snapshot.childDefaultOptions[key].filter(item =>
    item.isInherited === false || (item.isInherited == null && (item.sourceOrgId ?? item.orgId) === snapshot.orgId));
}

// Older cohorts used a per-item flag before explicit inheritance rules existed.
export function resolved(snapshot: Snapshot, fallback = false): Rules {
  const rules = fallback ? snapshot.fallbackSettings : snapshot.settings;
  const source = fallback ? snapshot.fallbackSource : snapshot.settingsSource;
  if (source.cohorts.mode !== 'legacy') return rules;
  const ids = snapshot.parentOptions.cohorts.filter(item => item.inheritToChildren).map(item => item.id);
  return { ...rules, cohorts: { ...rules.cohorts, inheritedIds: ids } };
}

export function defaultsForChildren(snapshot: Snapshot, settings: Rules, clear = false): Snapshot['childDefaults'] {
  if (!clear && snapshot.hasChildDefaults) return snapshot.childDefaults;
  const rules = { ...snapshot.fallbackSettings };
  if (snapshot.fallbackSource.cohorts.mode === 'legacy') {
    const visible = [...local(snapshot, 'cohorts'), ...inherited(settings.cohorts, snapshot.parentOptions.cohorts)];
    rules.cohorts = { ...rules.cohorts, inheritedIds: visible.filter(item => item.inheritToChildren).map(item => item.id) };
  }
  return { ...rules, allowChildAdminOverrides: true };
}

export function itemLabel(item: Item) {
  return typeof item.minAge === 'number' && typeof item.maxAge === 'number'
    ? `${item.name} (${item.minAge}–${item.maxAge})` : item.name;
}
