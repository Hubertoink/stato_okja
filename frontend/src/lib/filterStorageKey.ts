// Each tab reads only its own user's active organization, even when another
// tab writes its filters to localStorage at the same time.
let owner = '';

export function setFilterOwner(next: string) {
  owner = next;
}

export function filterStorageKey(key: string) {
  return owner ? key + ':' + owner : key;
}
