import { forwardRef, useLayoutEffect, useRef, useState } from 'react';
import { SelectTrigger } from './SelectTrigger';
import type {
  InputHTMLAttributes,
  LabelHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from 'react';

export type FieldControlSize = 'sm' | 'md' | 'lg';

const sizeClasses: Record<FieldControlSize, string> = {
  sm: 'min-h-8 px-2.5 py-1.5 text-xs',
  md: 'min-h-10 px-3 py-2 text-sm',
  lg: 'min-h-11 px-3.5 py-2.5 text-sm',
};

/** Reuse this for native controls that need special behaviour but the standard field treatment. */
export function fieldControlClassName({
  className = '',
  invalid = false,
  size = 'md',
}: {
  className?: string;
  invalid?: boolean;
  size?: FieldControlSize;
} = {}) {
  return `ui-field-control w-full ${sizeClasses[size]} ${invalid ? 'ui-field-control-invalid' : ''} ${className}`.trim();
}

type FieldControlProps = { invalid?: boolean; size?: FieldControlSize };

export function FieldLabel({ children, className = '', ...props }: LabelHTMLAttributes<HTMLLabelElement>) {
  return (
    <label className={`block text-sm font-medium text-[var(--text-primary)] ${className}`} {...props}>
      {children}
    </label>
  );
}

export const Input = forwardRef(function Input({ className = '', invalid = false, size, ...props }: InputHTMLAttributes<HTMLInputElement> & FieldControlProps, ref: React.ForwardedRef<HTMLInputElement>) {
  return <input ref={ref} aria-invalid={invalid || props['aria-invalid']} className={fieldControlClassName({ className, invalid, size })} {...props} />;
});

type SelectProps = Omit<SelectHTMLAttributes<HTMLSelectElement>, 'size'> & FieldControlProps;

export function Select({ children, className = '', invalid = false, size, ...props }: SelectProps) {
  const field = useRef<HTMLSelectElement>(null);
  const [label, setLabel] = useState('');
  useLayoutEffect(() => {
    setLabel(field.current?.selectedOptions[0]?.label ?? '');
  });
  const classes = fieldControlClassName({ className, invalid, size });
  const enhanced = !props.multiple;
  // Keep the real form control for browser validity, form data and existing onChange handlers.
  return (
    <>
      {enhanced && (
        <SelectTrigger
          field={field}
          label={label}
          value={props.value}
          id={props.id}
          className={classes}
          disabled={props.disabled}
          title={props.title}
          aria-label={props['aria-label']}
          aria-labelledby={props['aria-labelledby']}
          aria-describedby={props['aria-describedby']}
          aria-invalid={invalid || props['aria-invalid']}
          aria-required={props.required}
        />
      )}
      <select
        {...props}
        ref={field}
        id={enhanced ? undefined : props.id}
        className={enhanced ? 'hidden' : classes}
        hidden={enhanced}
        onChange={event => {
          if (props.value === undefined) setLabel(event.currentTarget.selectedOptions[0]?.label ?? '');
          props.onChange?.(event);
        }}
        aria-hidden={enhanced || undefined}
        aria-label={enhanced ? undefined : props['aria-label']}
        aria-labelledby={enhanced ? undefined : props['aria-labelledby']}
        aria-invalid={invalid || props['aria-invalid']}
        onInvalid={event => {
          props.onInvalid?.(event);
          if (enhanced && !event.defaultPrevented) {
            event.preventDefault();
            (field.current?.previousElementSibling as HTMLElement | null)?.focus();
          }
        }}
      >
        {children}
      </select>
    </>
  );
}

export function Textarea({ className = '', invalid = false, size, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement> & FieldControlProps) {
  return <textarea aria-invalid={invalid || props['aria-invalid']} className={fieldControlClassName({ className, invalid, size })} {...props} />;
}

export function FieldHint({ children }: { children: ReactNode }) {
  return <p className="mt-1 text-xs text-[var(--text-secondary)]">{children}</p>;
}

export function FieldError({ children, id }: { children: ReactNode; id?: string }) {
  return <p id={id} role="alert" className="mt-1 text-xs font-medium text-[var(--status-danger-text)]">{children}</p>;
}
