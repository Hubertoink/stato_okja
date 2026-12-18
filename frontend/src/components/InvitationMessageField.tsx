import { useId } from 'react';
import { useTranslation } from 'react-i18next';
import { FieldLabel, Textarea } from '@/components/ui/Field';

interface InvitationMessageFieldProps {
  value: string;
  onChange: (value: string) => void;
}

export function InvitationMessageField({ value, onChange }: InvitationMessageFieldProps) {
  const { t } = useTranslation('common');
  const id = useId();
  return (
    <div>
      <FieldLabel htmlFor={id} className="mb-1">{t('invitationMessage')}</FieldLabel>
      <Textarea id={id} rows={3} maxLength={1000} value={value}
        onChange={event => onChange(event.target.value)} />
    </div>
  );
}
