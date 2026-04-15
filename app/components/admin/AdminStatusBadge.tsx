type AdminStatusBadgeProps = {
  visible: boolean;
};

export default function AdminStatusBadge({ visible }: AdminStatusBadgeProps) {
  return (
    <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${visible ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"}`}>
      {visible ? "노출중" : "숨김"}
    </span>
  );
}
