import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import type { Category } from '@/lib/taxonomy';
import { getSelectableTaxonomyChipStyle } from '@/lib/taxonomyChipStyles';

const VISIBLE_LIMIT = 10;

interface CategoryChipsProps {
  categories?: Category[];
  selectedIds?: string[];
  onToggle: (id: string) => void;
}

export function CategoryChips({ categories = [], selectedIds = [], onToggle }: CategoryChipsProps) {
  const { t } = useTranslation('common');
  const [expanded, setExpanded] = useState(false);
  const selected = new Set(selectedIds);
  const selectedCount = categories.filter(category => selected.has(category.id)).length;
  let slots = VISIBLE_LIMIT - selectedCount;
  const visible = expanded ? categories : categories.filter(category => selected.has(category.id) || slots-- > 0);
  const hiddenCount = categories.length - Math.max(VISIBLE_LIMIT, selectedCount);

  return (
    <>
      {visible.map(category => {
        const active = selected.has(category.id);
        return (
          <Button key={category.id} size="sm" variant="ghost"
            className="!rounded-full !px-2 !py-1 !font-normal"
            aria-pressed={active} title={category.name}
            style={getSelectableTaxonomyChipStyle(active, category.color)}
            onClick={() => onToggle(category.id)}>
            {category.name}
          </Button>
        );
      })}
      {hiddenCount > 0 && (
        <Button size="sm" variant="secondary" className="!rounded-full border-dashed"
          aria-expanded={expanded} onClick={() => setExpanded(value => !value)}>
          {expanded ? <ChevronUp aria-hidden="true" /> : <ChevronDown aria-hidden="true" />}
          {expanded ? t('categoryChips.less') : t('categoryChips.more', { count: hiddenCount })}
        </Button>
      )}
    </>
  );
}
