import {
  cloneElement,
  useId,
  useLayoutEffect,
  useEffect,
  useRef,
  useState,
  type ReactElement,
} from 'react';
import { createPortal } from 'react-dom';
import './Tooltip.css';

export function Tooltip({
  text,
  children,
  disabled = false,
  placement = 'top',
  enabled = true,
  trigger = 'hover',
}: {
  text: string;
  children: ReactElement<{ 'aria-describedby'?: string; title?: string }>;
  disabled?: boolean;
  placement?: 'top' | 'right';
  enabled?: boolean;
  trigger?: 'hover' | 'click';
}) {
  const clickOnly = trigger === 'click';
  const id = useId();
  const anchor = useRef<HTMLSpanElement>(null);
  const bubble = useRef<HTMLSpanElement>(null);
  const [visible, setVisible] = useState(false);
  const [position, setPosition] = useState<{
    left: number;
    top: number;
    maxHeight?: number;
  } | null>(null);
  const hide = () => {
    setVisible(false);
    setPosition(null);
  };
  const shown = enabled && visible;
  useEffect(() => {
    if (!enabled) {
      setVisible(false);
      setPosition(null);
    }
  }, [enabled]);

  useLayoutEffect(() => {
    if (!visible || !anchor.current || !bubble.current) return;
    const rect = anchor.current.getBoundingClientRect();
    const box = bubble.current.getBoundingClientRect();
    if (clickOnly) {
      // Long notes can scroll inside the bubble without covering their own trigger.
      const above = rect.top - 14;
      const below = window.innerHeight - rect.bottom - 14;
      const showAbove = above >= box.height || above > below;
      setPosition({
        left: Math.max(8, Math.min(rect.left, window.innerWidth - box.width - 8)),
        top: showAbove ? Math.max(8, rect.top - box.height - 6) : rect.bottom + 6,
        maxHeight: Math.max(0, showAbove ? above : below),
      });
      return;
    }
    if (placement === 'right') {
      const preferredLeft = rect.right + 8;
      setPosition({
        left: Math.max(8, Math.min(preferredLeft, window.innerWidth - box.width - 8)),
        top: Math.max(
          8,
          Math.min(rect.top + (rect.height - box.height) / 2, window.innerHeight - box.height - 8),
        ),
      });
      return;
    }
    setPosition({
      left: Math.max(
        8,
        Math.min(rect.left + (rect.width - box.width) / 2, window.innerWidth - box.width - 8),
      ),
      top:
        rect.top - box.height - 6 >= 8
          ? rect.top - box.height - 6
          : Math.min(window.innerHeight - box.height - 8, rect.bottom + 6),
    });
  }, [visible, text, placement, clickOnly]);
  useEffect(() => {
    if (!visible) return;
    const dismiss = () => {
      setVisible(false);
      setPosition(null);
    };
    const outside = (event: Event) => {
      const target = event.target;
      if (
        target instanceof Node &&
        (anchor.current?.contains(target) || bubble.current?.contains(target))
      )
        return;
      dismiss();
    };
    // Editor shortcuts capture Escape on document, so dismiss the note first.
    const escape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      event.stopPropagation();
      dismiss();
    };
    if (clickOnly) {
      document.addEventListener('pointerdown', outside, true);
      document.addEventListener('focusin', outside, true);
      window.addEventListener('keydown', escape, true);
    }
    window.addEventListener('scroll', clickOnly ? outside : dismiss, true);
    window.addEventListener('resize', dismiss);
    return () => {
      document.removeEventListener('pointerdown', outside, true);
      document.removeEventListener('focusin', outside, true);
      window.removeEventListener('keydown', escape, true);
      window.removeEventListener('scroll', clickOnly ? outside : dismiss, true);
      window.removeEventListener('resize', dismiss);
    };
  }, [visible, clickOnly]);

  return (
    <span
      ref={anchor}
      className={clickOnly ? 'app-tooltip-trigger min-w-0' : 'app-tooltip-trigger'}
      tabIndex={disabled ? 0 : undefined}
      aria-label={disabled ? text : undefined}
      aria-describedby={disabled && shown ? id : undefined}
      onMouseEnter={() => {
        if (enabled && !clickOnly) setVisible(true);
      }}
      onMouseLeave={() => {
        if (!clickOnly && !anchor.current?.contains(document.activeElement)) hide();
      }}
      onFocus={() => {
        if (enabled && !clickOnly) setVisible(true);
      }}
      onBlur={clickOnly ? undefined : hide}
      onClick={(event) => {
        if (!event.currentTarget.contains(event.target as Node)) return;
        if (enabled && clickOnly && !visible) setVisible(true);
        else hide();
      }}
      onKeyDown={(event) => {
        if (shown && event.key === 'Escape') {
          event.preventDefault();
          event.stopPropagation();
          hide();
        }
      }}
    >
      {cloneElement(children, {
        title: undefined,
        'aria-describedby': shown
          ? [children.props['aria-describedby'], id].filter(Boolean).join(' ')
          : children.props['aria-describedby'],
      })}
      {shown &&
        createPortal(
          <span
            ref={bubble}
            id={id}
            role="tooltip"
            className={clickOnly ? 'app-action-tooltip app-tooltip-note' : 'app-action-tooltip'}
            style={position ? position : { left: 0, top: 0, visibility: 'hidden' }}
          >
            {text}
          </span>,
          document.body,
        )}
    </span>
  );
}
