import { useMemo, useState } from "react";
import { CheckCircle2, Clock3, MapPin, MessageSquareText, XCircle } from "lucide-react";
import PageHeader from "../../components/layout/PageHeader.jsx";
import EmptyState from "../../components/common/EmptyState.jsx";
import StatusBadge from "../../components/common/StatusBadge.jsx";
import { useAbsenceRequests } from "../../context/useAbsenceRequests.js";
import { useAuth } from "../../context/AuthContext.jsx";
import { DEMO_FACULTY } from "../../constants/timetableDemoData.js";

export default function AbsenceManagementPage() {
  const { user, selectedDepartment } = useAuth();
  const departmentId = selectedDepartment?.id
    ?? selectedDepartment?.department_id
    ?? user?.departmentId
    ?? user?.department_id
    ?? "";
  const { requests, updateRequest } = useAbsenceRequests();
  const [activeReviewId, setActiveReviewId] = useState(null);
  const [remarks, setRemarks] = useState({});
  const [notice, setNotice] = useState("");

  const departmentRequests = useMemo(
    () => requests.filter((request) => request.departmentId === departmentId),
    [departmentId, requests],
  );

  function reviewRequest(request) {
    setActiveReviewId((previous) => previous === request.id ? null : request.id);
    if (request.status === "Pending") updateRequest(request.id, { status: "Under Review" });
    setNotice(`${request.id} details ${activeReviewId === request.id ? "closed" : "opened"} in local review.`);
  }

  function setDecision(request, status) {
    updateRequest(request.id, { status });
    setNotice(`${request.id} marked ${status.toLowerCase()} in this preview.`);
  }

  function saveRemarks(request) {
    updateRequest(request.id, { remarks: (remarks[request.id] ?? "").trim() });
    setNotice(`Remarks saved locally for ${request.id}.`);
  }

  return (
    <div className="min-h-full bg-slate-50">
      <div className="mx-auto w-full max-w-[1500px] p-4 sm:p-6 lg:p-8">
        <PageHeader
          title="Faculty Absence Review"
          description="Review department absence requests and class impact using local demonstration data."
        />

        {notice && (
          <p role="status" className="mb-5 rounded-lg border border-indigo-100 bg-indigo-50 px-4 py-3 text-sm text-indigo-800">
            {notice}
          </p>
        )}

        {departmentRequests.length ? (
          <div className="space-y-5">
            {departmentRequests.map((request) => {
              const faculty = DEMO_FACULTY.find((item) => item.id === request.facultyId);
              const sections = [...new Set(request.affectedClasses.map((entry) => entry.section))];
              const isActive = activeReviewId === request.id;
              const classesBySection = request.affectedClasses.reduce((groups, entry) => {
                const current = groups.get(entry.section) ?? [];
                groups.set(entry.section, [...current, entry]);
                return groups;
              }, new Map());

              return (
                <article key={request.id} className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 px-5 py-4">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="font-semibold text-slate-900">{faculty?.name ?? "Faculty member"}</h2>
                        <StatusBadge status={request.status} />
                        <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold uppercase text-slate-600">
                          {request.type} absence
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-500">
                        {request.date} · {request.duration || `${request.startTime}${request.endTime ? `–${request.endTime}` : " onward"}`}
                        {" · "}Submitted {request.submissionTimestamp}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => reviewRequest(request)}
                        aria-expanded={isActive}
                        className={`rounded-lg px-3 py-2 text-xs font-semibold ${isActive ? "bg-indigo-100 text-indigo-800" : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"}`}
                      >
                        {isActive ? "Hide details" : "View details"}
                      </button>
                      <button
                        type="button"
                        onClick={() => setDecision(request, "Approved")}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-slate-800 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-900"
                      >
                        <CheckCircle2 size={14} /> Approve
                      </button>
                      <button
                        type="button"
                        onClick={() => setDecision(request, "Rejected")}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        <XCircle size={14} /> Reject
                      </button>
                    </div>
                  </div>

                  {isActive && (
                  <div className="grid gap-5 p-5 lg:grid-cols-[minmax(0,1.3fr)_minmax(280px,.7fr)]">
                    <div className="space-y-4">
                      <dl className="grid gap-3 sm:grid-cols-2">
                        <div className="rounded-lg border border-slate-100 bg-slate-50 p-3">
                          <dt className="text-xs text-slate-500">Absence timing</dt>
                          <dd className="mt-1 text-sm font-medium text-slate-900">
                            {request.type === "regular"
                              ? request.duration
                              : `${request.startTime}${request.endTime ? `–${request.endTime}` : " onward"}`}
                          </dd>
                        </div>
                        {request.category && (
                          <div className="rounded-lg border border-slate-100 bg-slate-50 p-3">
                            <dt className="text-xs text-slate-500">Emergency category</dt>
                            <dd className="mt-1 text-sm font-medium text-slate-900">{request.category}</dd>
                          </div>
                        )}
                        <div className="rounded-lg border border-slate-100 bg-slate-50 p-3 sm:col-span-2">
                          <dt className="text-xs text-slate-500">Reason</dt>
                          <dd className="mt-1 text-sm font-medium text-slate-900">{request.reason || "—"}</dd>
                        </div>
                        <div className="rounded-lg border border-slate-100 bg-slate-50 p-3 sm:col-span-2">
                          <dt className="text-xs text-slate-500">Affected sections</dt>
                          <dd className="mt-1 text-sm font-medium text-slate-900">
                            {sections.length ? sections.map((section) => `Section ${section}`).join(", ") : "No scheduled classes"}
                          </dd>
                        </div>
                      </dl>

                      <section>
                        <h3 className="mb-2 text-sm font-semibold text-slate-900">
                          Affected Classes &amp; Periods ({request.affectedClasses.length})
                        </h3>
                        {request.affectedClasses.length ? (
                          <div className="space-y-3">
                            {[...classesBySection.entries()].map(([sectionName, classes]) => (
                              <div key={sectionName} className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                                <h4 className="mb-2 text-xs font-semibold text-slate-700">Section {sectionName}</h4>
                                <div className="space-y-2">
                                  {classes.map((entry) => (
                                    <div key={entry.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white px-3 py-2.5">
                                      <div>
                                        <p className="text-sm font-medium text-slate-900">{entry.subjectName}</p>
                                        <p className="mt-0.5 text-xs text-slate-500">{entry.subjectCode} · Period {entry.period}</p>
                                      </div>
                                      <div className="flex flex-wrap gap-3 text-xs text-slate-600">
                                        <span className="inline-flex items-center gap-1"><Clock3 size={12} />{entry.startTime}–{entry.endTime}</span>
                                        <span className="inline-flex items-center gap-1"><MapPin size={12} />{entry.roomName}</span>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm text-slate-600">
                            No classes are scheduled in the selected window.
                          </p>
                        )}
                      </section>
                    </div>

                    <aside className="space-y-4">
                      <div className="rounded-lg border border-indigo-100 bg-indigo-50/60 p-4">
                        <h3 className="text-sm font-semibold text-slate-900">Recommendation / Adjustment Preview</h3>
                        <p className="mt-2 text-sm leading-6 text-slate-700">{request.recommendationPreview}</p>
                        <p className="mt-2 text-xs text-slate-500">Preview only; no timetable allocation is changed.</p>
                      </div>

                      <div className="rounded-lg border border-slate-200 p-4">
                        <label htmlFor={`remarks-${request.id}`} className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-900">
                          <MessageSquareText size={15} /> HOD Remarks
                        </label>
                        <textarea
                          id={`remarks-${request.id}`}
                          rows={3}
                          value={remarks[request.id] ?? request.remarks}
                          onChange={(event) => setRemarks((previous) => ({ ...previous, [request.id]: event.target.value }))}
                          placeholder="Add review remarks..."
                          className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-800 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                        />
                        <button
                          type="button"
                          onClick={() => saveRemarks(request)}
                          className="mt-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                        >
                          Save Remarks
                        </button>
                      </div>
                    </aside>
                  </div>
                  )}
                </article>
              );
            })}
          </div>
        ) : (
          <EmptyState
            title="No absence requests for this department"
            description="This frontend preview currently has no demo absence review records for the selected department."
          />
        )}
      </div>
    </div>
  );
}
