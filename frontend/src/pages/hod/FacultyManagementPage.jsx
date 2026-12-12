import { Clock3, Users } from "lucide-react";
import PageHeader from "../../components/layout/PageHeader.jsx";
import MetricCard from "../../components/dashboard/MetricCard.jsx";
import EmptyState from "../../components/common/EmptyState.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { DEMO_DEPARTMENTS, DEMO_FACULTY, TIMETABLE_DEMO_CLASSES } from "../../constants/timetableDemoData.js";

function scheduledHours(classes) {
  const totalMinutes = classes.reduce((total, entry) => {
    const [startHour, startMinute] = entry.startTime.split(":").map(Number);
    const [endHour, endMinute] = entry.endTime.split(":").map(Number);
    return total + (endHour * 60 + endMinute) - (startHour * 60 + startMinute);
  }, 0);
  return Number((totalMinutes / 60).toFixed(1));
}

export default function FacultyManagementPage() {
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
  const faculty = DEMO_FACULTY.filter(
    (item) => item.departmentId === departmentId && item.role.toLowerCase() === "faculty",
  ).map((item) => {
    const assignedClasses = TIMETABLE_DEMO_CLASSES.filter((entry) => entry.facultyId === item.id);
    return {
      ...item,
      assignedClasses,
      scheduledHours: scheduledHours(assignedClasses),
      subjects: [...new Set(assignedClasses.map((entry) => entry.subjectName))],
    };
  });
  const totalPeriods = faculty.reduce((total, item) => total + item.assignedClasses.length, 0);
  const totalHours = faculty.reduce((total, item) => total + item.scheduledHours, 0);

  return (
    <div className="min-h-full bg-slate-50">
      <div className="mx-auto w-full max-w-[1500px] p-4 sm:p-6 lg:p-8">
        <PageHeader title="Faculty & Workload" description={`Faculty assignments derived from the ${departmentName} CSV timetable.`} />
        <section className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2" aria-label="Faculty workload overview">
          <MetricCard label="Department Faculty" value={faculty.length} icon={Users} tone="indigo" />
          <MetricCard label="Scheduled Hours" value={Number(totalHours.toFixed(1))} suffix=" hrs" icon={Clock3} tone="blue" />
        </section>
        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-100 px-5 py-4">
            <h2 className="font-semibold text-slate-900">Weekly Teaching Workload</h2>
            <p className="mt-1 text-xs text-slate-500">{totalPeriods} scheduled timetable periods across the department.</p>
          </div>
          {faculty.length ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[600px] text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                  <tr>
                    {["Faculty", "Assigned Subjects", "Classes / Week", "Scheduled Hours / Week"].map((heading) => (
                      <th key={heading} className="px-5 py-3">{heading}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {faculty.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50">
                      <td className="px-5 py-4">
                        <p className="font-semibold text-slate-900">{item.name}</p>
                        <p className="mt-0.5 text-xs text-slate-500">{item.email}</p>
                      </td>
                      <td className="px-5 py-4 text-slate-700">{item.subjects.join(", ") || "—"}</td>
                      <td className="px-5 py-4 text-slate-700">{item.assignedClasses.length}</td>
                      <td className="px-5 py-4 text-slate-700">{item.scheduledHours}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="p-5">
              <EmptyState title="No faculty timetable records" description="No CSV faculty records are available for this department." />
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
