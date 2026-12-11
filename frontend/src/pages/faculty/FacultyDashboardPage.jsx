import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  AlertTriangle,
  Bell,
  CalendarClock,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  Clock3,
  FileWarning,
  GraduationCap,
  Inbox,
  RefreshCw,
} from "lucide-react";
import PageHeader from "../../components/layout/PageHeader.jsx";
import LoadingState from "../../components/common/LoadingState.jsx";
import EmptyState from "../../components/common/EmptyState.jsx";
import AlertBanner from "../../components/common/AlertBanner.jsx";
import StatusBadge from "../../components/common/StatusBadge.jsx";
import ConfirmModal from "../../components/common/ConfirmModal.jsx";
import MetricCard from "../../components/dashboard/MetricCard.jsx";
import TimetableView from "../../components/timetable/TimetableView.jsx";
import {
  getFacultyCompensation,
  getFacultyDashboard,
  getFacultyMissedHours,
  getFacultyTimetable,
} from "../../services/facultyService.js";
import {
  acceptSubstitutionRequest,
  declineSubstitutionRequest,
  getSubstitutionRequests,
} from "../../services/requestService.js";
import { getNotifications, markNotificationRead } from "../../services/notificationService.js";
import { extractList, firstDateValue, formatTimeRange, metricValue } from "../../utils/dataHelpers.js";

function notificationRoute(item) {
  if (item?.link) return item.link;
  const type = String(item?.type ?? item?.category ?? "").toLowerCase();
  if (type.includes("request") || type.includes("substitution")) return "/inbox";
  if (type.includes("comp")) return "/faculty/compensation";
  if (type.includes("absence") || type.includes("affected")) return "/faculty/affected-classes";
  if (type.includes("timetable") || type.includes("adjustment")) {
    const date = firstDateValue(item);
    return date ? `/timetable?date=${encodeURIComponent(date)}` : "/timetable";
  }
  return "/notifications";
}

export default function FacultyDashboardPage() {
  const navigate = useNavigate();
  const today = new Date().toISOString().slice(0, 10);

  const [date, setDate] = useState(today);
  const [view, setView] = useState("day");
  const [dashboard, setDashboard] = useState(null);
  const [timetable, setTimetable] = useState([]);
  const [requests, setRequests] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [missedHours, setMissedHours] = useState(null);
  const [compensation, setCompensation] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionFeedback, setActionFeedback] = useState(null);
  const [modalState, setModalState] = useState({ open: false, mode: null, request: null });
  const [submittingAction, setSubmittingAction] = useState(false);
  const [modalError, setModalError] = useState("");

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    const results = await Promise.allSettled([
      getFacultyDashboard({ date }),
      getFacultyTimetable({ date, view }),
      getSubstitutionRequests({ status: "pending" }),
      getNotifications({ limit: 6 }),
      getFacultyMissedHours(),
      getFacultyCompensation(),
    ]);

    const [dashRes, ttRes, reqRes, notifRes, missedRes, compRes] = results;
    const failures = results.filter((result) => result.status === "rejected");

    if (failures.length === results.length) {
      setError(failures[0].reason?.message || "Faculty dashboard data could not be loaded.");
    } else if (failures.length) {
      setError("Some dashboard sections could not be loaded. Available backend data is shown below.");
    }

    if (dashRes.status === "fulfilled") setDashboard(dashRes.value);
    if (ttRes.status === "fulfilled") {
      setTimetable(extractList(ttRes.value, ["entries", "timetable", "classes", "data"]));
    }
    if (reqRes.status === "fulfilled") {
      setRequests(extractList(reqRes.value, ["requests", "items", "data"]));
    }
    if (notifRes.status === "fulfilled") {
      setNotifications(extractList(notifRes.value, ["notifications", "items", "data"]));
    }
    if (missedRes.status === "fulfilled") setMissedHours(missedRes.value);
    if (compRes.status === "fulfilled") setCompensation(compRes.value);

    setLoading(false);
  }, [date, view]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleConfirmRequestAction(reason) {
    const { mode, request } = modalState;
    if (!request || submittingAction) return;

    const requestId = request.id ?? request.request_id;
    setSubmittingAction(true);
    setModalError("");
    try {
      if (mode === "accept") {
        await acceptSubstitutionRequest(requestId);
        setActionFeedback({
          variant: "success",
          title: "Substitution request accepted",
          message: `You accepted ${request.subject_name ?? request.subject ?? "the substitution request"}.`,
        });
      } else {
        await declineSubstitutionRequest(requestId, { reason });
        setActionFeedback({
          variant: "info",
          title: "Substitution request declined",
          message: "Your decline reason has been recorded for HOD review.",
        });
      }
      setModalState({ open: false, mode: null, request: null });
      await loadData();
    } catch (err) {
      setModalError(err.message || "Unable to submit request response.");
    } finally {
      setSubmittingAction(false);
    }
  }

  async function handleNotificationClick(item) {
    const id = item.id ?? item.notification_id;
    if (id && !item.is_read && !item.read) {
      try {
        await markNotificationRead(id);
      } catch {
        // Navigation still proceeds even if read-receipt call fails.
      }
    }
    navigate(notificationRoute(item));
  }

  const cards = [
    {
      label: "Today's Classes",
      value: metricValue(dashboard, ["today_classes", "todays_classes", "classes_today_count"]),
      icon: CalendarDays,
      tone: "blue",
      onClick: () => navigate("/timetable"),
    },
    {
      label: "Pending Requests",
      value: metricValue(dashboard, ["pending_requests", "pending_substitution_requests"]),
      icon: Clock3,
      tone: "amber",
      onClick: () => navigate("/inbox?status=pending"),
    },
    {
      label: "Accepted Requests",
      value: metricValue(dashboard, ["accepted_requests", "accepted_substitution_requests"]),
      icon: CheckCircle2,
      tone: "green",
      onClick: () => navigate("/inbox?status=accepted"),
    },
    {
      label: "Missed Hours",
      value: metricValue(missedHours ?? dashboard, ["pending_missed_hours", "total_missed_hours", "missed_hours"]),
      suffix: " hrs",
      icon: CalendarClock,
      tone: "red",
      onClick: () => navigate("/faculty/compensation"),
    },
    {
      label: "Pending Compensation",
      value: metricValue(compensation ?? dashboard, ["pending_compensation_hours", "pending_compensation"]),
      suffix: " hrs",
      icon: GraduationCap,
      tone: "indigo",
      onClick: () => navigate("/faculty/compensation"),
    },
  ];

  const totalMissed = metricValue(missedHours ?? dashboard, ["total_missed_hours", "missed_hours"]);
  const pendingMissed = metricValue(missedHours ?? dashboard, ["pending_missed_hours", "outstanding_missed_hours"]);
  const compensatedHrs = metricValue(compensation ?? missedHours ?? dashboard, ["compensated_hours", "completed_compensation_hours"]);
  const pendingCompHrs = metricValue(compensation ?? dashboard, ["pending_compensation_hours", "pending_compensation"]);

  return (
    <div className="min-h-full bg-slate-50">
      <div className="mx-auto w-full max-w-[1500px] p-4 sm:p-6 lg:p-8">
        <PageHeader
          title="Faculty Dashboard"
          description="Personal timetable, absence submissions, substitution requests, and compensation tracking"
          action={
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => navigate("/absence")}
                className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-3.5 py-2 text-sm font-medium text-white shadow-sm hover:bg-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
              >
                <FileWarning size={16} aria-hidden="true" /> Submit Absence
              </button>
              <button
                type="button"
                onClick={() => navigate("/absence/emergency")}
                className="inline-flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2 text-sm font-medium text-rose-700 hover:bg-rose-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
              >
                <AlertTriangle size={16} aria-hidden="true" /> Emergency Absence
              </button>
              <button
                type="button"
                onClick={loadData}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
              >
                <RefreshCw size={16} aria-hidden="true" /> Refresh
              </button>
            </div>
          }
        />

        {error && (
          <AlertBanner variant="warning" title="Data availability" message={error} className="mb-6" />
        )}

        {actionFeedback && (
          <AlertBanner
            variant={actionFeedback.variant}
            title={actionFeedback.title}
            message={actionFeedback.message}
            className="mb-6"
          />
        )}

        {loading ? (
          <LoadingState label="Loading faculty overview..." />
        ) : (
          <>
            <section
              className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5"
              aria-label="Faculty overview"
            >
              {cards.map((card) => (
                <MetricCard key={card.label} {...card} />
              ))}
            </section>

            <div className="mt-6">
              <TimetableView
                title="My Personal Timetable"
                subtitle="Authorised personal schedule with approved date-specific adjustments highlighted"
                entries={timetable}
                date={date}
                onDateChange={setDate}
                view={view}
                onViewChange={setView}
                showFaculty={false}
                emptyTitle="No classes scheduled"
                emptyDescription="No timetable entries were returned for your account on this date."
              />
            </div>

            <section className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1.25fr)_minmax(320px,.75fr)]">
              <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-5 py-4">
                  <div>
                    <h2 className="font-semibold text-slate-900">Incoming Substitution Requests</h2>
                    <p className="mt-1 text-xs text-slate-500">
                      Accept or decline substitution invitations assigned to you
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate("/inbox")}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-700 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                  >
                    Manage all requests <ChevronRight size={14} aria-hidden="true" />
                  </button>
                </div>

                {requests.length ? (
                  <div className="divide-y divide-slate-100">
                    {requests.slice(0, 5).map((request, index) => {
                      const reqId = request.id ?? request.request_id ?? index;
                      const status = String(request.status ?? "pending").toLowerCase();
                      const isPending = status === "pending";
                      return (
                        <div key={reqId} className="flex flex-col justify-between gap-4 px-5 py-4 sm:flex-row sm:items-center">
                          <div className="min-w-0 space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-semibold text-slate-900">
                                {request.subject_name ?? request.subject ?? "Substitution Request"}
                              </span>
                              <StatusBadge status={status} />
                            </div>
                            <p className="text-xs text-slate-600">
                              Scheduled: <strong>{request.scheduled_date ?? request.date ?? "—"}</strong> · Period{" "}
                              {request.period ?? request.period_number ?? "—"} ({formatTimeRange(request)})
                            </p>
                            <p className="text-xs text-slate-500">
                              Section {request.section_name ?? request.section ?? "—"} · Room{" "}
                              {request.classroom ?? request.room ?? "—"}
                              {request.request_date ? ` · Requested ${request.request_date}` : ""}
                            </p>
                            {request.instructions && (
                              <p className="text-xs text-slate-600">{request.instructions}</p>
                            )}
                          </div>
                          {isPending && (
                            <div className="flex shrink-0 items-center gap-2">
                              <button
                                type="button"
                                disabled={submittingAction}
                                onClick={() => {
                                  setModalError("");
                                  setModalState({ open: true, mode: "accept", request });
                                }}
                                className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:opacity-50"
                              >
                                Accept
                              </button>
                              <button
                                type="button"
                                disabled={submittingAction}
                                onClick={() => {
                                  setModalError("");
                                  setModalState({ open: true, mode: "decline", request });
                                }}
                                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:opacity-50"
                              >
                                Decline
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="p-5">
                    <EmptyState
                      title="No pending substitution requests"
                      description="Incoming substitution requests will appear here when assigned."
                    />
                  </div>
                )}
              </div>

              <div className="space-y-6">
                <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="font-semibold text-slate-900">Missed Hours &amp; Compensation</h2>
                    <button
                      type="button"
                      onClick={() => navigate("/faculty/compensation")}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-700 hover:underline"
                    >
                      Details <ChevronRight size={14} aria-hidden="true" />
                    </button>
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    Missed classes stay pending until compensation completion is verified.
                  </p>
                  <div className="mt-4 grid grid-cols-2 gap-3">
                    {[
                      ["Total missed hrs", totalMissed],
                      ["Pending missed hrs", pendingMissed],
                      ["Compensated hrs", compensatedHrs],
                      ["Pending comp. hrs", pendingCompHrs],
                    ].map(([label, value]) => (
                      <div key={label} className="rounded-lg border border-slate-100 bg-slate-50 p-3">
                        <p className="text-xs text-slate-500">{label}</p>
                        <p className="mt-1 text-lg font-bold text-slate-900">
                          {value == null ? "—" : Number(value).toLocaleString()}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
                  <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
                    <div className="flex items-center gap-2">
                      <Bell size={18} className="text-indigo-600" aria-hidden="true" />
                      <h2 className="font-semibold text-slate-900">Recent Notifications</h2>
                    </div>
                    <button
                      type="button"
                      onClick={() => navigate("/notifications")}
                      className="text-xs font-semibold text-indigo-700 hover:underline"
                    >
                      View all
                    </button>
                  </div>
                  {notifications.length ? (
                    <div className="divide-y divide-slate-100">
                      {notifications.slice(0, 5).map((item, index) => {
                        const unread = item.is_read === false || item.read === false;
                        return (
                          <button
                            key={item.id ?? index}
                            type="button"
                            onClick={() => handleNotificationClick(item)}
                            className={`flex w-full items-start gap-3 px-5 py-3.5 text-left hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-indigo-500 ${
                              unread ? "bg-indigo-50/40" : ""
                            }`}
                          >
                            <Inbox size={16} className="mt-0.5 shrink-0 text-slate-400" aria-hidden="true" />
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-2">
                                <span className="truncate text-sm font-medium text-slate-800">
                                  {item.title ?? item.message ?? "Notification"}
                                </span>
                                {unread && (
                                  <span className="rounded bg-indigo-100 px-1.5 py-0.5 text-[10px] font-bold uppercase text-indigo-700">
                                    Unread
                                  </span>
                                )}
                              </div>
                              {item.description && (
                                <p className="mt-0.5 truncate text-xs text-slate-500">{item.description}</p>
                              )}
                            </div>
                            <ChevronRight size={16} className="mt-0.5 shrink-0 text-slate-300" aria-hidden="true" />
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="p-5">
                      <EmptyState
                        title="No notifications"
                        description="Updates about requests, timetable adjustments, and compensation will appear here."
                      />
                    </div>
                  )}
                </div>
              </div>
            </section>
          </>
        )}
      </div>

      <ConfirmModal
        open={modalState.open}
        title={modalState.mode === "accept" ? "Accept substitution request?" : "Decline substitution request"}
        description={
          modalState.request
            ? `${modalState.request.subject_name ?? modalState.request.subject ?? "Class"} · ${
                modalState.request.scheduled_date ?? modalState.request.date ?? ""
              } · Period ${modalState.request.period ?? modalState.request.period_number ?? "—"}`
            : ""
        }
        confirmLabel={modalState.mode === "accept" ? "Confirm Accept" : "Submit Decline"}
        confirmVariant={modalState.mode === "decline" ? "danger" : "primary"}
        requireReason={modalState.mode === "decline"}
        reasonLabel="Reason for declining (visible to HOD)"
        reasonPlaceholder="Provide a brief reason for declining this substitution..."
        submitting={submittingAction}
        error={modalError}
        onConfirm={handleConfirmRequestAction}
        onClose={() => !submittingAction && setModalState({ open: false, mode: null, request: null })}
      />
    </div>
  );
}
