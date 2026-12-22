import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Ellipsis } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import Modal from './Modal';
import './UserActions.css';
import { IconButton } from './ui/Button';
import { useAnchoredPopoverPosition } from './ui/useAnchoredPopoverPosition';

export function UserActions({ name, mobile, children }: {
  name: string;
  mobile: boolean;
  children: ReactNode;
}) {
  const { t } = useTranslation('common');

  return <ActionMenu name={name} label={t('userManagement.actions', { name })} mobile={mobile}>
    {close => <div onClick={close}>{children}</div>}
  </ActionMenu>;
}

export function ActionMenu({ name, label, mobile = false, children }: {
  name: string;
  label: string;
  mobile?: boolean;
  children: (close: () => void) => ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const anchor = useRef<HTMLSpanElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const position = useAnchoredPopoverPosition(open && !mobile, panel, anchor);

  function close() {
    setOpen(false);
    anchor.current?.querySelector('button')?.focus({ preventScroll: true });
  }

  useEffect(() => {
    if (!open || mobile) return;
    panel.current?.querySelector('button')?.focus({ preventScroll: true });
    const outside = (event: Event) => {
      if (event.target instanceof Node && !panel.current?.contains(event.target) &&
          !anchor.current?.contains(event.target)) setOpen(false);
    };
    document.addEventListener('pointerdown', outside);
    document.addEventListener('focusin', outside);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('focusin', outside);
    };
  }, [open, mobile]);

  const actions = open && (
    <div id={id} className="user-actions">
      {children(close)}
    </div>
  );

  return (
    <span ref={anchor} className="user-actions-anchor">
      <IconButton
        variant="ghost"
        aria-label={label}
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        aria-haspopup="dialog"
        onClick={() => setOpen(!open)}
      >
        <Ellipsis />
      </IconButton>
      {open && (mobile ? (
        <Modal open onClose={close} title={name}>{actions}</Modal>
      ) : createPortal(
        <div
          className="user-actions-popover"
          ref={panel}
          style={position}
          role="dialog"
          aria-label={label}
          onKeyDown={event => {
            if (event.key === 'Escape') {
              event.preventDefault();
              close();
            } else if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) {
              event.preventDefault();
              const items = Array.from(event.currentTarget.querySelectorAll('button'));
              const current = items.indexOf(document.activeElement as HTMLButtonElement);
              const next = event.key === 'Home' ? 0 : event.key === 'End' ? items.length - 1
                : (current + (event.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length;
              items[next]?.focus();
            }
          }}
        >
          <p>{name}</p>
          {actions}
        </div>,
        document.body,
      ))}
    </span>
  );
}
