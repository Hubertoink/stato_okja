import { Pencil } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import ConfirmModal from '@/components/ConfirmModal';
import Modal from '@/components/Modal';
import { useToast } from '@/components/Toast';
import { Button } from '@/components/ui/Button';
import { useActivity, useRemoveActivity } from '@/lib/activities';
import { ActivitySummary } from './ActivityDetailPage';
import ActivityQuickAdd from './CalendarQuickAddModal';

export type ActivitySelection =
  | { id: string; mode: 'detail' | 'info' | 'edit' }
  | { id: string; mode: 'delete'; label: string };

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
      headerActions={selection.mode === 'detail' && activity && (
        <Button variant="secondary" size="sm" onClick={onEdit}>
          <Pencil className="h-4 w-4" />{t('actions.edit')}
        </Button>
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
