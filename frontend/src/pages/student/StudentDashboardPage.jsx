import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Bell,
  BookOpen,
  CalendarCheck2,
  CalendarDays,
  ChevronRight,
  Clock3,
  MapPin,
  RefreshCw,
  UserRound,
} from "lucide-react";
import PageHeader from "../../components/layout/PageHeader.jsx";
import AlertBanner from "../../components/common/AlertBanner.jsx";
import EmptyState from "../../components/common/EmptyState.jsx";
import LoadingState from "../../components/common/LoadingState.jsx";
import StatusBadge from "../../components/common/StatusBadge.jsx";
import MetricCard from "../../components/dashboard/MetricCard.jsx";
import TimetableView from "../../components/timetable/TimetableView.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { getNotifications, markNotificationRead } from "../../services/notificationService.js";
import { getStudentDashboard, getStudentTimetable, getStudentTimetableChanges } from "../../services/studentService.js";
import { extractList, firstDateValue, formatTimeRange, isApprovedAdjustment, metricValue } from "../../utils/dataHelpers.js";

function isVisibleToStudent(entry) {
  const status = String(entry?.adjustment_status ?? entry?.status ?? "").toLowerCase();
  return !["pending", "unapproved", "recommended", "draft"].includes(status) || entry?.is_master;
}

function studentNotificationRoute(item) {
  if (item?.link) return item.link;
  const date = firstDateValue(item);
  return date ? `/student/changes?date=${encodeURIComponent(date)}` : "/student/changes";
}

export default function StudentDashboardPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const today = new Date().toISOString().slice(0, 10);

  const [date, setDate] = useState(today);
  const [view, setView] = useState("day");
  const [dashboard, setDashboard] = useState(null);
  const [timetable, setTimetable] = useState([]);
  const [changes, setChanges] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    const results = await Promise.allSettled([
      getStudentDashboard({ date }),
      getStudentTimetable({ date, view }),
      getStudentTimetableChanges({ date }),
      getNotifications({ limit: 6 }),
    ]);

    const [dashRes, ttRes, changesRes, notifRes] = results;
    const failures = results.filter((result) => result.status === "rejected");

    if (failures.length === results.length) {
      setError(failures[0].reason?.message || "Student dashboard data could not be loaded.");
    } else if (failures.length) {
      setError("Some timetable or notification sections could not be loaded. Available backend data is shown below.");
    }

    if (dashRes.status === "fulfilled") setDashboard(dashRes.value);
    if (ttRes.status === "fulfilled") {
      setTimetable(extractList(ttRes.value, ["entries", "timetable", "classes", "data"]));
    }
    if (changesRes.status === "fulfilled") {
      setChanges(extractList(changesRes.value, ["changes", "adjustments", "entries", "data"]));
    }
    if (notifRes.status === "fulfilled") {
      setNotifications(extractList(notifRes.value, ["notifications", "items", "data"]));
    }
    setLoading(false);
  }, [date, view]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const approvedTimetable = useMemo(
    () => timetable.filter((entry) => isVisibleToStudent(entry)),
    [timetable],
  );

  const approvedChanges = useMemo(
    () => changes.filter((entry) => isApprovedAdjustment(entry) || String(entry.status ?? "").toLowerCase() === "approved"),
    [changes],
  );

  async function handleNotificationClick(item) {
    const id = item.id ?? item.notification_id;
    if (id && !item.is_read && !item.read) {
      try {
        await markNotificationRead(id);
      } catch {
        // Proceed to timetable view even if marking read fails.
      }
    }
    navigate(studentNotificationRoute(item));
  }

  const nextClass = dashboard?.next_class ?? dashboard?.upcoming_class ?? null;
  const nextClassValue =
    typeof nextClass === "string"
      ? nextClass
      : nextClass?.subject_name ?? nextClass?.subject ?? metricValue(dashboard, ["next_class_subject"]);
  const nextClassSubtext =
    typeof nextClass === "object" && nextClass
      ? `Period ${nextClass.period ?? nextClass.period_number ?? "—"} · ${formatTimeRange(nextClass)}`
      : "";

  const studentContext = [
    dashboard?.department_name ?? user?.department_name ?? user?.department,
    dashboard?.year ? `Year ${dashboard.year}` : user?.year ? `Year ${user.year}` : null,
    dashboard?.semester ? `Sem ${dashboard.semester}` : user?.semester ? `Sem ${user.semester}` : null,
    dashboard?.section_name ?? dashboard?.section ?? user?.section_name ?? user?.section
      ? `Section ${dashboard?.section_name ?? dashboard?.section ?? user?.section_name ?? user?.section}`
      : null,
  ]
    .filter(Boolean)
    .join(" · ");

  const cards = [
    {
      label: "Today's Classes",
      value: metricValue(dashboard, ["today_classes", "todays_classes", "classes_today_count"]),
      icon: CalendarDays,
      tone: "blue",
      onClick: () => navigate("/timetable"),
    },
    {
      label: "Next Class",
      value: nextClassValue,
      subtext: nextClassSubtext,
      icon: Clock3,
      tone: "indigo",
      onClick: () => navigate("/timetable"),
    },
    {
      label: "Timetable Changes Today",
      value: metricValue(dashboard, ["timetable_changes_today", "changes_today", "approved_changes_count"]),
      icon: CalendarCheck2,
      tone: "amber",
      onClick: () => navigate(`/student/changes?date=${encodeURIComponent(date)}`),
    },
    {
      label: "Unread Notifications",
      value: metricValue(dashboard, ["unread_notifications", "notification_count"]),
      icon: Bell,
      tone: "green",
      onClick: () => navigate("/notifications"),
    },
  ];

  return (
    <div className="min-h-full bg-slate-50">
      <div className="mx-auto w-full max-w-[1500px] p-4 sm:p-6 lg:p-8">
        <PageHeader
          title="Student Dashboard"
          description={
            studentContext
              ? `Read-only timetable and approved schedule updates for ${studentContext}`
              : "Read-only timetable and approved schedule updates for your registered department and section"
          }
          action={
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => navigate(`/student/changes?date=${encodeURIComponent(date)}`)}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50"
              >
                <CalendarCheck2 size={16} aria-hidden="true" /> Date Changes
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

        {error && <AlertBanner variant="warning" title="Data availability" message={error} className="mb-6" />}

        {loading ? (
          <LoadingState label="Loading your timetable overview..." />
        ) : (
          <>
            <section
              className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
              aria-label="Student overview"
            >
              {cards.map((card) => (
                <MetricCard key={card.label} {...card} />
              ))}
            </section>

            <div className="mt-6">
              <TimetableView
                title="Current-Day & Approved Timetable"
                subtitle="Only approved date-specific adjustments are reflected here; pending requests are not shown as final changes"
                entries={approvedTimetable}
                date={date}
                onDateChange={setDate}
                view={view}
                onViewChange={setView}
                readOnlyNotice="Read-only access: showing only your authorised department, year, semester, and section schedule."
                emptyTitle="No classes scheduled"
                emptyDescription="No authorised timetable entries were returned for the selected date."
              />
            </div>

            <section className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-2">
              <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
                <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
                  <div>
                    <h2 className="font-semibold text-slate-900">Faculty &amp; Classroom Information</h2>
                    <p className="mt-1 text-xs text-slate-500">
                      Assigned faculty, subjects, room numbers, and building locations
                    </p>
                  </div>
                </div>
                {approvedTimetable.length ? (
                  <div className="divide-y divide-slate-100">
                    {approvedTimetable.map((entry, index) => {
                      const changed = isApprovedAdjustment(entry);
                      const room = entry.classroom ?? entry.room ?? entry.room_number ?? "—";
                      const building = entry.building ?? entry.location ?? "";
                      return (
                        <div key={entry.id ?? index} className="flex flex-col justify-between gap-2 px-5 py-3.5 sm:flex-row sm:items-center">
                          <div className="space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-900">
                                <BookOpen size={14} className="text-indigo-600" aria-hidden="true" />
                                {entry.subject_name ?? entry.subject ?? "—"}
                              </span>
                              <span className="text-xs text-slate-500">
                                · Period {entry.period ?? entry.period_number ?? "—"}
                              </span>
                              {changed && <StatusBadge status="approved" label="Updated" />}
                            </div>
                            <div className="flex flex-wrap gap-4 text-xs text-slate-600">
                              <span className="inline-flex items-center gap-1.5">
                                <UserRound size={13} aria-hidden="true" />
                                {entry.faculty_name ?? entry.faculty ?? "—"}
                              </span>
                              <span className="inline-flex items-center gap-1.5">
                                <MapPin size={13} aria-hidden="true" />
                                {room}
                                {building ? ` · ${building}` : ""}
                              </span>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="p-5">
                    <EmptyState
                      title="No class details available"
                      description="Faculty and classroom assignments for your scheduled periods will appear here."
                    />
                  </div>
                )}
              </div>

              <div className="space-y-6">
                <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
                  <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
                    <div>
                      <h2 className="font-semibold text-slate-900">Approved Timetable Changes ({date})</h2>
                      <p className="mt-1 text-xs text-slate-500">
                        Verified adjustments without altering the weekly master timetable
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => navigate(`/student/changes?date=${encodeURIComponent(date)}`)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-700 hover:underline"
                    >
                      Explore dates <ChevronRight size={14} aria-hidden="true" />
                    </button>
                  </div>
                  {approvedChanges.length ? (
                    <div className="divide-y divide-slate-100">
                      {approvedChanges.map((change, index) => (
                        <div key={change.id ?? index} className="px-5 py-3.5">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <p className="text-sm font-semibold text-slate-900">
                              Period {change.period ?? change.period_number ?? "—"} ·{" "}
                              {change.subject_name ?? change.subject ?? "Class Update"}
                            </p>
                            <StatusBadge status="approved" label="Approved Change" />
                          </div>
                          <p className="mt-1 text-xs text-slate-600">
                            Faculty: <strong>{change.faculty_name ?? change.faculty ?? "—"}</strong> · Classroom:{" "}
                            <strong>{change.classroom ?? change.room ?? "—"}</strong>
                            {change.building || change.location ? ` (${change.building ?? change.location})` : ""}
                          </p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="p-5">
                      <EmptyState
                        title="No approved changes for this date"
                        description="Your regular authorised timetable applies for the selected date."
                      />
                    </div>
                  )}
                </div>

                <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
                  <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
                    <div className="flex items-center gap-2">
                      <Bell size={18} className="text-indigo-600" aria-hidden="true" />
                      <h2 className="font-semibold text-slate-900">Timetable Notifications</h2>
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
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-2">
                                <span className="truncate text-sm font-medium text-slate-800">
                                  {item.title ?? item.message ?? "Timetable update"}
                                </span>
                                {unread && (
                                  <span className="rounded bg-indigo-100 px-1.5 py-0.5 text-[10px] font-bold uppercase text-indigo-700">
                                    Unread
                                  </span>
                                )}
                              </div>
                              {firstDateValue(item) && (
                                <p className="mt-0.5 text-xs text-slate-500">Date: {firstDateValue(item)}</p>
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
                        title="No timetable notifications"
                        description="Faculty, classroom, and period updates will appear here."
                      />
                    </div>
                  )}
                </div>
              </div>
            </section>
          </>
        )}
      </div>
    </div>
  );
}
