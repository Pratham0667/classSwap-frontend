import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { ShieldAlert } from "lucide-react";
import PageHeader from "../../components/layout/PageHeader.jsx";
import AlertBanner from "../../components/common/AlertBanner.jsx";
import EmptyState from "../../components/common/EmptyState.jsx";
import { TIMETABLE_PERIODS } from "../../constants/timetableDemoData.js";
import { toLocalDateKey } from "../../utils/dataHelpers.js";

export default function SuggestionsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const today = toLocalDateKey();
  const [date, setDate] = useState(searchParams.get("date") || today);
  const [period, setPeriod] = useState(searchParams.get("period") || "");

  function updateDate(value) {
    setDate(value);
    const next = new URLSearchParams(searchParams);
    if (value) next.set("date", value);
    else next.delete("date");
    setSearchParams(next, { replace: true });
  }

  function updatePeriod(value) {
    setPeriod(value);
    const next = new URLSearchParams(searchParams);
    if (value) next.set("period", value);
    else next.delete("period");
    setSearchParams(next, { replace: true });
  }

  return (
    <div className="min-h-full bg-slate-50">
      <div className="mx-auto w-full max-w-[1500px] p-4 sm:p-6 lg:p-8">
        <PageHeader
          title="Substitute Suggestions"
          description="Review the selected date and period while substitute recommendations remain a frontend preview."
        />

        <div className="mb-6 flex flex-wrap items-end gap-3 rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
          <label className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Date
            <input
              type="date"
              value={date}
              onChange={(event) => updateDate(event.target.value)}
              className="mt-1 block rounded-lg border border-slate-300 px-3 py-2 text-sm font-normal normal-case text-slate-800"
            />
          </label>
          <label className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Period
            <select
              value={period}
              onChange={(event) => updatePeriod(event.target.value)}
              className="mt-1 block w-36 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-normal normal-case text-slate-800"
            >
              <option value="">All periods</option>
              {TIMETABLE_PERIODS.map((item) => (
                <option key={item.number} value={item.number}>
                  Period {item.number}
                </option>
              ))}
            </select>
          </label>
        </div>

        <AlertBanner
          variant="info"
          title="Eligibility & constraint information"
          message="Recommendations are not calculated in this frontend demonstration. Timetable, room, and subject constraints remain visible for review."
          className="mb-6"
        />

        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-4">
            <h2 className="font-semibold text-slate-900">Recommendations</h2>
            <p className="mt-1 text-xs text-slate-500">
              Selected date: {date || "—"} · Period: {period || "All periods"}
            </p>
          </div>
          <EmptyState
            icon={ShieldAlert}
            title="No demo recommendations"
            description="This preview does not run a recommendation algorithm or assign a substitute."
          />
        </section>
      </div>
    </div>
  );
}
