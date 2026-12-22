export default function AdminKpiCard({
  icon: Icon,
  label,
  value,
  accent,
}: {
  icon: React.ElementType;
  label: string;
  value: number | string;
  accent?: string;
}) {
  return (
    <div className="min-w-0 rounded-xl border border-gray-100 bg-white p-3 shadow-sm sm:p-5 flex flex-col items-start sm:flex-row gap-3 sm:gap-4">
      <div
        className={`shrink-0 rounded-lg p-2.5 sm:p-3 ${accent || 'bg-viridian/10 text-viridian'}`}
      >
        <Icon className="h-5 w-5 sm:h-6 sm:w-6" />
      </div>
      <div className="min-w-0">
        <div className="text-xs font-medium text-gray-500 sm:text-sm">{label}</div>
        <div className="mt-0.5 text-xl font-bold text-gray-900 sm:text-2xl">{value}</div>
      </div>
    </div>
  );
}
