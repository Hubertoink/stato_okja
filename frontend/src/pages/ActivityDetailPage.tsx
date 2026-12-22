import { VisitorFeatureFields } from '@/components/VisitorFeatureFields';
import AnnualTargetCards from '@/components/AnnualTargetCards';
import { ActivityContributionDetails } from '@/components/ActivityContributions';
import DOMPurify from 'dompurify';
import ActivityTypeBadge from '@/components/ActivityTypeBadge';
import { colorForActivityType } from '@/lib/colors';
import { autoT } from '@/i18n/auto';
import type { StaffMember } from '@/lib/staff';
import { useOrganizationModules } from '@/lib/organizationModules';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { useActivity, type Activity } from '@/lib/activities';
import ActivityExecutionStatusBadge from '@/components/ActivityExecutionStatusBadge';
import ProtectedImage from '@/components/ProtectedImage';
import {
  ArrowLeft,
  MapPin,
  Users,
  Tag as TagIcon,
  Pencil,
  BookOpen,
} from 'lucide-react';
import { getBadgeBackgroundColor } from '@/lib/colorPalette';
import { isCompletedActivity } from '@/lib/activityExecutionStatus';
import { useTranslation } from 'react-i18next';
import { formatDate } from '@/i18n/formatters';
import { Button, IconButton } from '@/components/ui/Button';

export default function ActivityDetailPage() {
  const { t } = useTranslation(['activities', 'common']);
  const navigate = useNavigate();
  const location = useLocation();
  const { id } = useParams();
  const { data: activity } = useActivity(id);
  const modules = useOrganizationModules();
  const activityListKey = (location.state as { activityListKey?: string } | null)?.activityListKey;

  const from = (() => {
    const raw = (location.state as unknown as { from?: unknown } | null)?.from;
    return typeof raw === 'string' && raw.length > 0 ? raw : '/activities';
  })();

  if (!activity) return null;
  return (
    <div className="activity-detail-mobile">
      <header className="activity-detail-mobile-nav">
        <IconButton onClick={() => navigate(from, { replace: true, state: { activityListKey } })} aria-label={t('common:actions.back')} title={t('common:actions.back')} variant="secondary"><ArrowLeft /></IconButton>
        <span>{t('common:routes.activity')}</span>
      </header>
      <ActivitySummary activity={activity} />
      <footer className="activity-detail-actions">
        <Button variant="secondary" size="lg" onClick={() => navigate(`/activities/${activity.id}/edit`, { state: { from: `/activities/${activity.id}`, activityListKey, returnState: { from, activityListKey } }, replace: true })}><Pencil className="h-4 w-4" />{t('common:actions.edit')}</Button>
        {modules.data?.logbook && <Button variant="primary" size="lg" onClick={() => navigate(`/logbook/new?activityId=${encodeURIComponent(activity.id)}${activity.projectId ? `&projectId=${encodeURIComponent(activity.projectId)}` : ''}`)}><BookOpen className="h-4 w-4" />{t('detail.logbook')}</Button>}
      </footer>
    </div>
  );
}

function staffAvatarColor({ roles, role }: StaffMember) {
  const primary = (Array.isArray(roles) ? roles[0] : roles) ?? role;
  if (primary === 'lead' || primary === 'employee') return 'md:!bg-viridian md:text-white';
  if (primary === 'volunteer') return 'md:!bg-cambridge-blue md:text-white';
  if (primary === 'helper') return 'md:!bg-amber-200 md:text-amber-900';
  return '';
}

export function ActivitySummary({ activity }: { activity: Activity }) {
  const { t } = useTranslation('activities');
  const typeLabel: Record<string, string> = {
    open_door: t('types.open_door'),
    project_open: t('types.project_open'),
    project_closed: t('types.project_closed'),
    event: t('types.event'),
    outreach: t('types.outreach'),
  };

  const dateLabel = (() => {
    const s = (activity.date || '').slice(0, 10);
    const [y, m, d] = s.split('-');
    const year = Number(y);
    const month = Number(m);
    const day = Number(d);
    const baseDate = `${d}.${m}.${y}`;
    if (!year || !month || !day) return baseDate;
    const date = new Date(year, month - 1, day);
    if (Number.isNaN(date.getTime())) return baseDate;
    return formatDate(date, { dateStyle: 'full' });
  })();
  const fmtHHMM = (t?: string | null) => {
    if (!t) return '';
    const [h, m] = t.split(':');
    if (h == null || m == null) return t || '';
    return `${h}:${m}`; // drop seconds
  };
  const timeStr = [fmtHHMM(activity.startTime), fmtHHMM(activity.endTime)]
    .filter(Boolean)
    .join(' – ');
  const title = activity.title?.trim() || activity.project?.title || typeLabel[activity.type];
  const male = activity.countMale ?? 0;
  const female = activity.countFemale ?? 0;
  const diverse = activity.countDiverse ?? 0;
  const total = activity.countTotal ?? male + female + diverse;
  const minutes = activity.durationMinutes ?? (() => {
    const parse = (value?: string | null) => {
      if (!value) return undefined;
      const [hours, mins] = value.split(':').map(Number);
      return Number.isFinite(hours) && Number.isFinite(mins) ? hours * 60 + mins : undefined;
    };
    const start = parse(activity.startTime);
    const end = parse(activity.endTime);
    return start !== undefined && end !== undefined && end >= start ? end - start : undefined;
  })();
  return (
    <>
      <section className="activity-mobile-card activity-detail-hero" aria-label={title}>
        <div className="activity-mobile-backdrop" aria-hidden="true" style={{ backgroundColor: activity.project?.color || colorForActivityType(activity.type) }}>
          {activity.project?.imageUrl && <ProtectedImage src={activity.project.imageUrl} alt="" className="h-full w-full object-cover" />}
        </div>
        <div className="activity-mobile-header flex w-full items-start justify-between gap-2">
          <ActivityTypeBadge type={activity.type} label={typeLabel[activity.type] || activity.type} />
          {!isCompletedActivity(activity.executionStatus) ? (
            <ActivityExecutionStatusBadge status={activity.executionStatus} combined className="ml-auto"
              durationLabel={minutes ? `${minutes}${autoT('ui_b6c935d4f3c7')}` : undefined} />
          ) : !!minutes && <span className="ml-auto shrink-0 text-xs px-2 py-1 bg-viridian text-white rounded">{minutes}{autoT('ui_b6c935d4f3c7')}</span>}
        </div>
        <h1>{title}</h1>
        {activity.project?.title && activity.project.title !== title && <p className="activity-mobile-project">{activity.project.title}</p>}
        <div className="activity-detail-date">{dateLabel}{timeStr ? ` · ${timeStr}` : ''}</div>
        {activity.location?.name && (
          <div className="activity-detail-date flex items-center gap-1">
            <MapPin className="h-4 w-4 shrink-0" aria-hidden="true" />{activity.location.name}
          </div>
        )}
        <div className="activity-mobile-taxonomy">
          {(activity.categories || []).map(category => <span key={category.id} className="activity-mobile-chip rounded-full px-2 py-1 text-xs text-white" style={{ backgroundColor: getBadgeBackgroundColor(category.color) }}>{category.name}</span>)}
          {(activity.tags || []).map(tag => <span key={tag.id} className="activity-mobile-chip inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs text-white" style={{ backgroundColor: getBadgeBackgroundColor(tag.color, '#64748b') }}><TagIcon className="h-3 w-3 shrink-0" aria-hidden="true" />{tag.name}</span>)}
        </div>
        {activity.project?.description && <div className="activity-detail-description" dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(activity.project.description, { ALLOWED_TAGS: ['p', 'br', 'strong', 'em', 'ul', 'ol', 'li'], ALLOWED_ATTR: [] }) }} />}
      </section>
      {isCompletedActivity(activity.executionStatus) && (
        <section className="activity-detail-section activity-detail-participants" aria-label={t('detail.participants')}>
          <div><div className="activity-mobile-total"><Users className="h-6 w-6 shrink-0" aria-hidden="true" /><strong>{total}</strong></div><div className="activity-mobile-count-label">{t('detail.participants')}</div></div>
          <div className="activity-mobile-genders"><span aria-label={`Männlich: ${male}`}>M <b>{male}</b></span><span aria-label={`Weiblich: ${female}`}>W <b>{female}</b></span><span aria-label={`Divers: ${diverse}`}>D <b>{diverse}</b></span></div>
          {!!activity.visitorFeatures?.length && (
            <VisitorFeatureFields total={total} value={activity.visitorFeatures} />
          )}
        </section>
      )}
      <section className="activity-detail-section">
        <h2><Users className="h-4 w-4" aria-hidden="true" />{t('detail.staff')}</h2>
        <div className="activity-detail-staff">
          {(activity.staff || []).map(member => (
            <span key={member.id} className="activity-detail-staff-chip">
              <span className={'activity-detail-avatar ' + staffAvatarColor(member)} aria-hidden="true">
                {member.name.trim().split(/\s+/).filter(Boolean)
                  .map((part, index, parts) => index === 0 || index === parts.length - 1 ? part[0] : '')
                  .join('').toUpperCase()}
              </span>
              {member.name}
            </span>
          ))}
          {!activity.staff?.length && <p className="text-sm text-[var(--text-muted)]">{t('detail.noStaff')}</p>}
        </div>
      </section>
      <section className="activity-detail-section">
        <h2>{t('detail.notes')}</h2>
        <p className="activity-detail-notes">{activity.notes?.trim() || t('detail.noNotes')}</p>
      </section>
      {!!activity.contributions?.length && <ActivityContributionDetails entries={activity.contributions} />}
      <AnnualTargetCards year={Number(activity.date.slice(0, 4))} scope={{ activityId: activity.id }} />
    </>
  );
}
