import { Activity, Boxes, ListChecks, NotebookPen } from 'lucide-react';
import './mobileEditor.css';
import type { HTMLAttributes, ReactNode } from 'react';
import { ModalCloseButton } from './Button';

const editorIcons = { activity: Activity, project: Boxes, survey: ListChecks, logbook: NotebookPen };

export function EditorHeader({
  mobileEditor,
  actions,
  className = '',
  closeLabel,
  closeDisabled,
  onClose,
  showCloseButton = true,
  title,
  titleId,
}: {
  mobileEditor?: keyof typeof editorIcons;
  actions?: ReactNode;
  className?: string;
  closeLabel: string;
  closeDisabled?: boolean;
  onClose: () => void;
  showCloseButton?: boolean;
  title: ReactNode;
  titleId?: string;
}) {
  const Icon = mobileEditor && editorIcons[mobileEditor];
  return (
    <header className={`editor-modal-header flex shrink-0 items-center justify-between gap-3 border-b border-[var(--border-subtle)] bg-[var(--surface-elevated)] px-4 py-2 md:px-6 ${className}`}>
      {Icon && <span className="mobile-editor-icon md:hidden" aria-hidden="true"><Icon size={20} /></span>}
      <h2 id={titleId} className="min-w-0 truncate text-2xl font-bold text-viridian">{title}</h2>
      <div className="flex shrink-0 items-center gap-2">
        {actions}
        {showCloseButton ? (
          <ModalCloseButton
            onClick={onClose}
            aria-label={closeLabel}
            disabled={closeDisabled}
          />
        ) : null}
      </div>
    </header>
  );
}

export function EditorSurface({
  children,
  className = '',
  ...props
}: HTMLAttributes<HTMLDivElement> & { children: ReactNode }) {
  return (
    <div
      className={`modal-editor-surface overflow-hidden rounded-2xl border border-[var(--border-subtle)] text-[var(--text-primary)] shadow-[var(--card-shadow)] ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}

export function EditorActions({
  className = '',
  leading,
  primary,
  secondary,
}: {
  className?: string;
  leading?: ReactNode;
  primary: ReactNode;
  secondary?: ReactNode;
}) {
  return (
    <footer className={`flex flex-col gap-2 border-t border-[var(--border-subtle)] bg-[var(--surface-elevated)] p-4 pb-safe md:flex-row md:items-center md:justify-end md:px-6 ${className}`}>
      {leading ? <div className="order-3 [&>*]:w-full md:order-1 md:mr-auto md:[&>*]:w-auto">{leading}</div> : null}
      {secondary ? <div className="order-2 [&>*]:w-full md:[&>*]:w-auto">{secondary}</div> : null}
      <div className="order-1 [&>*]:w-full md:order-3 md:[&>*]:w-auto">{primary}</div>
    </footer>
  );
}
