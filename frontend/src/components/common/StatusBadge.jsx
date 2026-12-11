const styles = { pending: "bg-amber-100 text-amber-800", approved: "bg-emerald-100 text-emerald-800", rejected: "bg-rose-100 text-rose-800", cancelled: "bg-slate-100 text-slate-700" };
export default function StatusBadge({ status = "pending" }) {
  const normalized = status.toLowerCase();
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${styles[normalized] ?? "bg-slate-100 text-slate-700"}`}>{status}</span>;
}
