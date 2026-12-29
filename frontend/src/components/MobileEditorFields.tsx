import { useState, type ReactNode } from 'react';
import { Check, ChevronDown, ChevronRight, Plus, type LucideIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import Modal from './Modal';
import { Button } from './ui/Button';
import { Input } from './ui/Field';
import { useIsMobile } from '@/lib/useIsMobile';

export function useMobileEditor() {
  return useIsMobile(768, { touchIsMobile: false });
}

export function EditorFold({
  icon: Icon,
  label,
  value,
  children,
  open,
}: {
  icon: LucideIcon;
  label: string;
  value?: ReactNode;
  children: ReactNode;
  open?: boolean;
}) {
  return (
    <details className="me-fold" open={open}>
      <summary>
        <Icon size={17} aria-hidden="true" />
        {label}
        <span className="me-summary">{value}</span>
        <ChevronDown size={16} aria-hidden="true" />
      </summary>
      <div>{children}</div>
    </details>
  );
}

type Choice = { id: string; name: string; color?: string | null };

function ChoiceName({ item }: { item: Choice }) {
  return (
    <>
      {item.color && <span className="me-dot" style={{ backgroundColor: item.color }} />}
      <span className="truncate">{item.name}</span>
    </>
  );
}

export function MobileChoice({
  label,
  icon: Icon,
  items = [],
  ids = [],
  multiple,
  defaultId,
  onChange,
  onCreate,
}: {
  label: string;
  icon: LucideIcon;
  items?: Choice[];
  ids?: string[];
  multiple?: boolean;
  defaultId?: string;
  onChange: (ids: string[]) => void;
  onCreate?: () => void;
}) {
  const { t } = useTranslation(['common', 'activities']);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const selected = items.filter((item) => ids.includes(item.id));
  const filtered = items.filter((item) =>
    item.name.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()),
  );
  const close = () => {
    setOpen(false);
    setQuery('');
  };
  const choose = (id?: string) => {
    if (!id) onChange([]);
    else if (!multiple) onChange([id]);
    else onChange(ids.includes(id) ? ids.filter((other) => other !== id) : [...ids, id]);
    if (!multiple || !id) close();
  };

  return (
    <>
      <Button
        variant="ghost"
        className="me-row me-choice"
        aria-label={[
          label,
          selected.map((item) => item.name).join(', ') || t('mobileEditor.empty'),
        ].join(' ')}
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
      >
        <Icon aria-hidden="true" />
        {label}
        <span className="me-value">
          {selected.length ? <ChoiceName item={selected[0]} /> : t('mobileEditor.empty')}
          {selected.length > 1 && <small>+{selected.length - 1}</small>}
        </span>
        <ChevronRight aria-hidden="true" />
      </Button>
      {open && (
        <Modal open onClose={close} title={label} variant="form">
          <div className="mobile-editor-picker">
            <Input
              type="search"
              value={query}
              aria-label={t('mobileEditor.find')}
              placeholder={t('mobileEditor.find')}
              onChange={(event) => setQuery(event.target.value)}
            />
            <div className="me-options">
              {filtered.map((item) => (
                <Button
                  key={item.id}
                  variant="ghost"
                  aria-pressed={ids.includes(item.id)}
                  onClick={() => choose(item.id)}
                >
                  <ChoiceName item={item} />
                  {defaultId === item.id && <small>{t('mobileEditor.default')}</small>}
                  {ids.includes(item.id) && <Check aria-hidden="true" />}
                </Button>
              ))}
              {!filtered.length && <p className="py-3 text-sm">{t('mobileEditor.noResults')}</p>}
              <Button variant="ghost" onClick={() => choose()} aria-pressed={!ids.length}>
                <span className="me-dot border border-dashed" />
                {t('mobileEditor.empty')}
              </Button>
              {onCreate && (
                <Button
                  variant="ghost"
                  onClick={() => {
                    close();
                    onCreate();
                  }}
                >
                  <Plus />
                  {t('activities:quickAdd.add')}
                </Button>
              )}
            </div>
            {multiple && (
              <Button size="lg" onClick={close}>
                {t('mobileEditor.done')}
              </Button>
            )}
          </div>
        </Modal>
      )}
    </>
  );
}
