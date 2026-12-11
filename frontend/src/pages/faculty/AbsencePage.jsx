import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { CalendarDays, CheckCircle2, Clock3, MapPin } from "lucide-react";
import PageHeader from "../../components/layout/PageHeader.jsx";
import AlertBanner from "../../components/common/AlertBanner.jsx";
import ConfirmModal from "../../components/common/ConfirmModal.jsx";
import EmptyState from "../../components/common/EmptyState.jsx";
import LoadingState from "../../components/common/LoadingState.jsx";
import StatusBadge from "../../components/common/StatusBadge.jsx";
import { getAffectedClassesPreview, submitAbsence } from "../../services/absenceService.js";
import { extractList, formatTimeRange } from "../../utils/dataHelpers.js";
import { isRequired } from "../../utils/validation.js";

const DURATIONS = ["Forenoon", "Afternoon", "Entire Day"];

export default function AbsencePage() {
  const today = new Date().toISOString().slice(0, 10);
  const [absenceDate, setAbsenceDate] = useState(today);
  const [duration, setDuration] = useState("");
  const [reason, setReason] = useState("");
  const [notes, setNotes] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});

  const [affectedClasses, setAffectedClasses] = useState([]);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewError, setPreviewError] = useState("");

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [submissionResult, setSubmissionResult] = useState(null);

  useEffect(() => {
    let active = true;
    if (!absenceDate || !duration) {
      setAffectedClasses([]);
      setPreviewError("");
      return undefined;
    }

    setPreviewLoading(true);
    setPreviewError("");
    getAffectedClassesPreview({ date: absenceDate, duration })
      .then((data) => {
        if (!active) return;
        setAffectedClasses(extractList(data, ["affected_classes", "classes", "entries", "data"]));
      })
      .catch((err) => {
        if (!active) return;
        setAffectedClasses([]);
        setPreviewError(err.message || "Unable to preview affected classes from the backend.");
      })
      .finally(() => {
        if (active) setPreviewLoading(false);
      });

    return () => {
      active = false;
    };
  }, [absenceDate, duration]);

  function validateForm() {
    const errors = {};
    if (!isRequired(absenceDate)) errors.absenceDate = "Absence date is required.";
    if (!isRequired(duration)) errors.duration = "Please select a duration.";
    if (!isRequired(reason)) errors.reason = "Reason is required for planned absence.";
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  }

  function handleOpenConfirm(event) {
    event.preventDefault();
    setSubmitError("");
    if (validateForm()) {
      setConfirmOpen(true);
    }
  }

  async function handleConfirmSubmit() {
    if (submitting) return;
    setSubmitting(true);
    setSubmitError("");
    try {
      const result = await submitAbsence({
        date: absenceDate,
        absence_date: absenceDate,
        duration,
        reason: reason.trim(),
        notes: notes.trim() || undefined,
      });
      setSubmissionResult(result ?? { status: "pending" });
      setConfirmOpen(false);
      setReason("");
      setNotes("");
    } catch (err) {
      setSubmitError(err.message || "Failed to submit absence request.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-full bg-slate-50">
      <div className="mx-auto w-full max-w-[1500px] p-4 sm:p-6 lg:p-8">
        <PageHeader
          title="Submit Regular Absence"
          description="Report a planned absence for a selected date and duration and review affected classes before submitting."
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
            title="Absence request submitted"
            message={`Request recorded with status: ${submissionResult.status ?? "Pending review"}.`}
            className="mb-6"
          >
            <div className="mt-2 flex flex-wrap items-center gap-3">
              {submissionResult.id && (
                <span className="text-xs font-medium">Reference ID: #{submissionResult.id}</span>
              )}
              <Link
                to="/faculty/affected-classes"
                className="text-xs font-semibold underline hover:text-emerald-950"
              >
                Review affected classes &amp; coverage status
              </Link>
            </div>
          </AlertBanner>
        )}

        <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
          <form
            onSubmit={handleOpenConfirm}
            noValidate
            className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
          >
            <h2 className="font-semibold text-slate-900">Planned Absence Details</h2>
            <p className="mt-1 text-xs text-slate-500">
              All required fields are validated before submission.
            </p>

            <div className="mt-5 space-y-4">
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
                    if (fieldErrors.absenceDate) setFieldErrors((prev) => ({ ...prev, absenceDate: "" }));
                  }}
                  aria-invalid={Boolean(fieldErrors.absenceDate)}
                  className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
                {fieldErrors.absenceDate && (
                  <p role="alert" className="mt-1 text-xs font-medium text-rose-600">
                    {fieldErrors.absenceDate}
                  </p>
                )}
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
                    if (fieldErrors.duration) setFieldErrors((prev) => ({ ...prev, duration: "" }));
                  }}
                  aria-invalid={Boolean(fieldErrors.duration)}
                  className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                >
                  <option value="">Select duration</option>
                  {DURATIONS.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
                {fieldErrors.duration && (
                  <p role="alert" className="mt-1 text-xs font-medium text-rose-600">
                    {fieldErrors.duration}
                  </p>
                )}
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
                    if (fieldErrors.reason) setFieldErrors((prev) => ({ ...prev, reason: "" }));
                  }}
                  placeholder="Provide the reason for your planned absence..."
                  aria-invalid={Boolean(fieldErrors.reason)}
                  className="mt-1.5 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-800 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
                {fieldErrors.reason && (
                  <p role="alert" className="mt-1 text-xs font-medium text-rose-600">
                    {fieldErrors.reason}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="absence-notes" className="block text-sm font-medium text-slate-700">
                  Handover / Teaching Notes (Optional)
                </label>
                <textarea
                  id="absence-notes"
                  rows={2}
                  value={notes}
                  onChange={(event) => setNotes(event.target.value)}
                  placeholder="Optional topic notes or instructions for eligible substitutes..."
                  className="mt-1.5 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-800 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>
            </div>

            {submitError && (
              <AlertBanner variant="error" title="Submission failed" message={submitError} className="mt-4" />
            )}

            <div className="mt-6 flex flex-wrap items-center justify-end gap-3">
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:opacity-50"
              >
                <CheckCircle2 size={16} aria-hidden="true" /> Review &amp; Submit Absence
              </button>
            </div>
          </form>

          <section className="rounded-xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-100 px-5 py-4">
              <h2 className="font-semibold text-slate-900">Affected Classes Preview</h2>
              <p className="mt-1 text-xs text-slate-500">
                Classes scheduled during your selected date and duration returned by the backend
              </p>
            </div>

            <div className="p-5">
              {!absenceDate || !duration ? (
                <EmptyState
                  title="Select date and duration"
                  description="Choose an absence date and duration to preview affected classes."
                />
              ) : previewLoading ? (
                <LoadingState label="Checking affected classes..." />
              ) : previewError ? (
                <AlertBanner variant="warning" title="Affected classes preview unavailable" message={previewError} />
              ) : affectedClasses.length ? (
                <div className="space-y-3">
                  {affectedClasses.map((item, index) => (
                    <div
                      key={item.id ?? index}
                      className="rounded-lg border border-slate-200 bg-slate-50 p-3.5"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <p className="font-semibold text-slate-900">
                            {item.subject_name ?? item.subject ?? "Scheduled Class"}
                          </p>
                          <p className="mt-0.5 text-xs text-slate-600">
                            Section {item.section_name ?? item.section ?? "—"}
                            {item.semester ? ` · Sem ${item.semester}` : ""}
                          </p>
                        </div>
                        <StatusBadge status={item.status ?? "pending"} label={item.status ?? "Will be affected"} />
                      </div>
                      <div className="mt-2 flex flex-wrap gap-4 text-xs text-slate-600">
                        <span className="inline-flex items-center gap-1">
                          <CalendarDays size={13} aria-hidden="true" />
                          Period {item.period ?? item.period_number ?? "—"}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Clock3 size={13} aria-hidden="true" />
                          {formatTimeRange(item)}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <MapPin size={13} aria-hidden="true" />
                          {item.classroom ?? item.room ?? "—"}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <EmptyState
                  title="No affected classes found"
                  description="No classes were returned for the selected date and duration."
                />
              )}
            </div>
          </section>
        </div>
      </div>

      <ConfirmModal
        open={confirmOpen}
        title="Confirm regular absence submission"
        description="Please review your absence summary before submitting to the backend."
        confirmLabel="Confirm & Submit"
        submitting={submitting}
        error={submitError}
        onConfirm={handleConfirmSubmit}
        onClose={() => !submitting && setConfirmOpen(false)}
      >
        <dl className="grid grid-cols-1 gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-xs text-slate-500">Date</dt>
            <dd className="font-medium text-slate-900">{absenceDate}</dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Duration</dt>
            <dd className="font-medium text-slate-900">{duration}</dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="text-xs text-slate-500">Reason</dt>
            <dd className="font-medium text-slate-900">{reason}</dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="text-xs text-slate-500">Affected Classes Returned</dt>
            <dd className="font-medium text-slate-900">
              {previewError ? "Preview unavailable from backend" : `${affectedClasses.length} class(es)`}
            </dd>
          </div>
        </dl>
      </ConfirmModal>
    </div>
  );
}
