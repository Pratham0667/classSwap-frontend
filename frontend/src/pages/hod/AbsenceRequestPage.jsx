import { createElement, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { CalendarDays, Clock3, MapPin, Send, ShieldAlert } from "lucide-react";
import PageHeader from "../../components/layout/PageHeader.jsx";
import AlertBanner from "../../components/common/AlertBanner.jsx";
import ConfirmModal from "../../components/common/ConfirmModal.jsx";
import EmptyState from "../../components/common/EmptyState.jsx";
import StatusBadge from "../../components/common/StatusBadge.jsx";
import SuggestedSubstitutes from "../../components/common/SuggestedSubstitutes.jsx";
import { useAbsenceRequests } from "../../context/useAbsenceRequests.js";
import { useAuth } from "../../context/AuthContext.jsx";
import { DEMO_FACULTY } from "../../constants/timetableDemoData.js";
import {
  ABSENCE_DURATIONS,
  getDemoFacultyForDepartment,
  getFacultyClassesForDate,
  getInitialFacultyId,
  getRegularAbsenceClasses,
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

function ClassPreview({ entry, impacted }) {
  return (
    <article className="rounded-lg border border-slate-200 bg-white p-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h4 className="text-sm font-semibold text-slate-900">{entry.subjectName}</h4>
          <p className="mt-0.5 text-xs text-slate-500">
            {entry.subjectCode} · Section {entry.section} · Period {entry.period}
          </p>
        </div>
        {impacted !== undefined && (
          <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${impacted ? "bg-rose-50 text-rose-700" : "bg-slate-100 text-slate-600"}`}>
            {impacted ? "Within reported window" : "Outside reported window"}
          </span>
        )}
      </div>
      <div className="mt-2 flex flex-wrap gap-4 text-xs text-slate-600">
        <span className="inline-flex items-center gap-1"><Clock3 size={12} aria-hidden="true" />{entry.startTime}–{entry.endTime}</span>
        <span className="inline-flex items-center gap-1"><MapPin size={12} aria-hidden="true" />{entry.roomName}</span>
      </div>
    </article>
  );
}

export default function AbsenceRequestPage() {
  const { user, selectedDepartment } = useAuth();
  const { requests, addRequest } = useAbsenceRequests();
  const departmentId = selectedDepartment?.id
    ?? selectedDepartment?.department_id
    ?? user?.departmentId
    ?? user?.department_id
    ?? "";
  const departmentName = selectedDepartment?.name ?? selectedDepartment?.department_name ?? user?.department_name ?? "";
  const isHod = String(user?.role ?? "").toLowerCase() === "hod";
  const facultyOptions = useMemo(() => getDemoFacultyForDepartment(departmentId), [departmentId]);
  const hodProfile = useMemo(
    () => DEMO_FACULTY.find((faculty) =>
      faculty.role.toLowerCase() === "hod"
      && faculty.departmentId === departmentId
      && (
        faculty.id === user?.id
        || faculty.id === user?.user_id
        || (user?.email && faculty.email.toLowerCase() === user.email.toLowerCase())
      )),
    [departmentId, user?.email, user?.id, user?.user_id],
  );
  const [workflow, setWorkflow] = useState("regular");
  const [facultyId, setFacultyId] = useState(() => getInitialFacultyId(facultyOptions, user));
  const [date, setDate] = useState(toLocalDateKey());
  const [duration, setDuration] = useState("");
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [category, setCategory] = useState(EMERGENCY_CATEGORIES[0]);
  const [reason, setReason] = useState("");
  const [selectedSubstitutes, setSelectedSubstitutes] = useState({});
  const [fieldErrors, setFieldErrors] = useState({});
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [feedback, setFeedback] = useState("");

  const selectedFaculty = facultyOptions.find((faculty) => faculty.id === facultyId);
  const activeFacultyId = isHod ? hodProfile?.id ?? "" : facultyId;
  const requestingName = isHod
    ? user?.name ?? user?.full_name ?? user?.fullName ?? hodProfile?.name
    : selectedFaculty?.name;
  const requestingEmail = isHod ? user?.email ?? hodProfile?.email : selectedFaculty?.email;
  const regularClasses = useMemo(
    () => getRegularAbsenceClasses(activeFacultyId, date, duration),
    [activeFacultyId, date, duration],
  );
  const emergencyClasses = useMemo(
    () => getFacultyClassesForDate(activeFacultyId, date),
    [activeFacultyId, date],
  );
  const affectedEmergencyClasses = useMemo(
    () => emergencyClasses.filter((entry) => classOverlapsWindow(entry, startTime, endTime)),
    [emergencyClasses, endTime, startTime],
  );
  const emergencyGroups = useMemo(() => {
    const groups = new Map();
    emergencyClasses.forEach((entry) => {
      if (!groups.has(entry.section)) groups.set(entry.section, []);
      groups.get(entry.section).push(entry);
    });
    return [...groups.entries()];
  }, [emergencyClasses]);
  const departmentRequests = useMemo(
    () => requests.filter((request) => request.departmentId === departmentId),
    [departmentId, requests],
  );

  function setField(name, value) {
    const setters = {
      faculty: setFacultyId,
      date: setDate,
      duration: setDuration,
      startTime: setStartTime,
      endTime: setEndTime,
      category: setCategory,
      reason: setReason,
    };
    setters[name](value);
    setFieldErrors((previous) => ({ ...previous, [name]: "" }));
  }

  function handleSubmit(event) {
    event.preventDefault();
    const errors = {};
    if (!isRequired(departmentId)) errors.department = "No department is assigned to this HOD account.";
    if (!isRequired(activeFacultyId)) {
      errors.faculty = isHod
        ? "Your HOD profile could not be matched to the demo timetable."
        : "Select a faculty member.";
    }
    if (!isRequired(date)) errors.date = "Select an absence date.";
    if (!isRequired(reason)) errors.reason = "Enter a reason for the absence.";

    if (workflow === "regular" && !isRequired(duration)) {
      errors.duration = "Select an absence duration.";
    }
    if (workflow === "emergency" && !isRequired(startTime)) {
      errors.startTime = "Select an effective start time.";
    }
    if (workflow === "emergency" && startTime && endTime && endTime <= startTime) {
      errors.endTime = "End time must be after the start time.";
    }

    setFieldErrors(errors);
    if (Object.keys(errors).length === 0) setConfirmOpen(true);
  }

  function confirmSubmission() {
    const affectedClasses = workflow === "regular" ? regularClasses : affectedEmergencyClasses;
    const submissionTimestamp = new Date().toLocaleString();
    addRequest({
      id: `ABS-${departmentId}-${Date.now()}`,
      departmentId,
      facultyId: activeFacultyId,
      date,
      type: workflow,
      duration: workflow === "regular" ? duration : "",
      startTime: workflow === "emergency" ? startTime : "",
      endTime: workflow === "emergency" ? endTime : "",
      category: workflow === "emergency" ? category : "",
      reason: reason.trim(),
      submissionTimestamp,
      status: "Pending",
      remarks: "",
      recommendationPreview: "Awaiting HOD review. No timetable allocation or substitute is changed in this preview.",
      affectedClasses,
    });
    setFeedback(`${workflow === "regular" ? "Regular" : "Emergency"} absence request submitted locally and marked Pending.`);
    setConfirmOpen(false);
    setReason("");
    setDuration("");
    setStartTime("");
    setEndTime("");
    setFieldErrors({});
  }

  const previewReady = Boolean(activeFacultyId && date && (workflow === "emergency" || duration));
  const classesForSuggestions = workflow === "regular" ? regularClasses : affectedEmergencyClasses;
  const requestsPath = "/hod/absence";

  return (
    <div className="min-h-full bg-slate-50">
      <div className="mx-auto w-full max-w-[1500px] p-4 sm:p-6 lg:p-8">
        <PageHeader
          title="Absence Request"
          description={departmentName ? `Create and review local absence requests for ${departmentName}.` : "Create and review local department absence requests."}
        />

        {feedback && (
          <AlertBanner
            variant="success"
            title="Request recorded"
            message={feedback}
            className="mb-5"
          />
        )}

        <div className="mb-5 flex flex-wrap gap-2 rounded-xl border border-slate-200 bg-white p-2 shadow-sm" role="tablist" aria-label="Absence request type">
          {[
            { id: "regular", label: "Regular Faculty Absence", icon: CalendarDays },
            { id: "emergency", label: "Emergency / Immediate Unavailability", icon: ShieldAlert },
          ].map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={workflow === id}
              onClick={() => {
                setWorkflow(id);
                setFieldErrors({});
                setSelectedSubstitutes({});
              }}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium ${
                workflow === id ? "bg-indigo-700 text-white" : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              {createElement(Icon, { size: 16, "aria-hidden": true })}
              {label}
            </button>
          ))}
        </div>

        {fieldErrors.department && <p role="alert" className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{fieldErrors.department}</p>}

        <form onSubmit={handleSubmit} noValidate className="space-y-6">
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
            <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <h2 className="font-semibold text-slate-900">
              {workflow === "regular" ? "Regular Faculty Absence" : "Emergency Absence"}
            </h2>
            <p className="mt-1 text-xs text-slate-500">All submissions are stored in local React state for this demo session.</p>

            <div className="mt-5 space-y-4">
              <div>
                <label htmlFor={isHod ? undefined : "request-faculty"} className="block text-sm font-medium text-slate-700">
                  {isHod ? "Requesting HOD" : "Faculty Member"} <span className="text-rose-600">*</span>
                </label>
                {isHod ? (
                  <div className="mt-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5">
                    <p className="text-sm font-medium text-slate-800">{requestingName ?? "HOD profile"}</p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {[requestingEmail, departmentName].filter(Boolean).join(" · ")}
                    </p>
                  </div>
                ) : (
                  <select
                    id="request-faculty"
                    value={facultyId}
                    onChange={(event) => setField("faculty", event.target.value)}
                    className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-800 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  >
                    <option value="">Select faculty member</option>
                    {facultyOptions.map((faculty) => <option key={faculty.id} value={faculty.id}>{faculty.name}</option>)}
                  </select>
                )}
                {fieldErrors.faculty && <p role="alert" className="mt-1 text-xs text-rose-600">{fieldErrors.faculty}</p>}
              </div>

              <div>
                <label htmlFor="request-date" className="block text-sm font-medium text-slate-700">Absence Date <span className="text-rose-600">*</span></label>
                <input
                  id="request-date"
                  type="date"
                  value={date}
                  onChange={(event) => setField("date", event.target.value)}
                  className="mt-1.5 block w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-slate-800 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
                {fieldErrors.date && <p role="alert" className="mt-1 text-xs text-rose-600">{fieldErrors.date}</p>}
              </div>

              {workflow === "regular" ? (
                <div>
                  <label htmlFor="request-duration" className="block text-sm font-medium text-slate-700">Absence Duration <span className="text-rose-600">*</span></label>
                  <select
                    id="request-duration"
                    value={duration}
                    onChange={(event) => setField("duration", event.target.value)}
                    className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-800 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  >
                    <option value="">Select duration</option>
                    {ABSENCE_DURATIONS.map((option) => <option key={option} value={option}>{option}</option>)}
                  </select>
                  {fieldErrors.duration && <p role="alert" className="mt-1 text-xs text-rose-600">{fieldErrors.duration}</p>}
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label htmlFor="request-start-time" className="block text-sm font-medium text-slate-700">Effective Start Time <span className="text-rose-600">*</span></label>
                      <input
                        id="request-start-time"
                        type="time"
                        value={startTime}
                        onChange={(event) => setField("startTime", event.target.value)}
                        className="mt-1.5 block w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-slate-800 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                      />
                      {fieldErrors.startTime && <p role="alert" className="mt-1 text-xs text-rose-600">{fieldErrors.startTime}</p>}
                    </div>
                    <div>
                      <label htmlFor="request-end-time" className="block text-sm font-medium text-slate-700">End Time (Optional)</label>
                      <input
                        id="request-end-time"
                        type="time"
                        value={endTime}
                        onChange={(event) => setField("endTime", event.target.value)}
                        className="mt-1.5 block w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-slate-800 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                      />
                      {fieldErrors.endTime && <p role="alert" className="mt-1 text-xs text-rose-600">{fieldErrors.endTime}</p>}
                    </div>
                  </div>
                  <div>
                    <label htmlFor="request-category" className="block text-sm font-medium text-slate-700">Emergency Category</label>
                    <select
                      id="request-category"
                      value={category}
                      onChange={(event) => setField("category", event.target.value)}
                      className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-800 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                    >
                      {EMERGENCY_CATEGORIES.map((item) => <option key={item} value={item}>{item}</option>)}
                    </select>
                  </div>
                </>
              )}

              <div>
                <label htmlFor="request-reason" className="block text-sm font-medium text-slate-700">Reason <span className="text-rose-600">*</span></label>
                <textarea
                  id="request-reason"
                  rows={3}
                  value={reason}
                  onChange={(event) => setField("reason", event.target.value)}
                  placeholder="Provide a brief explanation..."
                  className="mt-1.5 block w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-slate-800 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
                {fieldErrors.reason && <p role="alert" className="mt-1 text-xs text-rose-600">{fieldErrors.reason}</p>}
              </div>
            </div>

            </section>

          <section className="rounded-xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-100 px-5 py-4">
              <h2 className="font-semibold text-slate-900">
                {workflow === "regular" ? "Affected Classes Preview" : "All Classes on Selected Date"}
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                {requestingName ?? "Select a faculty member"} · {date || "Select a date"}
                {workflow === "regular" && duration ? ` · ${duration}` : ""}
              </p>
            </div>
            <div className="p-5">
              {!previewReady ? (
                <EmptyState
                  title={workflow === "regular" ? "Select faculty, date and duration" : "Select faculty and date"}
                  description="The preview updates from the existing department timetable."
                />
              ) : workflow === "regular" ? (
                regularClasses.length ? (
                  <div className="space-y-2.5">
                    {regularClasses.map((entry) => <ClassPreview key={entry.id} entry={entry} />)}
                  </div>
                ) : (
                  <EmptyState title="No affected classes" description="No CSV timetable periods match this faculty, date and duration." />
                )
              ) : emergencyGroups.length ? (
                <div className="space-y-4">
                  {emergencyGroups.map(([sectionName, classes]) => (
                    <div key={sectionName} className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                      <h3 className="mb-2 text-sm font-semibold text-slate-900">Section {sectionName}</h3>
                      <div className="space-y-2">
                        {classes.map((entry) => (
                          <ClassPreview
                            key={entry.id}
                            entry={entry}
                            impacted={classOverlapsWindow(entry, startTime, endTime)}
                          />
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <EmptyState title="No classes scheduled" description="No CSV timetable entries match this faculty member and date." />
              )}
            </div>
          </section>
          </div>

          <SuggestedSubstitutes
            classes={classesForSuggestions}
            departmentId={departmentId}
            excludedFacultyId={activeFacultyId}
            selectedSubstitutes={selectedSubstitutes}
            onSelect={(classId, substituteId) => {
              setSelectedSubstitutes((previous) => ({ ...previous, [classId]: substituteId }));
            }}
          />

          <div className="flex justify-end">
            <button type="submit" className="inline-flex items-center gap-2 rounded-lg bg-slate-800 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-900">
              <Send size={15} aria-hidden="true" />
              {workflow === "regular" ? "Submit Absence Request" : "Review Emergency Request"}
            </button>
          </div>
        </form>

        <section className="mt-6 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
            <div>
              <h2 className="font-semibold text-slate-900">Department Absence Requests</h2>
              <p className="mt-1 text-xs text-slate-500">Local request list · submissions start in Pending status</p>
            </div>
            <Link to={requestsPath} className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">
              Review requests
            </Link>
          </div>
          {departmentRequests.length ? (
            <div className="divide-y divide-slate-100">
              {departmentRequests.map((request) => {
                const faculty = DEMO_FACULTY.find((item) => item.id === request.facultyId);
                return (
                  <article key={request.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm font-semibold text-slate-900">{faculty?.name ?? "Faculty Member"}</h3>
                        <StatusBadge status={request.status} />
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold uppercase text-slate-600">{request.type}</span>
                      </div>
                      <p className="mt-1 text-xs text-slate-500">
                        {request.date} · {request.duration || `${request.startTime}${request.endTime ? `–${request.endTime}` : " onward"}`} · {request.affectedClasses.length} affected class(es)
                      </p>
                    </div>
                    <span className="text-xs text-slate-500">Submitted {request.submissionTimestamp}</span>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="p-5">
              <EmptyState title="No absence requests yet" description="Submitted demo requests will appear here with their local status." />
            </div>
          )}
        </section>
      </div>

      <ConfirmModal
        open={confirmOpen}
        title={workflow === "regular" ? "Confirm regular absence request" : "Confirm emergency absence"}
        description="This request will be added to the local HOD review list only."
        confirmLabel={workflow === "regular" ? "Confirm Request" : "Confirm Emergency Request"}
        confirmVariant={workflow === "emergency" ? "danger" : "primary"}
        onConfirm={confirmSubmission}
        onClose={() => setConfirmOpen(false)}
      >
        <dl className="grid grid-cols-1 gap-3 rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm sm:grid-cols-2">
          <div><dt className="text-xs text-slate-500">Requesting faculty member</dt><dd className="font-medium text-slate-900">{requestingName ?? "—"}</dd></div>
          <div><dt className="text-xs text-slate-500">Date and duration</dt><dd className="font-medium text-slate-900">{date} · {workflow === "regular" ? duration : `${startTime}${endTime ? `–${endTime}` : " onward"}`}</dd></div>
          <div className="sm:col-span-2"><dt className="text-xs text-slate-500">Reason</dt><dd className="font-medium text-slate-900">{reason}</dd></div>
          <div className="sm:col-span-2"><dt className="text-xs text-slate-500">Affected classes</dt><dd className="font-medium text-slate-900">{workflow === "regular" ? regularClasses.length : affectedEmergencyClasses.length}</dd></div>
          <div className="sm:col-span-2">
            <dt className="text-xs text-slate-500">Preferred substitutes</dt>
            <dd className="mt-1 space-y-1 font-medium text-slate-900">
              {classesForSuggestions.length ? classesForSuggestions.map((classItem) => (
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
