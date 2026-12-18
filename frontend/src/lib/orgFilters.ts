import { clearActivitiesFilters } from './activitiesFilterStorage';
import { clearActivityListPositions } from './activityListPosition';
import { CALENDAR_CURSOR_STORAGE_KEY } from './calendarSessionState';
import { setFilterOwner } from './filterStorageKey';
import { loadLogbookFilters, saveLogbookFilters } from './logbookFilterStorage';
import { clearProjectsFilters } from './projectsFilterStorage';
import { saveStatisticsViewPreferences } from './statisticsViewPreferences';

const ownerKey = 'stato:filter-owner:v1';

// Run before the new outlet reads its initial state. Reloading the same
// organization keeps filters, explicitly returning to it starts fresh.
export function activateOrgFilters(userId: string, scopeKey: string, switching: boolean) {
  const owner = userId + ':' + scopeKey;
  const { tableView } = loadLogbookFilters();
  setFilterOwner(owner);
  try {
    const previous = sessionStorage.getItem(ownerKey);
    sessionStorage.setItem(ownerKey, owner);
    if (!switching && (!previous || previous === owner)) return;
    sessionStorage.removeItem(CALENDAR_CURSOR_STORAGE_KEY);
  } catch {
    if (!switching) return;
  }
  clearActivityListPositions();
  clearActivitiesFilters();
  clearProjectsFilters();
  saveLogbookFilters({ search: '', advanced: {}, tableView });
  saveStatisticsViewPreferences({});
}
