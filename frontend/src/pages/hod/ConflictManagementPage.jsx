import { AlertTriangle, CheckCircle2 } from "lucide-react";
import PageHeader from "../../components/layout/PageHeader.jsx";
import EmptyState from "../../components/common/EmptyState.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { DEMO_DEPARTMENTS, TIMETABLE_DEMO_CLASSES } from "../../constants/timetableDemoData.js";
import { getTimetableConflicts } from "../../utils/timetableValidation.js";

export default function ConflictManagementPage() {
  const { user, selectedDepartment } = useAuth();
  const departmentId = selectedDepartment?.id
    ?? selectedDepartment?.department_id
    ?? user?.departmentId
    ?? user?.department_id
    ?? "";
  const departmentName = DEMO_DEPARTMENTS.find((item) => item.id === departmentId)?.name
    ?? selectedDepartment?.name
    ?? selectedDepartment?.department_name
    ?? "your department";
  const classes = TIMETABLE_DEMO_CLASSES.filter((entry) => entry.departmentId === departmentId);
  const conflicts = getTimetableConflicts(classes).issues;
  const classesById = new Map(classes.map((entry) => [entry.id, entry]));

  return (
    <div className="min-h-full bg-slate-50">
      <div className="mx-auto w-full max-w-[1500px] p-4 sm:p-6 lg:p-8">
        <PageHeader title="Timetable Conflicts" description={`Review actual time overlaps in the ${departmentName} demo timetable.`} />
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          {conflicts.length ? (
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-amber-800">
                <AlertTriangle size={17} aria-hidden="true" />
                {conflicts.length} timetable conflict(s) detected
              </div>
              {conflicts.map((conflict, index) => (
                <article key={`${conflict.type}-${conflict.classIds.join("-")}-${index}`} className="rounded-lg border border-amber-200 bg-amber-50/60 p-4">
                  <p className="text-sm font-semibold text-slate-900">{conflict.message}</p>
                  <div className="mt-2 grid gap-2 sm:grid-cols-2">
                    {conflict.classIds.map((classId) => {
                      const entry = classesById.get(classId);
                      if (!entry) return null;
                      return (
                        <div key={classId} className="rounded-lg border border-amber-100 bg-white p-3 text-xs text-slate-600">
                          <p className="font-semibold text-slate-900">{entry.subjectName} · {entry.subjectCode}</p>
                          <p className="mt-1">Period {entry.period} · {entry.startTime}–{entry.endTime}</p>
                          <p>Section {entry.section} · {entry.facultyName} · {entry.roomName}</p>
                        </div>
                      );
                    })}
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <EmptyState
              icon={CheckCircle2}
              title="No timetable conflicts"
              description="No faculty, classroom, or section overlaps exist in this department's CSV timetable."
            />
          )}
        </section>
      </div>
    </div>
  );
}
