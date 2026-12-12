import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  AlertTriangle,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  Clock3,
  GraduationCap,
  RefreshCw,
  Sparkles,
  Users,
  XCircle,
} from "lucide-react";
import PageHeader from "../../components/layout/PageHeader.jsx";
import AlertBanner from "../../components/common/AlertBanner.jsx";
import ConfirmModal from "../../components/common/ConfirmModal.jsx";
import EmptyState from "../../components/common/EmptyState.jsx";
import LoadingState from "../../components/common/LoadingState.jsx";
import StatusBadge from "../../components/common/StatusBadge.jsx";
import MetricCard from "../../components/dashboard/MetricCard.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import {
  getHodAbsences,
  getHodAlerts,
  getHodDashboard,
  getHodWorkload,
} from "../../services/hodService.js";
import {
  approveSubstitutionRequest,
  getSubstitutionRequests,
  rejectSubstitutionRequest,
} from "../../services/requestService.js";
import { extractList, firstDateValue, formatTimeRange, metricValue } from "../../utils/dataHelpers.js";

export default function HodDashboardPage() {
  const navigate = useNavigate();
  const { selectedDepartment } = useAuth();
  const today = new Date().toISOString().slice(0, 10);

  const [date, setDate] = useState(today);
  const [dashboard, setDashboard] = useState(null);
  const [absences, setAbsences] = useState([]);
  const [requests, setRequests] = useState([]);
  const [workload, setWorkload] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState(null);

  const [modalState, setModalState] = useState({ open: false, mode: null, request: null });
  const [submitting, setSubmitting] = useState(false);
  const [modalError, setModalError] = useState("");

  const deptId = selectedDepartment?.id ?? selectedDepartment?.department_id ?? "";

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    const params = { date, department_id: deptId || undefined };
    const results = await Promise.allSettled([
      getHodDashboard(params),
      getHodAbsences(params),
      getSubstitutionRequests(params),
      getHodWorkload(params),
      getHodAlerts(params),
    ]);

    const [dashRes, absRes, reqRes, workRes, alertRes] = results;
    const failures = results.filter((item) => item.status === "rejected");

    if (failures.length === results.length) {
      setError(failures[0].reason?.message || "HOD dashboard data could not be loaded.");
    } else if (failures.length) {
      setError("Some department sections could not be loaded. Available backend data is shown below.");
    }

    if (dashRes.status === "fulfilled") setDashboard(dashRes.value);
    if (absRes.status === "fulfilled") setAbsences(extractList(absRes.value, ["absences", "items", "data"]));
    if (reqRes.status === "fulfilled") setRequests(extractList(reqRes.value, ["requests", "items", "data"]));
    if (workRes.status === "fulfilled") setWorkload(extractList(workRes.value, ["workload", "faculty", "items", "data"]));
    if (alertRes.status === "fulfilled") setAlerts(extractList(alertRes.value, ["alerts", "items", "data"]));

    setLoading(false);
  }, [date, deptId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleConfirmDecision(reason) {
    const { mode, request } = modalState;
    if (!request || submitting) return;
    const requestId = request.id ?? request.request_id;
    setSubmitting(true);
    setModalError("");
    try {
      if (mode === "approve") {
        await approveSubstitutionRequest(requestId);
        setFeedback({
          variant: "success",
          title: "Substitution approved",
          message: "Date-specific timetable override has been approved.",
        });
      } else {
        await rejectSubstitutionRequest(requestId, { reason });
        setFeedback({
          variant: "info",
          title: "Substitution rejected",
          message: "The request was rejected; you can choose another eligible substitute.",
        });
      }
      setModalState({ open: false, mode: null, request: null });
      await loadData();
    } catch (err) {
      setModalError(err.message || "Unable to complete approval decision.");
    } finally {
      setSubmitting(false);
    }
  }

  const cards = [
    {
      label: "Department Faculty",
      value: metricValue(dashboard, ["total_faculty", "faculty_count"]),
      icon: Users,
      tone: "indigo",
      onClick: () => navigate("/timetable"),
    },
    {
      label: "Today's Absences",
      value: metricValue(dashboard, ["today_absences", "absence_count"]),
      icon: CalendarDays,
      tone: "amber",
      onClick: () => navigate("/suggestions"),
    },
    {
      label: "Pending Approvals",
      value: metricValue(dashboard, ["pending_approvals", "accepted_awaiting_approval", "pending_requests"]),
      icon: Clock3,
      tone: "blue",
      onClick: () => navigate("/inbox?status=accepted"),
    },
    {
      label: "Declined Requests",
      value: metricValue(dashboard, ["declined_requests", "declined_count"]),
      icon: XCircle,
      tone: "red",
      onClick: () => navigate("/inbox?status=declined"),
    },
    {
      label: "Pending Compensation",
      value: metricValue(dashboard, ["pending_compensation_hours", "pending_compensation"]),
      suffix: " hrs",
      icon: GraduationCap,
      tone: "green",
      onClick: () => navigate("/reports"),
    },
  ];

  return (
    <div className="min-h-full bg-slate-50">
      <div className="mx-auto w-full max-w-[1500px] p-4 sm:p-6 lg:p-8">
        <PageHeader
          title="HOD Dashboard"
          description={
            selectedDepartment?.name ?? selectedDepartment?.department_name
              ? `Department timetable, substitute recommendations, and approvals for ${selectedDepartment.name ?? selectedDepartment.department_name}`
              : "Department-level timetable, faculty absences, substitute recommendations, and request approvals"
          }
          action={
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => navigate("/suggestions")}
                className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-3.5 py-2 text-sm font-medium text-white shadow-sm hover:bg-indigo-700"
              >
                <Sparkles size={16} aria-hidden="true" /> Substitute Suggestions
              </button>
              <button
                type="button"
                onClick={loadData}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50"
              >
                <RefreshCw size={16} aria-hidden="true" /> Refresh
              </button>
            </div>
          }
        />

        <div className="mb-6 flex flex-wrap items-end justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
          <label className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Date
            <input
              type="date"
              value={date}
              onChange={(event) => setDate(event.target.value)}
              className="mt-1 block rounded-lg border border-slate-300 px-3 py-2 text-sm font-normal normal-case text-slate-800"
            />
          </label>
          <button
            type="button"
            onClick={() => navigate("/department/select")}
            className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-50"
          >
            Switch authorised department
          </button>
        </div>

        {error && (
          <AlertBanner variant="warning" title="Data availability" message={error} onRetry={loadData} className="mb-6" />
        )}
        {feedback && (
          <AlertBanner variant={feedback.variant} title={feedback.title} message={feedback.message} className="mb-6" />
        )}

        {loading ? (
          <LoadingState label="Loading department overview..." />
        ) : (
          <>
            <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5" aria-label="Department overview">
              {cards.map((card) => (
                <MetricCard key={card.label} {...card} />
              ))}
            </section>

            <section className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-2">
              <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
                  <div>
                    <h2 className="font-semibold text-slate-900">Department Faculty Absences</h2>
                    <p className="mt-1 text-xs text-slate-500">Review regular and emergency absences and find substitutes</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate("/suggestions")}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-700 hover:underline"
                  >
                    All suggestions <ChevronRight size={14} aria-hidden="true" />
                  </button>
                </div>
                {absences.length ? (
                  <div className="divide-y divide-slate-100">
                    {absences.slice(0, 6).map((absence, index) => {
                      const absId = absence.id ?? absence.absence_id ?? index;
                      const absDate = firstDateValue(absence) || date;
                      return (
                        <div key={absId} className="flex flex-col justify-between gap-3 px-5 py-4 sm:flex-row sm:items-center">
                          <div className="space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-semibold text-slate-900">
                                {absence.faculty_name ?? absence.faculty ?? "Faculty Member"}
                              </span>
                              <StatusBadge
                                status={absence.is_emergency || absence.type === "emergency" ? "emergency" : absence.status ?? "pending"}
                              />
                            </div>
                            <p className="text-xs text-slate-600">
                              {absDate} · {absence.duration ?? formatTimeRange(absence)}
                              {absence.affected_count != null ? ` · ${absence.affected_count} affected class(es)` : ""}
                            </p>
                            {absence.reason && <p className="text-xs text-slate-500">{absence.reason}</p>}
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              navigate(`/suggestions?absence_id=${encodeURIComponent(absId)}&date=${encodeURIComponent(absDate)}`)
                            }
                            className="shrink-0 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
                          >
                            Review Suggestions
                          </button>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="p-5">
                    <EmptyState
                      title="No faculty absences"
                      description="No regular or emergency absences were returned for the selected date."
                    />
                  </div>
                )}
              </div>

              <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
                  <div>
                    <h2 className="font-semibold text-slate-900">Requests &amp; Approvals</h2>
                    <p className="mt-1 text-xs text-slate-500">
                      Faculty acceptance does not finalize a change until HOD approval
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate("/inbox")}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-700 hover:underline"
                  >
                    Open inbox <ChevronRight size={14} aria-hidden="true" />
                  </button>
                </div>
                {requests.length ? (
                  <div className="divide-y divide-slate-100">
                    {requests.slice(0, 6).map((request, index) => {
                      const reqId = request.id ?? request.request_id ?? index;
                      const status = String(request.status ?? "pending").toLowerCase();
                      const canApprove = status === "accepted" || status === "awaiting_approval";
                      const isDeclined = status === "declined";
                      return (
                        <div key={reqId} className="flex flex-col justify-between gap-3 px-5 py-4 sm:flex-row sm:items-center">
                          <div className="space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-semibold text-slate-900">
                                {request.subject_name ?? request.subject ?? "Substitution Request"}
                              </span>
                              <StatusBadge status={status} />
                            </div>
                            <p className="text-xs text-slate-600">
                              {request.scheduled_date ?? request.date ?? "—"} · Period {request.period ?? request.period_number ?? "—"} · Section{" "}
                              {request.section_name ?? request.section ?? "—"}
                            </p>
                            {request.candidate_faculty && (
                              <p className="text-xs text-slate-500">Candidate: {request.candidate_faculty}</p>
                            )}
                            {request.decline_reason && (
                              <p className="text-xs text-rose-700">Decline reason: {request.decline_reason}</p>
                            )}
                          </div>
                          <div className="flex shrink-0 flex-wrap gap-2">
                            {canApprove && (
                              <>
                                <button
                                  type="button"
                                  disabled={submitting}
                                  onClick={() => {
                                    setModalError("");
                                    setModalState({ open: true, mode: "approve", request });
                                  }}
                                  className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                                >
                                  Approve
                                </button>
                                <button
                                  type="button"
                                  disabled={submitting}
                                  onClick={() => {
                                    setModalError("");
                                    setModalState({ open: true, mode: "reject", request });
                                  }}
                                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                                >
                                  Reject
                                </button>
                              </>
                            )}
                            {isDeclined && (
                              <button
                                type="button"
                                onClick={() => navigate(`/suggestions?date=${encodeURIComponent(request.scheduled_date ?? date)}`)}
                                className="rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
                              >
                                Select Alternative
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="p-5">
                    <EmptyState
                      title="No substitution requests"
                      description="Department substitution requests and faculty responses will appear here."
                    />
                  </div>
                )}
              </div>
            </section>

            <section className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-2">
              <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                <div className="border-b border-slate-100 px-5 py-4">
                  <h2 className="font-semibold text-slate-900">Faculty Workload &amp; Compensation</h2>
                  <p className="mt-1 text-xs text-slate-500">
                    Missed hours remain pending until compensation completion is verified
                  </p>
                </div>
                {workload.length ? (
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[540px] text-left text-sm">
                      <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                        <tr>
                          {["Faculty", "Assigned Hrs", "Missed Hrs", "Pending Comp.", "Compensated"].map((h) => (
                            <th key={h} className="px-4 py-3">
                              {h}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {workload.map((row, idx) => (
                          <tr key={row.id ?? idx} className="hover:bg-slate-50">
                            <td className="px-4 py-3 font-medium text-slate-900">{row.faculty_name ?? row.name ?? "—"}</td>
                            <td className="px-4 py-3">{row.assigned_hours ?? row.weekly_hours ?? "—"}</td>
                            <td className="px-4 py-3">{row.missed_hours ?? "—"}</td>
                            <td className="px-4 py-3">{row.pending_compensation_hours ?? "—"}</td>
                            <td className="px-4 py-3">{row.compensated_hours ?? "—"}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="p-5">
                    <EmptyState
                      title="No workload records"
                      description="Department faculty workload and compensation metrics will appear here."
                    />
                  </div>
                )}
              </div>

              <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
                <div className="border-b border-slate-100 px-5 py-4">
                  <h2 className="font-semibold text-slate-900">Department Operational Alerts</h2>
                </div>
                {alerts.length ? (
                  <div className="divide-y divide-slate-100">
                    {alerts.slice(0, 6).map((alert, index) => {
                      const severity = String(alert.severity ?? "info").toLowerCase();
                      return (
                        <button
                          key={alert.id ?? index}
                          type="button"
                          onClick={() => navigate(alert.link ?? "/inbox")}
                          className="flex w-full items-start gap-3 px-5 py-4 text-left hover:bg-slate-50"
                        >
                          {severity === "critical" ? (
                            <XCircle className="mt-0.5 text-rose-600" size={18} aria-hidden="true" />
                          ) : severity === "warning" ? (
                            <AlertTriangle className="mt-0.5 text-amber-600" size={18} aria-hidden="true" />
                          ) : (
                            <CheckCircle2 className="mt-0.5 text-blue-600" size={18} aria-hidden="true" />
                          )}
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-medium text-slate-800">{alert.title ?? alert.message ?? "Department alert"}</p>
                            {alert.description && <p className="mt-1 text-xs text-slate-500">{alert.description}</p>}
                          </div>
                          <ChevronRight className="mt-1 shrink-0 text-slate-300" size={16} aria-hidden="true" />
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="p-5">
                    <EmptyState title="No department alerts" description="No active alerts were returned for your department." />
                  </div>
                )}
              </div>
            </section>
          </>
        )}
      </div>

      <ConfirmModal
        open={modalState.open}
        title={modalState.mode === "approve" ? "Approve substitution request?" : "Reject substitution request"}
        description={
          modalState.request
            ? `${modalState.request.subject_name ?? modalState.request.subject ?? "Class"} · ${
                modalState.request.scheduled_date ?? modalState.request.date ?? ""
              }`
            : ""
        }
        confirmLabel={modalState.mode === "approve" ? "Confirm Approval" : "Submit Rejection"}
        confirmVariant={modalState.mode === "reject" ? "danger" : "primary"}
        requireReason={modalState.mode === "reject"}
        reasonLabel="Rejection reason"
        reasonPlaceholder="Provide a reason for rejecting this substitution request..."
        submitting={submitting}
        error={modalError}
        onConfirm={handleConfirmDecision}
        onClose={() => !submitting && setModalState({ open: false, mode: null, request: null })}
      />
    </div>
  );
}
