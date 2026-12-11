import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { CheckCircle2, RefreshCw, ShieldAlert, Sparkles, UserCheck } from "lucide-react";
import PageHeader from "../../components/layout/PageHeader.jsx";
import AlertBanner from "../../components/common/AlertBanner.jsx";
import ConfirmModal from "../../components/common/ConfirmModal.jsx";
import EmptyState from "../../components/common/EmptyState.jsx";
import LoadingState from "../../components/common/LoadingState.jsx";
import StatusBadge from "../../components/common/StatusBadge.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { getSubstituteSuggestions, selectSubstituteSuggestion } from "../../services/requestService.js";
import { extractList, formatTimeRange } from "../../utils/dataHelpers.js";

function isConstraintValid(item) {
  if (item?.hard_constraints_passed === false || item?.constraints_valid === false || item?.eligible === false) {
    return false;
  }
  return true;
}

export default function SuggestionsPage() {
  const navigate = useNavigate();
  const { user, selectedDepartment } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const today = new Date().toISOString().slice(0, 10);

  const [date, setDate] = useState(searchParams.get("date") || today);
  const [absenceId, setAbsenceId] = useState(searchParams.get("absence_id") || "");
  const [period, setPeriod] = useState(searchParams.get("period") || "");
  const [suggestions, setSuggestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState(null);

  const [selectedCandidate, setSelectedCandidate] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [modalError, setModalError] = useState("");

  const canSelectOption = user?.role === "hod";
  const deptId = selectedDepartment?.id ?? selectedDepartment?.department_id ?? "";

  const loadSuggestions = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await getSubstituteSuggestions({
        date: date || undefined,
        absence_id: absenceId || undefined,
        period: period || undefined,
        department_id: deptId || undefined,
      });
      setSuggestions(extractList(data, ["suggestions", "recommendations", "candidates", "items", "data"]));
    } catch (err) {
      setSuggestions([]);
      setError(err.message || "Unable to load substitute recommendations from the backend.");
    } finally {
      setLoading(false);
    }
  }, [absenceId, date, deptId, period]);

  useEffect(() => {
    loadSuggestions();
  }, [loadSuggestions]);

  const sortedSuggestions = useMemo(() => {
    return [...suggestions].sort((a, b) => {
      const validA = isConstraintValid(a) ? 1 : 0;
      const validB = isConstraintValid(b) ? 1 : 0;
      if (validA !== validB) return validB - validA;
      const scoreA = Number(a.feasibility_score ?? a.score ?? 0);
      const scoreB = Number(b.feasibility_score ?? b.score ?? 0);
      return scoreB - scoreA;
    });
  }, [suggestions]);

  const topValidId = useMemo(() => {
    const firstValid = sortedSuggestions.find((item) => isConstraintValid(item));
    return firstValid ? firstValid.id ?? firstValid.recommendation_id : null;
  }, [sortedSuggestions]);

  async function handleConfirmSelection() {
    if (!selectedCandidate || submitting || !isConstraintValid(selectedCandidate)) return;
    const recommendationId = selectedCandidate.id ?? selectedCandidate.recommendation_id;
    setSubmitting(true);
    setModalError("");
    try {
      const result = await selectSubstituteSuggestion(recommendationId, {
        recommendation_id: recommendationId,
        absence_id: absenceId || selectedCandidate.absence_id || undefined,
      });
      setFeedback({
        variant: "success",
        title: "Substitute option submitted",
        message:
          result?.message ??
          `Option submitted with status: ${result?.status ?? "Pending faculty acceptance / HOD workflow"}.`,
      });
      setSelectedCandidate(null);
      await loadSuggestions();
    } catch (err) {
      setModalError(err.message || "Backend revalidation rejected this substitution option.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-full bg-slate-50">
      <div className="mx-auto w-full max-w-[1500px] p-4 sm:p-6 lg:p-8">
        <PageHeader
          title="Substitute Suggestions"
          description="Compare eligible substitute alternatives ranked by backend feasibility checks and hard constraints."
          action={
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => navigate("/inbox")}
                className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50"
              >
                Request Inbox
              </button>
              <button
                type="button"
                onClick={loadSuggestions}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50"
              >
                <RefreshCw size={16} aria-hidden="true" /> Refresh
              </button>
            </div>
          }
        />

        <div className="mb-6 flex flex-wrap items-end gap-3 rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
          <label className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Date
            <input
              type="date"
              value={date}
              onChange={(event) => {
                setDate(event.target.value);
                const next = new URLSearchParams(searchParams);
                if (event.target.value) next.set("date", event.target.value);
                else next.delete("date");
                setSearchParams(next, { replace: true });
              }}
              className="mt-1 block rounded-lg border border-slate-300 px-3 py-2 text-sm font-normal normal-case text-slate-800"
            />
          </label>
          <label className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Absence ID
            <input
              type="text"
              value={absenceId}
              onChange={(event) => setAbsenceId(event.target.value)}
              placeholder="Optional absence ID"
              className="mt-1 block w-44 rounded-lg border border-slate-300 px-3 py-2 text-sm font-normal normal-case text-slate-800"
            />
          </label>
          <label className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Period
            <select
              value={period}
              onChange={(event) => setPeriod(event.target.value)}
              className="mt-1 block w-36 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-normal normal-case text-slate-800"
            >
              <option value="">All periods</option>
              {[1, 2, 3, 4, 5, 6, 7, 8].map((p) => (
                <option key={p} value={p}>
                  Period {p}
                </option>
              ))}
            </select>
          </label>
        </div>

        <AlertBanner
          variant="info"
          title="Eligibility & constraint policy"
          message="Hard timetable, room, and subject constraints are validated before ranking. A high feasibility score never overrides an invalid assignment."
          className="mb-6"
        />

        {error && (
          <AlertBanner
            variant="warning"
            title="Recommendations unavailable"
            message={error}
            onRetry={loadSuggestions}
            className="mb-6"
          />
        )}
        {feedback && (
          <AlertBanner variant={feedback.variant} title={feedback.title} message={feedback.message} className="mb-6" />
        )}

        {loading ? (
          <LoadingState label="Evaluating substitute recommendations..." />
        ) : sortedSuggestions.length ? (
          <div className="space-y-6">
            <section className="grid grid-cols-1 gap-4 lg:grid-cols-2" aria-label="Candidate recommendations">
              {sortedSuggestions.map((item, index) => {
                const id = item.id ?? item.recommendation_id ?? index;
                const valid = isConstraintValid(item);
                const isTop = topValidId != null && String(id) === String(topValidId);

                return (
                  <article
                    key={id}
                    className={`rounded-xl border bg-white p-5 shadow-sm transition ${
                      isTop
                        ? "border-indigo-500 ring-1 ring-indigo-500"
                        : valid
                          ? "border-slate-200"
                          : "border-rose-200 bg-rose-50/20"
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="text-base font-semibold text-slate-900">
                            {item.candidate_faculty ?? item.faculty_name ?? "Candidate Faculty"}
                          </h2>
                          {isTop && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
                              <Sparkles size={12} aria-hidden="true" /> Top Ranked Valid Option
                            </span>
                          )}
                        </div>
                        <p className="mt-1 text-xs text-slate-500">
                          {item.subject_name ?? item.subject ?? "—"} · Section {item.section_name ?? item.section ?? "—"}
                        </p>
                      </div>
                      {item.feasibility_score != null || item.score != null ? (
                        <div className="rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-right">
                          <span className="block text-[10px] font-semibold uppercase text-blue-700">Score</span>
                          <span className="text-sm font-bold text-blue-900">
                            {item.feasibility_score ?? item.score}
                          </span>
                        </div>
                      ) : null}
                    </div>

                    <dl className="mt-4 grid grid-cols-2 gap-3 rounded-lg border border-slate-100 bg-slate-50 p-3 text-xs">
                      <div>
                        <dt className="text-slate-500">Proposed Slot</dt>
                        <dd className="mt-0.5 font-semibold text-slate-800">
                          {item.date ?? item.scheduled_date ?? date} · Period {item.period ?? item.period_number ?? "—"} (
                          {formatTimeRange(item)})
                        </dd>
                      </div>
                      <div>
                        <dt className="text-slate-500">Classroom &amp; Suitability</dt>
                        <dd className="mt-0.5 font-semibold text-slate-800">
                          {item.classroom ?? item.room ?? "—"}
                          {item.room_suitability ? ` (${item.room_suitability})` : ""}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-slate-500">Workload Impact</dt>
                        <dd className="mt-0.5 font-semibold text-slate-800">
                          {item.workload_impact ?? item.projected_hours ?? "—"}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-slate-500">Timetable Changes</dt>
                        <dd className="mt-0.5 font-semibold text-slate-800">
                          {item.timetable_changes_count ?? item.changes_count ?? "—"}
                        </dd>
                      </div>
                    </dl>

                    {(item.reasons || item.reason || item.explanation) && (
                      <div className="mt-3 text-xs text-slate-600">
                        <strong className="text-slate-800">Reasons: </strong>
                        {Array.isArray(item.reasons)
                          ? item.reasons.join(" · ")
                          : item.reason ?? item.explanation}
                      </div>
                    )}

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                      {valid ? (
                        <StatusBadge status="approved" label="Hard Constraints Passed" />
                      ) : (
                        <StatusBadge status="rejected" label={item.constraint_error ?? "Constraint Conflict"} />
                      )}

                      {canSelectOption && (
                        <button
                          type="button"
                          disabled={!valid || submitting}
                          onClick={() => {
                            setModalError("");
                            setSelectedCandidate(item);
                          }}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          <UserCheck size={14} aria-hidden="true" /> Select Option
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </section>

            <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
              <div className="border-b border-slate-100 px-5 py-4">
                <h2 className="font-semibold text-slate-900">Recommendation Comparison Table</h2>
                <p className="mt-1 text-xs text-slate-500">Side-by-side comparison of all alternatives</p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[820px] text-left text-sm">
                  <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                    <tr>
                      {[
                        "Candidate",
                        "Subject & Section",
                        "Date & Period",
                        "Classroom",
                        "Score",
                        "Workload",
                        "Changes",
                        "Eligibility",
                      ].map((h) => (
                        <th key={h} className="px-4 py-3">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {sortedSuggestions.map((item, idx) => {
                      const valid = isConstraintValid(item);
                      return (
                        <tr key={item.id ?? idx} className="hover:bg-slate-50">
                          <td className="px-4 py-3 font-medium text-slate-900">
                            {item.candidate_faculty ?? item.faculty_name ?? "—"}
                          </td>
                          <td className="px-4 py-3 text-slate-700">
                            {item.subject_name ?? item.subject ?? "—"} ({item.section_name ?? item.section ?? "—"})
                          </td>
                          <td className="px-4 py-3 text-slate-700">
                            {item.date ?? item.scheduled_date ?? date} · P{item.period ?? item.period_number ?? "—"}
                          </td>
                          <td className="px-4 py-3 text-slate-700">{item.classroom ?? item.room ?? "—"}</td>
                          <td className="px-4 py-3 font-semibold text-slate-900">
                            {item.feasibility_score ?? item.score ?? "—"}
                          </td>
                          <td className="px-4 py-3 text-slate-700">{item.workload_impact ?? "—"}</td>
                          <td className="px-4 py-3 text-slate-700">
                            {item.timetable_changes_count ?? item.changes_count ?? "—"}
                          </td>
                          <td className="px-4 py-3">
                            {valid ? (
                              <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                                <CheckCircle2 size={14} aria-hidden="true" /> Valid
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-xs font-semibold text-rose-700">
                                <ShieldAlert size={14} aria-hidden="true" /> Invalid
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        ) : (
          <EmptyState
            icon={ShieldAlert}
            title="No eligible faculty available"
            description="No valid substitute recommendations satisfy subject, timetable, and room constraints for this filter. Inform the HOD or adjust the query."
          />
        )}
      </div>

      <ConfirmModal
        open={Boolean(selectedCandidate)}
        title="Confirm substitute option selection"
        description="The backend will revalidate faculty availability and constraints before sending the request."
        confirmLabel="Confirm & Forward"
        submitting={submitting}
        error={modalError}
        onConfirm={handleConfirmSelection}
        onClose={() => !submitting && setSelectedCandidate(null)}
      >
        {selectedCandidate && (
          <dl className="grid grid-cols-1 gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs text-slate-500">Candidate</dt>
              <dd className="font-medium text-slate-900">
                {selectedCandidate.candidate_faculty ?? selectedCandidate.faculty_name}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Subject &amp; Section</dt>
              <dd className="font-medium text-slate-900">
                {selectedCandidate.subject_name ?? selectedCandidate.subject ?? "—"} ·{" "}
                {selectedCandidate.section_name ?? selectedCandidate.section ?? "—"}
              </dd>
            </div>
          </dl>
        )}
      </ConfirmModal>
    </div>
  );
}
