import { useState, type ReactNode } from 'react';
import { Plus, type LucideIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import DemoHoverHint from '@/demo/DemoHoverHint';
import { Button, CreateButton, IconButton } from './ui/Button';
import { FilterChip } from './ui/FilterChip';
import { HeaderSearchAction } from './ui/HeaderActions';
import { PageHeader } from './ui/PageHeader';

type DirectoryHeaderProps<Key extends string> = {
  title: string;
  icon: LucideIcon;
  description?: ReactNode;
  demoHint?: string;
  createLabel: string;
  createAriaLabel?: string;
  onCreate: () => void;
  placeholder: string;
  query: string;
  onQueryChange: (value: string) => void;
  filterLabel: string;
  filters: { key: Key; label: string; shortLabel?: string; count: number }[];
  filter: Key;
  onFilterChange: (key: Key) => void;
};

export function DirectoryHeader<Key extends string>({
  title, icon: Icon, description, demoHint, createLabel, createAriaLabel = createLabel, onCreate,
  placeholder, query, onQueryChange, filterLabel, filters, filter, onFilterChange,
}: DirectoryHeaderProps<Key>) {
  const { t } = useTranslation('activities');
  const [searchOpen, setSearchOpen] = useState(false);
  const clearSearch = () => {
    onQueryChange('');
    setSearchOpen(false);
  };
  const actions = (
    <div className="flex justify-end gap-2">
      <HeaderSearchAction
        clearLabel={t('search.clear')}
        closeLabel={t('search.close')}
        openLabel={t('search.open')}
        placeholder={placeholder}
        open={searchOpen}
        value={query}
        onClear={clearSearch}
        onOpenChange={setSearchOpen}
        onValueChange={onQueryChange}
      />
      <IconButton className="rounded-full md:hidden" aria-label={createAriaLabel} onClick={onCreate}>
        <Plus />
      </IconButton>
      <CreateButton className="hidden md:inline-flex" aria-label={createAriaLabel} onClick={onCreate}>
        {createLabel}
      </CreateButton>
    </div>
  );
  return (
    <PageHeader mobileInlineActions className="mb-4"
      title={<span className="flex items-center gap-2">
        <Icon aria-hidden="true" className="hidden md:block" />{title}
      </span>}
      description={description}
      actions={demoHint ? (
        <DemoHoverHint title={title} description={demoHint} placement="bottom" align="end">
          {actions}
        </DemoHoverHint>
      ) : actions}
      secondaryActions={
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="overview-filters" role="group" aria-label={filterLabel}>
            {filters.map(({ key, label, shortLabel, count }) => (
              <Button key={key} size="sm" variant={filter === key ? 'primary' : 'secondary'}
                aria-label={shortLabel ? `${label} (${count})` : undefined}
                aria-pressed={filter === key} onClick={() => onFilterChange(key)}>
                {shortLabel ? <>
                  <span className="hidden min-[440px]:inline">{label} ({count})</span>
                  <span className="min-[440px]:hidden">{shortLabel} ({count})</span>
                </> : `${label} (${count})`}
              </Button>
            ))}
          </div>
          {query.trim() && <FilterChip onRemove={clearSearch}>
            <span className="max-w-[min(22rem,55vw)] truncate" title={query.trim()}>
              {t('search.label', { value: query.trim() })}
            </span>
          </FilterChip>}
        </div>
      }
    />
  );
}
