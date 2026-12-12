import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { CalendarDays, CheckCircle2, Clock3, MapPin } from "lucide-react";
import PageHeader from "../../components/layout/PageHeader.jsx";
import AlertBanner from "../../components/common/AlertBanner.jsx";
import ConfirmModal from "../../components/common/ConfirmModal.jsx";
import EmptyState from "../../components/common/EmptyState.jsx";
import SuggestedSubstitutes from "../../components/common/SuggestedSubstitutes.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import {
  ABSENCE_DURATIONS,
  getDemoFacultyForDepartment,
  getInitialFacultyId,
  getRegularAbsenceClasses,
} from "../../constants/absenceDemoData.js";
import { toLocalDateKey } from "../../utils/dataHelpers.js";
import { isRequired } from "../../utils/validation.js";

export default function AbsencePage() {
  const { user, selectedDepartment } = useAuth();
  const today = toLocalDateKey();
  const departmentId = selectedDepartment?.id
    ?? selectedDepartment?.department_id
    ?? user?.department_id
    ?? "";
  const facultyOptions = getDemoFacultyForDepartment(departmentId);

  const [facultyId, setFacultyId] = useState(() => getInitialFacultyId(facultyOptions, user));
  const [absenceDate, setAbsenceDate] = useState(today);
  const [duration, setDuration] = useState("");
  const [reason, setReason] = useState("");
  const [selectedSubstitutes, setSelectedSubstitutes] = useState({});
  const [fieldErrors, setFieldErrors] = useState({});
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submissionResult, setSubmissionResult] = useState(null);

  const selectedFaculty = facultyOptions.find((faculty) => faculty.id === facultyId);
  const affectedClasses = useMemo(
    () => getRegularAbsenceClasses(facultyId, absenceDate, duration),
    [absenceDate, duration, facultyId],
  );

  function validateForm() {
    const errors = {};
    if (!isRequired(facultyId)) errors.faculty = "Select a faculty member.";
    if (!isRequired(absenceDate)) errors.absenceDate = "Absence date is required.";
    if (!isRequired(duration)) errors.duration = "Please select a duration.";
    if (!isRequired(reason)) errors.reason = "Reason is required for planned absence.";
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  }

  function handleOpenConfirm(event) {
    event.preventDefault();
    if (validateForm()) setConfirmOpen(true);
  }

  function handleConfirmSubmit() {
    setSubmissionResult({
      status: "Pending HOD review",
      submittedAt: new Date().toLocaleString(),
    });
    setConfirmOpen(false);
  }

  return (
    <div className="min-h-full bg-slate-50">
      <div className="mx-auto w-full max-w-[1500px] p-4 sm:p-6 lg:p-8">
        <PageHeader
          title="Submit Regular Absence"
          description="Review classes from the static timetable and preview a local absence request."
          action={
            <Link
              to="/absence/emergency"
              className="inline-flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm font-medium text-rose-700 hover:bg-rose-100"
            >
              Need Emergency Absence?
            </Link>
          }
        />

        {submissionResult && (
          <AlertBanner
            variant="success"
            title="Demo request recorded locally"
            message={`${submissionResult.status} · ${submissionResult.submittedAt}. No request was sent.`}
            className="mb-6"
          />
        )}

        <form onSubmit={handleOpenConfirm} noValidate className="space-y-6">
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
            <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <h2 className="font-semibold text-slate-900">Planned Absence Details</h2>
            <p className="mt-1 text-xs text-slate-500">All fields are previewed locally before submission.</p>

            <div className="mt-5 space-y-4">
              <div>
                <label htmlFor="absence-faculty" className="block text-sm font-medium text-slate-700">
                  Faculty Member <span className="text-rose-600">*</span>
                </label>
                <select
                  id="absence-faculty"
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
                <label htmlFor="absence-date" className="block text-sm font-medium text-slate-700">
                  Absence Date <span className="text-rose-600">*</span>
                </label>
                <input
                  id="absence-date"
                  type="date"
                  required
                  value={absenceDate}
                  onChange={(event) => {
                    setAbsenceDate(event.target.value);
                    setFieldErrors((previous) => ({ ...previous, absenceDate: "" }));
                  }}
                  className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
                {fieldErrors.absenceDate && <p role="alert" className="mt-1 text-xs text-rose-600">{fieldErrors.absenceDate}</p>}
              </div>

              <div>
                <label htmlFor="absence-duration" className="block text-sm font-medium text-slate-700">
                  Absence Duration <span className="text-rose-600">*</span>
                </label>
                <select
                  id="absence-duration"
                  required
                  value={duration}
                  onChange={(event) => {
                    setDuration(event.target.value);
                    setFieldErrors((previous) => ({ ...previous, duration: "" }));
                  }}
                  className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                >
                  <option value="">Select duration</option>
                  {ABSENCE_DURATIONS.map((option) => <option key={option} value={option}>{option}</option>)}
                </select>
                {fieldErrors.duration && <p role="alert" className="mt-1 text-xs text-rose-600">{fieldErrors.duration}</p>}
              </div>

              <div>
                <label htmlFor="absence-reason" className="block text-sm font-medium text-slate-700">
                  Reason <span className="text-rose-600">*</span>
                </label>
                <textarea
                  id="absence-reason"
                  rows={3}
                  required
                  value={reason}
                  onChange={(event) => {
                    setReason(event.target.value);
                    setFieldErrors((previous) => ({ ...previous, reason: "" }));
                  }}
                  placeholder="Provide the reason for your planned absence..."
                  className="mt-1.5 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-800 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
                {fieldErrors.reason && <p role="alert" className="mt-1 text-xs text-rose-600">{fieldErrors.reason}</p>}
              </div>
            </div>

            </section>

          <section className="rounded-xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-100 px-5 py-4">
              <h2 className="font-semibold text-slate-900">Affected Classes Preview</h2>
              <p className="mt-1 text-xs text-slate-500">
                CSV timetable classes for {selectedFaculty?.name ?? "the selected faculty"} on {absenceDate || "the selected date"}
              </p>
            </div>
            <div className="p-5">
              {!facultyId || !absenceDate || !duration ? (
                <EmptyState title="Select faculty, date and duration" description="The local preview updates when these fields are selected." />
              ) : affectedClasses.length ? (
                <div className="space-y-3">
                  {affectedClasses.map((entry) => (
                    <article key={entry.id} className="rounded-lg border border-slate-200 bg-slate-50 p-3.5">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <h3 className="font-semibold text-slate-900">{entry.subjectName}</h3>
                          <p className="mt-0.5 text-xs text-slate-600">Section {entry.section} · {entry.classType}</p>
                        </div>
                        <span className="rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700">
                          Period {entry.period}
                        </span>
                      </div>
                      <div className="mt-2 flex flex-wrap gap-4 text-xs text-slate-600">
                        <span className="inline-flex items-center gap-1"><Clock3 size={13} />{entry.startTime}–{entry.endTime}</span>
                        <span className="inline-flex items-center gap-1"><MapPin size={13} />{entry.roomName}</span>
                        <span className="inline-flex items-center gap-1"><CalendarDays size={13} />{entry.dayOfWeek}</span>
                      </div>
                    </article>
                  ))}
                </div>
              ) : (
                <EmptyState
                  title="No affected classes"
                  description="The selected faculty has no classes in the requested duration on this date."
                />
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
              <CheckCircle2 size={16} aria-hidden="true" /> Review &amp; Submit Request
            </button>
          </div>
        </form>
      </div>

      <ConfirmModal
        open={confirmOpen}
        title="Confirm regular absence preview"
        description="This only records a local frontend demonstration; it does not send a request."
        confirmLabel="Record Demo Request"
        onConfirm={handleConfirmSubmit}
        onClose={() => setConfirmOpen(false)}
      >
        <dl className="grid grid-cols-1 gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm sm:grid-cols-2">
          <div><dt className="text-xs text-slate-500">Faculty member</dt><dd className="font-medium text-slate-900">{selectedFaculty?.name ?? "—"}</dd></div>
          <div><dt className="text-xs text-slate-500">Date and duration</dt><dd className="font-medium text-slate-900">{absenceDate} · {duration}</dd></div>
          <div className="sm:col-span-2"><dt className="text-xs text-slate-500">Reason</dt><dd className="font-medium text-slate-900">{reason}</dd></div>
          <div className="sm:col-span-2"><dt className="text-xs text-slate-500">Affected classes</dt><dd className="font-medium text-slate-900">{affectedClasses.length}</dd></div>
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
