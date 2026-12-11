export default function EmptyState({ title = "Nothing to show", description = "There is no data available." }) {
  return <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center"><h2 className="font-semibold text-slate-800">{title}</h2><p className="mt-1 text-sm text-slate-500">{description}</p></div>;
}
