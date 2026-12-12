import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { AlertTriangle, Clock3, MapPin } from "lucide-react";
import PageHeader from "../../components/layout/PageHeader.jsx";
import AlertBanner from "../../components/common/AlertBanner.jsx";
import ConfirmModal from "../../components/common/ConfirmModal.jsx";
import EmptyState from "../../components/common/EmptyState.jsx";
import SuggestedSubstitutes from "../../components/common/SuggestedSubstitutes.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import {
  getDemoFacultyForDepartment,
  getFacultyClassesForDate,
  getInitialFacultyId,
} from "../../constants/absenceDemoData.js";
import { toLocalDateKey } from "../../utils/dataHelpers.js";
import { isRequired } from "../../utils/validation.js";

const EMERGENCY_CATEGORIES = [
  "Medical Emergency",
  "Family Emergency",
  "Travel / Transit Disruption",
  "Urgent Official Duty",
  "Other",
];

function classOverlapsWindow(entry, startTime, endTime) {
  if (!startTime) return true;
  return entry.endTime > startTime && (!endTime || entry.startTime < endTime);
}

export default function EmergencyAbsencePage() {
  const { user, selectedDepartment } = useAuth();
  const today = toLocalDateKey();
  const departmentId = selectedDepartment?.id
    ?? selectedDepartment?.department_id
    ?? user?.department_id
    ?? "";
  const facultyOptions = getDemoFacultyForDepartment(departmentId);

  const [facultyId, setFacultyId] = useState(() => getInitialFacultyId(facultyOptions, user));
  const [date, setDate] = useState(today);
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [category, setCategory] = useState("Medical Emergency");
  const [reason, setReason] = useState("");
  const [selectedSubstitutes, setSelectedSubstitutes] = useState({});
  const [fieldErrors, setFieldErrors] = useState({});
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submissionTimestamp, setSubmissionTimestamp] = useState("");

  const selectedFaculty = facultyOptions.find((faculty) => faculty.id === facultyId);
  const facultyClasses = useMemo(
    () => getFacultyClassesForDate(facultyId, date),
    [date, facultyId],
  );
  const affectedClasses = useMemo(
    () => facultyClasses.filter((entry) => classOverlapsWindow(entry, startTime, endTime)),
    [endTime, facultyClasses, startTime],
  );
  const groupedBySection = useMemo(() => {
    const groups = new Map();
    facultyClasses.forEach((entry) => {
      if (!groups.has(entry.section)) groups.set(entry.section, []);
      groups.get(entry.section).push(entry);
    });
    return [...groups.entries()];
  }, [facultyClasses]);

  function validateForm() {
    const errors = {};
    if (!isRequired(facultyId)) errors.faculty = "Select a faculty member.";
    if (!isRequired(date)) errors.date = "Absence date is required.";
    if (!isRequired(startTime)) errors.startTime = "Effective start time is required.";
    if (startTime && endTime && endTime <= startTime) {
      errors.endTime = "End time must be after the start time.";
    }
    if (!isRequired(category)) errors.category = "Select an emergency category.";
    if (!isRequired(reason)) errors.reason = "Please provide emergency details.";
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  }

  function handleOpenConfirm(event) {
    event.preventDefault();
    if (validateForm()) setConfirmOpen(true);
  }

  function handleConfirmSubmit() {
    setSubmissionTimestamp(new Date().toLocaleString());
    setConfirmOpen(false);
  }

  return (
    <div className="min-h-full bg-slate-50">
      <div className="mx-auto w-full max-w-[1500px] p-4 sm:p-6 lg:p-8">
        <PageHeader
          title="Emergency Absence"
          description="Review every class on the selected date, grouped by section, before recording a local preview."
          action={
            <Link
              to="/absence"
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50"
            >
              Regular Planned Absence
            </Link>
          }
        />

        {submissionTimestamp && (
          <AlertBanner
            variant="warning"
            title="Emergency absence recorded locally"
            message={`Preview submitted ${submissionTimestamp}. No request was sent.`}
            className="mb-6"
          />
        )}

        <form onSubmit={handleOpenConfirm} noValidate className="space-y-6">
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
            <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <div className="flex items-center gap-2">
              <span className="rounded-lg bg-slate-100 p-2 text-slate-700">
                <AlertTriangle size={18} aria-hidden="true" />
              </span>
              <div>
                <h2 className="font-semibold text-slate-900">Emergency Unavailability Details</h2>
                <p className="text-xs text-slate-500">Frontend-only preview workflow</p>
              </div>
            </div>

            <div className="mt-5 space-y-4">
              <div>
                <label htmlFor="emergency-faculty" className="block text-sm font-medium text-slate-700">
                  Requesting Faculty Member <span className="text-rose-600">*</span>
                </label>
                <select
                  id="emergency-faculty"
                  required
                  value={facultyId}
                  onChange={(event) => {
                    setFacultyId(event.target.value);
                    setSelectedSubstitutes({});
                    setFieldErrors((previous) => ({ ...previous, faculty: "" }));
                  }}
                  className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                >
                  <option value="">Select faculty member</option>
                  {facultyOptions.map((faculty) => (
                    <option key={faculty.id} value={faculty.id}>{faculty.name}</option>
                  ))}
                </select>
                {fieldErrors.faculty && <p role="alert" className="mt-1 text-xs text-rose-600">{fieldErrors.faculty}</p>}
              </div>

              <div>
                <label htmlFor="emergency-date" className="block text-sm font-medium text-slate-700">
                  Selected Date <span className="text-rose-600">*</span>
                </label>
                <input
                  id="emergency-date"
                  type="date"
                  required
                  value={date}
                  onChange={(event) => setDate(event.target.value)}
                  className="mt-1.5 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-800 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
                {fieldErrors.date && <p role="alert" className="mt-1 text-xs text-rose-600">{fieldErrors.date}</p>}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="emergency-start" className="block text-sm font-medium text-slate-700">
                    Effective Start Time <span className="text-rose-600">*</span>
                  </label>
                  <input
                    id="emergency-start"
                    type="time"
                    required
                    value={startTime}
                    onChange={(event) => {
                      setStartTime(event.target.value);
                      setFieldErrors((previous) => ({ ...previous, startTime: "" }));
                    }}
                    className="mt-1.5 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-800 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                  {fieldErrors.startTime && <p role="alert" className="mt-1 text-xs text-rose-600">{fieldErrors.startTime}</p>}
                </div>
                <div>
                  <label htmlFor="emergency-end" className="block text-sm font-medium text-slate-700">End Time (Optional)</label>
                  <input
                    id="emergency-end"
                    type="time"
                    value={endTime}
                    onChange={(event) => {
                      setEndTime(event.target.value);
                      setFieldErrors((previous) => ({ ...previous, endTime: "" }));
                    }}
                    className="mt-1.5 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-800 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                  {fieldErrors.endTime && <p role="alert" className="mt-1 text-xs text-rose-600">{fieldErrors.endTime}</p>}
                </div>
              </div>

              <div>
                <label htmlFor="emergency-category" className="block text-sm font-medium text-slate-700">
                  Emergency Category
                </label>
                <select
                  id="emergency-category"
                  value={category}
                  onChange={(event) => setCategory(event.target.value)}
                  className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                >
                  {EMERGENCY_CATEGORIES.map((item) => <option key={item} value={item}>{item}</option>)}
                </select>
              </div>

              <div>
                <label htmlFor="emergency-reason" className="block text-sm font-medium text-slate-700">
                  Reason / Urgent Details <span className="text-rose-600">*</span>
                </label>
                <textarea
                  id="emergency-reason"
                  rows={3}
                  required
                  value={reason}
                  onChange={(event) => {
                    setReason(event.target.value);
                    setFieldErrors((previous) => ({ ...previous, reason: "" }));
                  }}
                  placeholder="Describe the emergency situation briefly..."
                  className="mt-1.5 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-800 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
                {fieldErrors.reason && <p role="alert" className="mt-1 text-xs text-rose-600">{fieldErrors.reason}</p>}
              </div>
            </div>

            </section>

          <section className="rounded-xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-100 px-5 py-4">
              <h2 className="font-semibold text-slate-900">Classes on Selected Date</h2>
              <p className="mt-1 text-xs text-slate-500">
                All scheduled periods for {selectedFaculty?.name ?? "the selected faculty"} · {date || "select a date"}
              </p>
            </div>
            <div className="p-5">
              {!facultyId || !date ? (
                <EmptyState title="Select faculty and date" description="The timetable preview updates locally when both are selected." />
              ) : groupedBySection.length ? (
                <div className="space-y-4">
                  {groupedBySection.map(([sectionName, classes]) => (
                    <section key={sectionName} className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                      <div className="mb-2.5 flex items-center justify-between gap-2">
                        <h3 className="text-sm font-semibold text-slate-900">Section {sectionName}</h3>
                        <span className="rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-xs font-medium text-slate-600">
                          {classes.length} {classes.length === 1 ? "class" : "classes"}
                        </span>
                      </div>
                      <div className="space-y-2">
                        {classes.map((entry) => {
                          const impacted = classOverlapsWindow(entry, startTime, endTime);
                          return (
                            <article key={entry.id} className="rounded-lg border border-slate-200 bg-white px-3 py-2.5">
                              <div className="flex flex-wrap items-start justify-between gap-2">
                                <div>
                                  <h4 className="text-sm font-semibold text-slate-900">{entry.subjectName}</h4>
                                  <p className="mt-0.5 text-xs text-slate-500">{entry.classType}</p>
                                </div>
                                <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${impacted ? "bg-rose-50 text-rose-700" : "bg-slate-100 text-slate-600"}`}>
                                  {impacted ? "Within reported window" : "Before reported window"}
                                </span>
                              </div>
                              <div className="mt-2 flex flex-wrap gap-4 text-xs text-slate-600">
                                <span className="inline-flex items-center gap-1"><Clock3 size={12} />Period {entry.period} · {entry.startTime}–{entry.endTime}</span>
                                <span className="inline-flex items-center gap-1"><MapPin size={12} />{entry.roomName}</span>
                              </div>
                            </article>
                          );
                        })}
                      </div>
                    </section>
                  ))}
                </div>
              ) : (
                <EmptyState title="No classes scheduled" description="No CSV timetable entries match this faculty member and date." />
              )}
            </div>
          </section>
          </div>

          <SuggestedSubstitutes
            classes={affectedClasses}
            departmentId={departmentId}
            excludedFacultyId={facultyId}
            selectedSubstitutes={selectedSubstitutes}
            onSelect={(classId, substituteId) => {
              setSelectedSubstitutes((previous) => ({ ...previous, [classId]: substituteId }));
            }}
          />

          <div className="flex justify-end">
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-lg bg-slate-800 px-4 py-2.5 text-sm font-medium text-white hover:bg-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
            >
              <AlertTriangle size={16} aria-hidden="true" /> Review Emergency Absence
            </button>
          </div>
        </form>
      </div>

      <ConfirmModal
        open={confirmOpen}
        title="Confirm emergency absence preview"
        description="Review the request details before recording this frontend-only demonstration."
        confirmLabel="Record Demo Request"
        confirmVariant="danger"
        onConfirm={handleConfirmSubmit}
        onClose={() => setConfirmOpen(false)}
      >
        <dl className="grid grid-cols-1 gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm sm:grid-cols-2">
          <div><dt className="text-xs text-slate-500">Faculty member</dt><dd className="font-medium text-slate-900">{selectedFaculty?.name ?? "—"}</dd></div>
          <div><dt className="text-xs text-slate-500">Date and window</dt><dd className="font-medium text-slate-900">{date} · {startTime}{endTime ? `–${endTime}` : " onward"}</dd></div>
          <div><dt className="text-xs text-slate-500">Emergency category</dt><dd className="font-medium text-slate-900">{category}</dd></div>
          <div><dt className="text-xs text-slate-500">Submission timestamp</dt><dd className="font-medium text-slate-900">{new Date().toLocaleString()}</dd></div>
          <div className="sm:col-span-2"><dt className="text-xs text-slate-500">Reason</dt><dd className="font-medium text-slate-900">{reason}</dd></div>
          <div className="sm:col-span-2"><dt className="text-xs text-slate-500">Affected classes for review</dt><dd className="font-medium text-slate-900">{facultyClasses.length} across {groupedBySection.length} section(s)</dd></div>
          <div className="sm:col-span-2">
            <dt className="text-xs text-slate-500">Preferred substitutes</dt>
            <dd className="mt-1 space-y-1 font-medium text-slate-900">
              {affectedClasses.length ? affectedClasses.map((classItem) => (
                <p key={classItem.id}>
                  {classItem.subjectName}: {facultyOptions.find((faculty) => faculty.id === selectedSubstitutes[classItem.id])?.name ?? "No preference"}
                </p>
              )) : "No affected classes"}
            </dd>
          </div>
        </dl>
      </ConfirmModal>
    </div>
  );
}
