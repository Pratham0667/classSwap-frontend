import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  AlertTriangle,
  Building2,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  Clock3,
  GraduationCap,
  RefreshCw,
  TrendingUp,
  Users,
  XCircle,
} from "lucide-react";
import PageHeader from "../../components/layout/PageHeader.jsx";
import LoadingState from "../../components/common/LoadingState.jsx";
import EmptyState from "../../components/common/EmptyState.jsx";
import {
  getDeanDashboard,
  getDeanAlerts,
  getDeanReports,
  getDeanSubstitutionActivity,
  getDepartments,
} from "../../services/deanService.js";
import { getTimetable } from "../../services/timetableService.js";

const toArray = (value) => (Array.isArray(value) ? value : []);

function metricValue(data, keys, fallback = null) {
  for (const key of keys) {
    if (data?.[key] !== undefined && data?.[key] !== null) return data[key];
  }
  return fallback;
}

function firstDateValue(item) {
  return item.date ?? item.absence_date ?? item.created_at?.slice(0, 10) ?? "";
}

export default function DeanDashboardPage() {
  const navigate = useNavigate();
  const today = new Date().toISOString().slice(0, 10);
  const [departmentId, setDepartmentId] = useState("");
  const [date, setDate] = useState(today);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [view, setView] = useState("day");
  const [dashboard, setDashboard] = useState(null);
  const [departments, setDepartments] = useState([]);
  const [timetable, setTimetable] = useState([]);
  const [activity, setActivity] = useState(null);
  const [alerts, setAlerts] = useState([]);
  const [reports, setReports] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    const filters = {
      department_id: departmentId,
      date,
      start_date: startDate,
      end_date: endDate,
      view,
    };

    const results = await Promise.allSettled([
      getDepartments(),
      getDeanDashboard(filters),
      getTimetable(`?${new URLSearchParams(
        Object.fromEntries(Object.entries({ department_id: departmentId, date, view }).filter(([, value]) => value)),
      ).toString()}`),
      getDeanSubstitutionActivity(filters),
      getDeanAlerts(filters),
      getDeanReports(filters),
    ]);

    const [departmentResult, dashboardResult, timetableResult, activityResult, alertResult, reportResult] = results;
    const failures = results.filter((result) => result.status === "rejected");
    if (failures.length === results.length) {
      setError(failures[0].reason?.message || "College dashboard data could not be loaded.");
    } else if (failures.length) {
      setError("Some dashboard sections could not be loaded. Available backend data is shown below.");
    }

    if (departmentResult.status === "fulfilled") {
      setDepartments(toArray(departmentResult.value));
    } else if (dashboardResult.status === "fulfilled") {
      setDepartments(toArray(dashboardResult.value.departments));
    }
    if (dashboardResult.status === "fulfilled") setDashboard(dashboardResult.value);
    if (timetableResult.status === "fulfilled") {
      const body = timetableResult.value;
      setTimetable(toArray(body.entries ?? body.timetable ?? body.data ?? body));
    }
    if (activityResult.status === "fulfilled") setActivity(activityResult.value);
    if (alertResult.status === "fulfilled") {
      setAlerts(toArray(alertResult.value.alerts ?? alertResult.value.data ?? alertResult.value));
    }
    if (reportResult.status === "fulfilled") setReports(reportResult.value);
    setLoading(false);
  }, [departmentId, date, startDate, endDate, view]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const departmentRows = useMemo(() => {
    if (departments.length) {
      return departments.map((department) => ({
        id: department.id ?? department.department_id,
        name: department.name ?? department.department_name ?? "Unnamed department",
        faculty: metricValue(department, ["faculty_count", "faculty", "total_faculty"]),
        sections: metricValue(department, ["section_count", "sections", "total_sections"]),
        absences: metricValue(department, ["today_absences", "absences", "absence_count"]),
        substitutions: metricValue(department, ["substitution_requests", "substitution_count", "requests"]),
        pending: metricValue(department, ["pending_requests", "pending"]),
        compensation: metricValue(department, ["pending_compensation_hours", "pending_compensation"]),
      }));
    }
    return toArray(dashboard?.departments ?? dashboard?.department_summary);
  }, [departments, dashboard]);

  const cards = [
    {
      label: "Total Departments",
      value: metricValue(dashboard, ["total_departments", "department_count"]),
      icon: Building2,
      tone: "blue",
      to: "/department/select",
    },
    {
      label: "Total Faculty",
      value: metricValue(dashboard, ["total_faculty", "faculty_count"]),
      icon: Users,
      tone: "indigo",
      to: "/dean",
    },
    {
      label: "Today's Faculty Absences",
      value: metricValue(dashboard, ["today_absences", "faculty_absences", "absence_count"]),
      icon: CalendarDays,
      tone: "amber",
      to: "/reports",
    },
    {
      label: "Substitution Requests",
      value: metricValue(dashboard, ["total_substitution_requests", "substitution_requests", "request_count"]),
      icon: TrendingUp,
      tone: "violet",
      to: "/inbox",
    },
    {
      label: "Pending Requests",
      value: metricValue(dashboard, ["pending_requests", "pending_request_count"]),
      icon: Clock3,
      tone: "red",
      to: "/inbox",
    },
    {
      label: "Pending Compensation",
      value: metricValue(dashboard, ["pending_compensation_hours", "pending_compensation"]),
      suffix: " hrs",
      icon: GraduationCap,
      tone: "green",
      to: "/reports",
    },
  ];

  const activityCounts = {
    accepted: metricValue(activity, ["accepted", "accepted_requests"]),
    declined: metricValue(activity, ["declined", "declined_requests"]),
    pending: metricValue(activity, ["pending", "pending_requests"]),
    approved: metricValue(activity, ["approved_adjustments", "approved"]),
  };
  const totalActivity = Object.values(activityCounts).reduce((sum, value) => sum + Number(value || 0), 0);
  const statusSegments = [
    { label: "Accepted", value: Number(activityCounts.accepted || 0), color: "#16a34a" },
    { label: "Declined", value: Number(activityCounts.declined || 0), color: "#dc2626" },
    { label: "Pending", value: Number(activityCounts.pending || 0), color: "#2563eb" },
  ];
  const departmentActivity = toArray(activity?.department_wise ?? activity?.departments ?? activity?.department_activity);
  const trend = toArray(activity?.trend ?? activity?.daily_trend);

  return (
    <div className="min-h-full bg-slate-50">
      <div className="mx-auto w-full max-w-[1500px] p-4 sm:p-6 lg:p-8">
        <PageHeader
          title="Dean Dashboard"
          description="College-wide timetable and substitution overview"
          action={
            <button type="button" onClick={loadData} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50">
              <RefreshCw size={16} /> Refresh
            </button>
          }
        />

        <div className="mb-6 flex flex-wrap items-end gap-3 rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
          <label className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Department
            <select value={departmentId} onChange={(event) => setDepartmentId(event.target.value)} className="mt-1 block min-w-52 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm normal-case text-slate-800">
              <option value="">All Departments</option>
              {departments.map((department) => (
                <option key={department.id ?? department.department_id} value={department.id ?? department.department_id}>
                  {department.name ?? department.department_name}
                </option>
              ))}
            </select>
          </label>
          <label className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Date
            <input type="date" value={date} onChange={(event) => setDate(event.target.value)} className="mt-1 block rounded-lg border border-slate-300 px-3 py-2 text-sm normal-case text-slate-800" />
          </label>
          <label className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            From
            <input type="date" value={startDate} onChange={(event) => setStartDate(event.target.value)} className="mt-1 block rounded-lg border border-slate-300 px-3 py-2 text-sm normal-case text-slate-800" />
          </label>
          <label className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            To
            <input type="date" value={endDate} onChange={(event) => setEndDate(event.target.value)} className="mt-1 block rounded-lg border border-slate-300 px-3 py-2 text-sm normal-case text-slate-800" />
          </label>
        </div>

        {error && (
          <div role="alert" className="mb-6 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
            <AlertTriangle className="mt-0.5 shrink-0" size={18} />
            <div><strong>Data availability</strong><p className="mt-1">{error}</p></div>
          </div>
        )}

        {loading ? <LoadingState label="Loading college overview..." /> : (
          <>
            <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6" aria-label="College overview">
              {cards.map(({ label, value, suffix = "", icon: _Icon, tone, to }) => (
                <button key={label} type="button" onClick={() => navigate(to)} className="group rounded-xl border border-slate-200 bg-white p-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-md">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-sm font-medium text-slate-500">{label}</p>
                      <p className="mt-3 text-2xl font-bold text-slate-900">{value == null ? "—" : `${Number(value).toLocaleString()}${suffix}`}</p>
                    </div>
                    <span className={`rounded-lg p-2 ${tone === "red" ? "bg-red-50 text-red-600" : tone === "green" ? "bg-green-50 text-green-600" : tone === "amber" ? "bg-amber-50 text-amber-600" : "bg-blue-50 text-blue-600"}`}>
                      <_Icon size={20} />
                    </span>
                  </div>
                  <span className="mt-3 inline-flex items-center text-xs font-semibold text-blue-700 opacity-0 transition group-hover:opacity-100">View details <ChevronRight size={14} /></span>
                </button>
              ))}
            </section>

            <section className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1.35fr)_minmax(320px,.65fr)]">
              <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
                  <div><h2 className="font-semibold text-slate-900">Department Summary</h2><p className="mt-1 text-xs text-slate-500">College-wide operational overview</p></div>
                </div>
                {departmentRows.length ? (
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[760px] text-left text-sm">
                      <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                        <tr>{["Department", "Faculty", "Sections", "Absences", "Requests", "Pending", "Comp. hrs"].map((heading) => <th key={heading} className="px-4 py-3">{heading}</th>)}</tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {departmentRows.map((department) => (
                          <tr key={department.id ?? department.name} className="hover:bg-slate-50">
                            <td className="px-4 py-3 font-medium text-slate-800">{department.name}</td>
                            <td className="px-4 py-3">{department.faculty ?? "—"}</td>
                            <td className="px-4 py-3">{department.sections ?? "—"}</td>
                            <td className="px-4 py-3">{department.absences ?? "—"}</td>
                            <td className="px-4 py-3">{department.substitutions ?? "—"}</td>
                            <td className="px-4 py-3"><span className="rounded-full bg-amber-50 px-2 py-1 text-xs font-semibold text-amber-700">{department.pending ?? "—"}</span></td>
                            <td className="px-4 py-3">{department.compensation ?? "—"}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : <div className="p-5"><EmptyState title="No department data" description="The backend returned no department summary." /></div>}
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                <h2 className="font-semibold text-slate-900">Request Status</h2>
                <p className="mt-1 text-xs text-slate-500">{totalActivity ? `${totalActivity} records in the selected period` : "No activity in the selected period"}</p>
                {totalActivity ? (
                  <div className="mt-5 flex items-center gap-5">
                    <div
                      className="relative h-36 w-36 shrink-0 rounded-full"
                      style={{ background: `conic-gradient(${statusSegments.map((segment, index) => {
                        const prior = statusSegments.slice(0, index).reduce((sum, item) => sum + item.value, 0);
                        const start = totalActivity ? (prior / totalActivity) * 100 : 0;
                        const end = totalActivity ? ((prior + segment.value) / totalActivity) * 100 : 0;
                        return `${segment.color} ${start}% ${end}%`;
                      }).join(", ")})` }}
                    >
                      <div className="absolute inset-5 rounded-full bg-white" />
                    </div>
                    <div className="space-y-3 text-sm">
                      {statusSegments.map((segment) => (
                        <button key={segment.label} type="button" onClick={() => navigate("/inbox")} className="flex w-full items-center justify-between gap-6 text-slate-600 hover:text-slate-900">
                          <span className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: segment.color }} />{segment.label}</span>
                          <strong className="text-slate-900">{segment.value}</strong>
                        </button>
                      ))}
                    </div>
                  </div>
                ) : <div className="mt-5"><EmptyState title="No substitution activity" description="No matching records were returned." /></div>}
              </div>
            </section>

            <section className="mt-6 rounded-xl border border-slate-200 bg-white shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
                <div><h2 className="font-semibold text-slate-900">College Timetable</h2><p className="mt-1 text-xs text-slate-500">Date-specific adjustments remain separate from the master timetable</p></div>
                <div className="flex rounded-lg border border-slate-200 p-1">
                  {["day", "week"].map((option) => (
                    <button key={option} type="button" onClick={() => setView(option)} className={`rounded-md px-3 py-1.5 text-xs font-semibold capitalize ${view === option ? "bg-blue-600 text-white" : "text-slate-500 hover:text-slate-800"}`}>{option}</button>
                  ))}
                </div>
              </div>
              {timetable.length ? (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[760px] text-left text-sm">
                    <thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr>{["Department", "Section", "Period", "Subject", "Faculty", "Classroom", "Status"].map((heading) => <th key={heading} className="px-4 py-3">{heading}</th>)}</tr></thead>
                    <tbody className="divide-y divide-slate-100">
                      {timetable.map((entry, index) => (
                        <tr key={entry.id ?? index} className="hover:bg-slate-50">
                          <td className="px-4 py-3">{entry.department_name ?? entry.department ?? "-"}</td>
                          <td className="px-4 py-3">{entry.section_name ?? entry.section ?? "-"}</td>
                          <td className="px-4 py-3">{entry.period ?? entry.period_number ?? "-"}</td>
                          <td className="px-4 py-3 font-medium">{entry.subject_name ?? entry.subject ?? "-"}</td>
                          <td className="px-4 py-3">{entry.faculty_name ?? entry.faculty ?? "-"}</td>
                          <td className="px-4 py-3">{entry.classroom ?? entry.room ?? "-"}</td>
                          <td className="px-4 py-3">
                            {entry.adjusted || entry.is_adjustment ? <span className="rounded-full bg-amber-50 px-2 py-1 text-xs font-semibold text-amber-700">Adjusted</span> : <span className="text-xs text-slate-500">Master timetable</span>}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : <div className="p-5"><EmptyState title="No timetable entries" description="No timetable records match the selected department and date." /></div>}
            </section>

            <section className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-2">
              <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                <h2 className="font-semibold text-slate-900">Department Activity</h2>
                {departmentActivity.length ? (
                  <div className="mt-5 space-y-4">
                    {departmentActivity.map((item, index) => {
                      const value = Number(item.requests ?? item.count ?? item.substitution_count ?? item.total ?? 0);
                      const max = Math.max(...departmentActivity.map((entry) => Number(entry.requests ?? entry.count ?? entry.substitution_count ?? entry.total ?? 0)), 1);
                      return (
                        <button key={item.id ?? item.name ?? item.department_name ?? index} type="button" onClick={() => { setDepartmentId(String(item.id ?? item.department_id ?? "")); }} className="block w-full text-left">
                          <div className="mb-1 flex justify-between text-xs text-slate-600"><span>{item.name ?? item.department_name ?? "Department"}</span><strong>{value}</strong></div>
                          <div className="h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-blue-600" style={{ width: `${(value / max) * 100}%` }} /></div>
                        </button>
                      );
                    })}
                  </div>
                ) : <div className="mt-4"><EmptyState title="No department activity" description="No chart data was returned." /></div>}
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                <h2 className="font-semibold text-slate-900">Substitution Trend</h2>
                {trend.length ? (
                  <div className="mt-5 flex h-36 items-end gap-2">
                    {trend.map((item, index) => {
                      const value = Number(item.count ?? item.requests ?? item.value ?? 0);
                      const max = Math.max(...trend.map((entry) => Number(entry.count ?? entry.requests ?? entry.value ?? 0)), 1);
                      return (
                        <div key={item.date ?? index} className="flex h-full flex-1 flex-col items-center justify-end" title={`${firstDateValue(item)}: ${value}`}>
                          <div className="w-full rounded-t bg-blue-500" style={{ height: `${(value / max) * 100}%` }} />
                          <span className="mt-2 truncate text-[10px] text-slate-400">{String(firstDateValue(item)).slice(5)}</span>
                        </div>
                      );
                    })}
                  </div>
                ) : <div className="mt-4"><EmptyState title="No trend data" description="No dated substitution records were returned." /></div>}
              </div>
            </section>

            <section className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-2">
              <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
                <div className="border-b border-slate-100 px-5 py-4"><h2 className="font-semibold text-slate-900">Operational Alerts</h2></div>
                {alerts.length ? (
                  <div className="divide-y divide-slate-100">
                    {alerts.slice(0, 8).map((alert, index) => {
                      const severity = String(alert.severity ?? "Information").toLowerCase();
                      const tone = severity === "critical" ? "bg-red-50 text-red-700" : severity === "warning" ? "bg-amber-50 text-amber-700" : "bg-blue-50 text-blue-700";
                      return (
                        <button key={alert.id ?? index} type="button" onClick={() => navigate(alert.link ?? "/inbox")} className="flex w-full items-start gap-3 px-5 py-4 text-left hover:bg-slate-50">
                          {severity === "critical" ? <XCircle className="mt-0.5 text-red-600" size={18} /> : severity === "warning" ? <AlertTriangle className="mt-0.5 text-amber-600" size={18} /> : <CheckCircle2 className="mt-0.5 text-blue-600" size={18} />}
                          <div className="min-w-0 flex-1"><div className="flex items-center gap-2"><span className={`rounded px-2 py-0.5 text-[10px] font-bold uppercase ${tone}`}>{alert.severity ?? "Information"}</span><span className="text-xs text-slate-400">{alert.department_name ?? alert.department ?? ""}{firstDateValue(alert) ? ` · ${firstDateValue(alert)}` : ""}</span></div><p className="mt-1 text-sm font-medium text-slate-800">{alert.title ?? alert.message ?? "Operational alert"}</p>{alert.description && <p className="mt-1 text-xs text-slate-500">{alert.description}</p>}</div>
                          <ChevronRight className="mt-1 shrink-0 text-slate-300" size={16} />
                        </button>
                      );
                    })}
                  </div>
                ) : <div className="p-5"><EmptyState title="No operational alerts" description="No alerts match the current filters." /></div>}
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                <h2 className="font-semibold text-slate-900">Analytics Summary</h2>
                {reports ? (
                  <div className="mt-4 grid grid-cols-2 gap-3">
                    {[
                      ["Faculty absences", metricValue(reports, ["faculty_absences", "absence_count"])],
                      ["Approved adjustments", metricValue(reports, ["approved_adjustments", "adjustment_count"])],
                      ["Compensated hours", metricValue(reports, ["compensated_hours"])],
                      ["Outstanding missed classes", metricValue(reports, ["outstanding_missed_classes", "missed_classes"])],
                      ["Pending compensation", metricValue(reports, ["pending_compensation_hours", "pending_compensation"])],
                      ["Rejected requests", metricValue(reports, ["rejected_requests", "declined_requests"])],
                    ].map(([label, value]) => (
                      <div key={label} className="rounded-lg border border-slate-100 bg-slate-50 p-3"><p className="text-xs text-slate-500">{label}</p><p className="mt-1 text-lg font-bold text-slate-900">{Number(value || 0).toLocaleString()}</p></div>
                    ))}
                  </div>
                ) : <div className="mt-4"><EmptyState title="No report data" description="The analytics endpoint returned no records." /></div>}
              </div>
            </section>
          </>
        )}
      </div>
    </div>
  );
}
