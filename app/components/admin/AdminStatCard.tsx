type AdminStatCardProps = {
  label: string;
  value: string;
  helper?: string;
};

export default function AdminStatCard({ label, value, helper }: AdminStatCardProps) {
  return (
    <article className="rounded-xl border border-slate-200 bg-white p-5">
      <p className="text-xs text-slate-500">{label}</p>
      <p className="mt-2 text-2xl font-semibold tracking-[-0.01em] text-slate-900">{value}</p>
      {helper ? <p className="mt-1 text-xs text-slate-400">{helper}</p> : null}
    </article>
  );
}
