import { filterStorageKey } from './filterStorageKey';
export type StoredProjectsFilters = {
  showArchived: boolean;
  types: string[];
  staffNames: string[];
  categoryIds: string[];
};

const STORAGE_KEY = 'projects:filters:v1';

const DEFAULT_FILTERS: StoredProjectsFilters = {
  showArchived: false,
  types: [],
  staffNames: [],
  categoryIds: [],
};

export function loadProjectsFilters(): StoredProjectsFilters {
  try {
    const raw = localStorage.getItem(filterStorageKey(STORAGE_KEY));
    const parsed = raw ? (JSON.parse(raw) as unknown) : undefined;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return { ...DEFAULT_FILTERS };

    const filters = parsed as Record<string, unknown>;
    return {
      showArchived: filters.showArchived === true,
      staffNames: Array.isArray(filters.staffNames)
        ? [...new Set(filters.staffNames.filter((name): name is string => typeof name === 'string'))] : [],
      categoryIds: Array.isArray(filters.categoryIds)
        ? [...new Set(filters.categoryIds.filter((id): id is string => typeof id === 'string'))] : [],
      types: Array.isArray(filters.types)
        ? [...new Set(filters.types.filter((type): type is string => typeof type === 'string'))]
        : [],
    };
  } catch {
    return { ...DEFAULT_FILTERS };
  }
}

export function clearProjectsFilters() {
  saveProjectsFilters(DEFAULT_FILTERS);
}

export function saveProjectsFilters(filters: StoredProjectsFilters): void {
  try {
    localStorage.setItem(filterStorageKey(STORAGE_KEY), JSON.stringify(filters));
  } catch {
    /* ignore */
  }
}
