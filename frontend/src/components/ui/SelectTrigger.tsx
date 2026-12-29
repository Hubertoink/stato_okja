import {
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type CSSProperties,
  type RefObject,
} from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown } from 'lucide-react';
import { Button } from './Button';
import { useAnchoredPopoverPosition } from './useAnchoredPopoverPosition';
import './select.css';

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  field: RefObject<HTMLSelectElement>;
  label: string;
};

function enabled(option: HTMLOptionElement) {
  return !option.disabled && !option.closest('optgroup[disabled]');
}

/** Focus stays on the trigger so keyboard navigation works inside a modal's focus trap. */
export function SelectTrigger({ field, label, className, ...props }: Props) {
  const button = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const id = useId();
  const triggerId = props.id ?? id + '-trigger';
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const search = useRef({ text: '', time: 0 });
  const position = useAnchoredPopoverPosition(open, panel, button);
  const [options, setOptions] = useState<HTMLOptionElement[]>([]);
  const [triggerWidth, setTriggerWidth] = useState(0);

  useLayoutEffect(() => {
    if (!open) return;
    if (props.disabled) {
      setOpen(false);
      return;
    }
    const select = field.current;
    if (!select) return;
    const sync = () => setOptions(Array.from(select.options));
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(select, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
    });
    return () => observer.disconnect();
  }, [field, open, props.disabled, props.value]);

  useLayoutEffect(() => {
    if (!open) return;
    const dismiss = (event: Event) => {
      const target = event.target as Node;
      if (!button.current?.contains(target) && !panel.current?.contains(target)) setOpen(false);
    };
    document.addEventListener('pointerdown', dismiss, true);
    document.addEventListener('focusin', dismiss, true);
    return () => {
      document.removeEventListener('pointerdown', dismiss, true);
      document.removeEventListener('focusin', dismiss, true);
    };
  }, [open]);

  const maxHeight = position?.maxHeight;
  useLayoutEffect(() => {
    if (open && maxHeight)
      document.getElementById(`${id}-${active}`)?.scrollIntoView?.({ block: 'nearest' });
  }, [active, id, open, options, maxHeight]);

  function expand() {
    const select = field.current;
    if (!select || select.disabled) return;
    setTriggerWidth(button.current?.offsetWidth ?? 0);
    search.current = { text: '', time: 0 };
    const current = select.selectedOptions[0];
    setActive(
      current && enabled(current) ? current.index : Array.from(select.options).findIndex(enabled),
    );
    setOpen(true);
    button.current?.focus({ preventScroll: true });
  }

  function choose(index: number) {
    const select = field.current;
    const option = select?.options[index];
    if (!select || !option || !enabled(option)) return;
    setOpen(false);
    button.current?.focus({ preventScroll: true });
    if (select.selectedIndex === index) return;
    select.selectedIndex = index;
    select.dispatchEvent(new Event('change', { bubbles: true }));
  }

  return (
    <>
      <Button
        {...props}
        ref={button}
        id={triggerId}
        variant="ghost"
        role="combobox"
        aria-haspopup="listbox"
        aria-controls={open ? id : undefined}
        aria-expanded={open}
        aria-activedescendant={open && active >= 0 ? `${id}-${active}` : undefined}
        className={`stato-select ${className}`}
        onClick={() => (open ? setOpen(false) : expand())}
        onKeyDown={(event) => {
          const { key } = event;
          if (key === 'Tab') {
            setOpen(false);
            return;
          }
          if (event.ctrlKey || event.metaKey || (key === 'Escape' && !open)) return;
          const typing = key.length === 1 && key !== ' ' && !event.altKey;
          if (
            !typing &&
            !['ArrowUp', 'ArrowDown', 'Home', 'End', 'Enter', ' ', 'Escape'].includes(key)
          )
            return;
          event.preventDefault();
          event.stopPropagation();
          if (key === 'Escape') return setOpen(false);
          if (key === 'Enter' || key === ' ') return open ? choose(active) : expand();
          const choices = Array.from(field.current?.options ?? []).filter(enabled);
          if (!choices.length) return;
          if (!open) expand();
          const current = choices.findIndex(
            (item) => item.index === (open ? active : field.current?.selectedIndex),
          );
          if (typing) {
            const time = Date.now();
            const text =
              (time - search.current.time < 600 ? search.current.text : '') +
              key.toLocaleLowerCase();
            search.current = { time, text };
            const match = choices.find((item) => item.label.toLocaleLowerCase().startsWith(text));
            if (match) setActive(match.index);
          } else {
            const next =
              key === 'Home'
                ? 0
                : key === 'End'
                  ? choices.length - 1
                  : current + (key === 'ArrowUp' ? -1 : 1);
            setActive(choices[Math.max(0, Math.min(next, choices.length - 1))].index);
          }
        }}
      >
        <span className="truncate">{label}</span>
        <ChevronDown aria-hidden="true" />
      </Button>
      {open &&
        createPortal(
          <div
            ref={panel}
            className="stato-select-list"
            role="listbox"
            id={id}
            aria-labelledby={
              props['aria-label'] ? undefined : props['aria-labelledby'] || triggerId
            }
            aria-label={props['aria-label']}
            style={{ '--select-trigger-width': `${triggerWidth}px`, ...position } as CSSProperties}
            onPointerDown={(event) => event.stopPropagation()}
            onMouseDown={(event) => event.preventDefault()}
            onClick={(event) => event.stopPropagation()}
          >
            {options.map((item, index) => {
              const group = item.closest('optgroup');
              return (
                <div key={index} role="presentation">
                  {group && group !== options[index - 1]?.parentElement && (
                    <div className="stato-select-group">{group.label}</div>
                  )}
                  <div
                    id={`${id}-${index}`}
                    role="option"
                    data-value={item.value}
                    aria-selected={item.selected}
                    aria-disabled={!enabled(item)}
                    data-active={index === active}
                    onClick={() => choose(index)}
                  >
                    {item.label}
                    {item.selected && <Check size={17} aria-hidden="true" />}
                  </div>
                </div>
              );
            })}
          </div>,
          document.body,
        )}
    </>
  );
}
