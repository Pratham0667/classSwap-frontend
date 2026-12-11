import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { RefreshCw } from "lucide-react";
import PageHeader from "../../components/layout/PageHeader.jsx";
import AlertBanner from "../../components/common/AlertBanner.jsx";
import LoadingState from "../../components/common/LoadingState.jsx";
import TimetableView from "../../components/timetable/TimetableView.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { getDepartments } from "../../services/deanService.js";
import { getFacultyTimetable } from "../../services/facultyService.js";
import { getStudentTimetable } from "../../services/studentService.js";
import { getTimetable } from "../../services/timetableService.js";
import { extractList, withQuery } from "../../utils/dataHelpers.js";

export default function TimetablePage() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const today = new Date().toISOString().slice(0, 10);

  const [date, setDate] = useState(searchParams.get("date") || today);
  const [view, setView] = useState("day");
  const [departmentId, setDepartmentId] = useState("");
  const [departments, setDepartments] = useState([]);
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const role = user?.role;
  const isStudent = role === "student";
  const isFaculty = role === "faculty";
  const canFilterDepartment = role === "dean" || role === "hod";

  const loadTimetable = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      if (canFilterDepartment) {
        const [deptRes, ttRes] = await Promise.allSettled([
          getDepartments(),
          getTimetable(withQuery("", { department_id: departmentId, date, view })),
        ]);
        if (deptRes.status === "fulfilled") {
          setDepartments(extractList(deptRes.value, ["departments", "items", "data"]));
        }
        if (ttRes.status === "fulfilled") {
          setEntries(extractList(ttRes.value, ["entries", "timetable", "classes", "data"]));
        } else {
          setEntries([]);
          setError(ttRes.reason?.message || "Unable to fetch timetable.");
        }
      } else if (isFaculty) {
        const data = await getFacultyTimetable({ date, view });
        setEntries(extractList(data, ["entries", "timetable", "classes", "data"]));
      } else if (isStudent) {
        const data = await getStudentTimetable({ date, view });
        setEntries(extractList(data, ["entries", "timetable", "classes", "data"]));
      } else {
        const data = await getTimetable(withQuery("", { date, view }));
        setEntries(extractList(data, ["entries", "timetable", "classes", "data"]));
      }
    } catch (err) {
      setEntries([]);
      setError(err.message || "Unable to load timetable from the backend.");
    } finally {
      setLoading(false);
    }
  }, [canFilterDepartment, date, departmentId, isFaculty, isStudent, view]);

  useEffect(() => {
    loadTimetable();
  }, [loadTimetable]);

  function handleDateChange(nextDate) {
    setDate(nextDate);
    const next = new URLSearchParams(searchParams);
    next.set("date", nextDate);
    setSearchParams(next, { replace: true });
  }

  const visibleEntries = useMemo(() => {
    if (!isStudent) return entries;
    return entries.filter((entry) => {
      const status = String(entry?.adjustment_status ?? entry?.status ?? "").toLowerCase();
      return !["pending", "unapproved", "recommended", "draft"].includes(status) || entry?.is_master;
    });
  }, [entries, isStudent]);

  const title = isFaculty ? "My Personal Timetable" : isStudent ? "My Class Timetable" : "Timetable";
  const description = isFaculty
    ? "Your authorised teaching schedule with approved date-specific adjustments."
    : isStudent
      ? "Read-only timetable for your registered department, semester, year, and section."
      : "View timetable entries and approved date-specific adjustments.";

  return (
    <div className="min-h-full bg-slate-50">
      <div className="mx-auto w-full max-w-[1500px] p-4 sm:p-6 lg:p-8">
        <PageHeader
          title={title}
          description={description}
          action={
            <button
              type="button"
              onClick={loadTimetable}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50"
            >
              <RefreshCw size={16} aria-hidden="true" /> Refresh
            </button>
          }
        />

        {canFilterDepartment && (
          <div className="mb-6 flex flex-wrap items-end gap-3 rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
            <label className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Department
              <select
                value={departmentId}
                onChange={(event) => setDepartmentId(event.target.value)}
                className="mt-1 block min-w-52 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-normal normal-case text-slate-800"
              >
                <option value="">All Departments</option>
                {departments.map((department) => (
                  <option key={department.id ?? department.department_id} value={department.id ?? department.department_id}>
                    {department.name ?? department.department_name}
                  </option>
                ))}
              </select>
            </label>
          </div>
        )}

        {error && <AlertBanner variant="warning" title="Data availability" message={error} className="mb-6" />}

        {loading ? (
          <LoadingState label="Loading timetable..." />
        ) : (
          <TimetableView
            title={title}
            subtitle={
              isStudent
                ? "Approved date-specific adjustments are shown without altering the weekly master timetable"
                : "Date-specific adjustments remain separate from the master timetable"
            }
            entries={visibleEntries}
            date={date}
            onDateChange={handleDateChange}
            view={view}
            onViewChange={setView}
            showFaculty={!isFaculty}
            readOnlyNotice={
              isStudent
                ? "Read-only access: only approved timetable adjustments are reflected as changes."
                : ""
            }
            emptyTitle="No timetable entries"
            emptyDescription="No timetable records match the selected date and view."
          />
        )}
      </div>
    </div>
  );
}
