import { Info, Pencil, Trash2 } from 'lucide-react';
import type { ReactNode } from 'react';
import { ActionMenu } from '@/components/UserActions';
import { MenuItem } from '@/components/ui/Menu';
import { useTranslation } from 'react-i18next';
import ConfirmModal from '@/components/ConfirmModal';
import Modal from '@/components/Modal';
import { useToast } from '@/components/Toast';
import { EditIconButton } from '@/components/ui/Button';
import { useActivity, useRemoveActivity } from '@/lib/activities';
import { ActivitySummary } from './ActivityDetailPage';
import ActivityQuickAdd from './CalendarQuickAddModal';

export type ActivitySelection =
  | { id: string; mode: 'info' | 'edit' }
  | { id: string; mode: 'delete'; label: string };

export function ActivityActions({ id, label, onSelect }: {
  id: string;
  label: string;
  onSelect: (selection: ActivitySelection) => void;
}) {
  const { t } = useTranslation('activities');
  return (
    <ActionMenu name={label} label={t('actions.menu', { name: label })}>
      {close => (
        <>
          <MenuItem onClick={() => { close(); onSelect({ id, mode: 'info' }); }}>
            <Info />{t('actions.info')}
          </MenuItem>
          <MenuItem onClick={() => { close(); onSelect({ id, mode: 'edit' }); }}>
            <Pencil />{t('actions.edit')}
          </MenuItem>
          <MenuItem className="user-remove" onClick={() => { close(); onSelect({ id, mode: 'delete', label }); }}>
            <Trash2 />{t('quickAdd.delete')}
          </MenuItem>
        </>
      )}
    </ActionMenu>
  );
}

export function ActivityRow({ onOpen, children }: { onOpen: () => void; children: ReactNode }) {
  return (
    <tr
      className="bg-white hover:bg-azure-web cursor-pointer"
      onClick={event => {
        const target = event.target;
        // Portal events bubble through React, even for actions outside the row.
        if (target instanceof Element && event.currentTarget.contains(target) && !target.closest('button, a')) {
          onOpen();
        }
      }}
    >
      {children}
    </tr>
  );
}

export default function ActivityListDialog({ selection, onEdit, onClose }: {
  selection: ActivitySelection;
  onEdit: () => void;
  onClose: () => void;
}) {
  const { t } = useTranslation('activities');
  const { showToast } = useToast();
  const remove = useRemoveActivity();
  const { data: activity, isError } = useActivity(selection.mode === 'delete' ? undefined : selection.id);

  if (selection.mode === 'delete') {
    return (
      <ConfirmModal
        open
        title={t('quickAdd.deleteTitle')}
        message={<>
          <p className="mb-2 font-semibold break-words">{selection.label}</p>
          <p>{t('quickAdd.deleteMessage')}</p>
        </>}
        confirmLabel={t('quickAdd.delete')}
        confirmDisabled={remove.isPending}
        onCancel={onClose}
        onConfirm={() => remove.mutate(selection.id, {
          onSuccess: () => { showToast(t('quickAdd.deleted')); onClose(); },
          onError: () => { showToast(t('quickAdd.deleteFailed'), { type: 'error' }); onClose(); },
        })}
      />
    );
  }

  // A direct edit should open only the editor, without flashing the info dialog first.
  if (selection.mode === 'edit' && !activity && !isError) return null;
  if (selection.mode === 'edit' && activity) {
    return (
      <ActivityQuickAdd
        dateISO={activity.date}
        onClose={onClose}
        project={activity.project ?? undefined}
        activity={activity}
      />
    );
  }

  return (
    <Modal
      open
      variant="information"
      maxWidth="3xl"
      title={t('common:routes.activity')}
      onClose={onClose}
      contentClassName="activity-info-content"
      headerActions={replaceDialog => activity && (
        <EditIconButton aria-label={t('actions.edit')} title={t('actions.edit')} onClick={() => replaceDialog(onEdit)} />
      )}
    >
      <div className="activity-detail-mobile">
        {activity ? <ActivitySummary activity={activity} /> : (
          <p role="status">{isError ? t('detail.loadError') : t('common:loading.defaultTitle')}</p>
        )}
      </div>
    </Modal>
  );
}
