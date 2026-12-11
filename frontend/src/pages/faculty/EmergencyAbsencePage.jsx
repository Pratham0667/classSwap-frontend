import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { AlertTriangle, Clock3, MapPin } from "lucide-react";
import PageHeader from "../../components/layout/PageHeader.jsx";
import AlertBanner from "../../components/common/AlertBanner.jsx";
import ConfirmModal from "../../components/common/ConfirmModal.jsx";
import EmptyState from "../../components/common/EmptyState.jsx";
import LoadingState from "../../components/common/LoadingState.jsx";
import StatusBadge from "../../components/common/StatusBadge.jsx";
import { getAffectedClassesPreview, submitEmergencyAbsence } from "../../services/absenceService.js";
import { extractList, formatTimeRange } from "../../utils/dataHelpers.js";
import { isRequired } from "../../utils/validation.js";

const EMERGENCY_CATEGORIES = [
  "Medical Emergency",
  "Family Emergency",
  "Travel / Transit Disruption",
  "Urgent Official Duty",
  "Other",
];

export default function EmergencyAbsencePage() {
  const today = new Date().toISOString().slice(0, 10);
  const [date, setDate] = useState(today);
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [affectedPeriod, setAffectedPeriod] = useState("");
  const [category, setCategory] = useState("Medical Emergency");
  const [reason, setReason] = useState("");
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
    if (!date || (!startTime && !affectedPeriod)) {
      setAffectedClasses([]);
      setPreviewError("");
      return undefined;
    }

    setPreviewLoading(true);
    setPreviewError("");
    getAffectedClassesPreview({
      date,
      start_time: startTime || undefined,
      end_time: endTime || undefined,
      period: affectedPeriod || undefined,
      emergency: "true",
    })
      .then((data) => {
        if (!active) return;
        setAffectedClasses(extractList(data, ["affected_classes", "classes", "entries", "data"]));
      })
      .catch((err) => {
        if (!active) return;
        setAffectedClasses([]);
        setPreviewError(err.message || "Unable to fetch affected classes from the backend.");
      })
      .finally(() => {
        if (active) setPreviewLoading(false);
      });

    return () => {
      active = false;
    };
  }, [date, startTime, endTime, affectedPeriod]);

  const groupedBySection = useMemo(() => {
    const groups = new Map();
    affectedClasses.forEach((entry) => {
      const sectionKey = entry.section_name ?? entry.section ?? "Unassigned Section";
      if (!groups.has(sectionKey)) groups.set(sectionKey, []);
      groups.get(sectionKey).push(entry);
    });
    return Array.from(groups.entries());
  }, [affectedClasses]);

  function validateForm() {
    const errors = {};
    if (!isRequired(date)) errors.date = "Absence date is required.";
    if (!isRequired(startTime) && !isRequired(affectedPeriod)) {
      errors.startTime = "Provide an effective start time or affected period.";
    }
    if (startTime && endTime && endTime <= startTime) {
      errors.endTime = "End time must be after start time.";
    }
    if (!isRequired(category)) errors.category = "Emergency category is required.";
    if (!isRequired(reason)) errors.reason = "Please provide emergency details.";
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
      const result = await submitEmergencyAbsence({
        date,
        absence_date: date,
        start_time: startTime || undefined,
        end_time: endTime || undefined,
        affected_period: affectedPeriod ? Number(affectedPeriod) : undefined,
        category,
        reason: reason.trim(),
      });
      setSubmissionResult(result ?? { status: "pending_hod_action" });
      setConfirmOpen(false);
      setReason("");
    } catch (err) {
      setSubmitError(err.message || "Failed to submit emergency absence.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-full bg-slate-50">
      <div className="mx-auto w-full max-w-[1500px] p-4 sm:p-6 lg:p-8">
        <PageHeader
          title="Emergency Absence"
          description="Report immediate or unexpected unavailability and review affected classes grouped by section."
          action={
            <Link
              to="/absence"
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50"
            >
              Regular Planned Absence
            </Link>
          }
        />

        {submissionResult && (
          <AlertBanner
            variant="warning"
            title="Emergency absence submitted"
            message={`Status: ${submissionResult.status ?? "Submitted — pending HOD/Admin action"}.`}
            className="mb-6"
          >
            <div className="mt-2 flex flex-wrap gap-3 text-xs">
              {submissionResult.id && <span className="font-medium">Reference ID: #{submissionResult.id}</span>}
              <Link to="/faculty/affected-classes" className="font-semibold underline">
                View affected classes &amp; coverage status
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
            <div className="flex items-center gap-2">
              <span className="rounded-lg bg-rose-50 p-2 text-rose-600">
                <AlertTriangle size={18} aria-hidden="true" />
              </span>
              <div>
                <h2 className="font-semibold text-slate-900">Emergency Unavailability Details</h2>
                <p className="text-xs text-slate-500">Separate urgent workflow for immediate class coverage</p>
              </div>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label htmlFor="emergency-date" className="block text-sm font-medium text-slate-700">
                  Absence Date <span className="text-rose-600">*</span>
                </label>
                <input
                  id="emergency-date"
                  type="date"
                  required
                  value={date}
                  onChange={(event) => setDate(event.target.value)}
                  className="mt-1.5 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-800 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
                {fieldErrors.date && (
                  <p role="alert" className="mt-1 text-xs font-medium text-rose-600">
                    {fieldErrors.date}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="emergency-start" className="block text-sm font-medium text-slate-700">
                  Effective Start Time
                </label>
                <input
                  id="emergency-start"
                  type="time"
                  value={startTime}
                  onChange={(event) => {
                    setStartTime(event.target.value);
                    if (fieldErrors.startTime) setFieldErrors((prev) => ({ ...prev, startTime: "" }));
                  }}
                  className="mt-1.5 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-800 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>

              <div>
                <label htmlFor="emergency-end" className="block text-sm font-medium text-slate-700">
                  End Time (Optional)
                </label>
                <input
                  id="emergency-end"
                  type="time"
                  value={endTime}
                  onChange={(event) => {
                    setEndTime(event.target.value);
                    if (fieldErrors.endTime) setFieldErrors((prev) => ({ ...prev, endTime: "" }));
                  }}
                  className="mt-1.5 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-800 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
                {fieldErrors.endTime && (
                  <p role="alert" className="mt-1 text-xs font-medium text-rose-600">
                    {fieldErrors.endTime}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="emergency-period" className="block text-sm font-medium text-slate-700">
                  Affected Period (Optional)
                </label>
                <select
                  id="emergency-period"
                  value={affectedPeriod}
                  onChange={(event) => {
                    setAffectedPeriod(event.target.value);
                    if (fieldErrors.startTime) setFieldErrors((prev) => ({ ...prev, startTime: "" }));
                  }}
                  className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                >
                  <option value="">All periods from start time</option>
                  {[1, 2, 3, 4, 5, 6, 7, 8].map((period) => (
                    <option key={period} value={period}>
                      Period {period}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="emergency-category" className="block text-sm font-medium text-slate-700">
                  Emergency Category <span className="text-rose-600">*</span>
                </label>
                <select
                  id="emergency-category"
                  value={category}
                  onChange={(event) => setCategory(event.target.value)}
                  className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                >
                  {EMERGENCY_CATEGORIES.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </div>

              {fieldErrors.startTime && (
                <p role="alert" className="sm:col-span-2 text-xs font-medium text-rose-600">
                  {fieldErrors.startTime}
                </p>
              )}

              <div className="sm:col-span-2">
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
                    if (fieldErrors.reason) setFieldErrors((prev) => ({ ...prev, reason: "" }));
                  }}
                  placeholder="Describe the emergency situation briefly for HOD review..."
                  className="mt-1.5 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-800 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
                {fieldErrors.reason && (
                  <p role="alert" className="mt-1 text-xs font-medium text-rose-600">
                    {fieldErrors.reason}
                  </p>
                )}
              </div>
            </div>

            {submitError && (
              <AlertBanner variant="error" title="Submission failed" message={submitError} className="mt-4" />
            )}

            <div className="mt-6 flex justify-end">
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 rounded-lg bg-rose-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-rose-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 disabled:opacity-50"
              >
                <AlertTriangle size={16} aria-hidden="true" /> Review &amp; Submit Emergency Absence
              </button>
            </div>
          </form>

          <section className="rounded-xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-100 px-5 py-4">
              <h2 className="font-semibold text-slate-900">Affected Classes Grouped by Section</h2>
              <p className="mt-1 text-xs text-slate-500">
                Review classes impacted by your emergency absence prior to submission
              </p>
            </div>

            <div className="p-5">
              {!startTime && !affectedPeriod ? (
                <EmptyState
                  title="Enter start time or affected period"
                  description="Specify when your unavailability starts to load affected classes grouped by section."
                />
              ) : previewLoading ? (
                <LoadingState label="Loading affected classes..." />
              ) : previewError ? (
                <AlertBanner variant="warning" title="Affected classes preview unavailable" message={previewError} />
              ) : groupedBySection.length ? (
                <div className="space-y-4">
                  {groupedBySection.map(([sectionName, classes]) => (
                    <div key={sectionName} className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                      <div className="mb-2.5 flex items-center justify-between">
                        <h3 className="text-sm font-semibold text-slate-900">{sectionName}</h3>
                        <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-medium text-slate-600 border border-slate-200">
                          {classes.length} class(es)
                        </span>
                      </div>
                      <div className="space-y-2">
                        {classes.map((entry, idx) => (
                          <div
                            key={entry.id ?? idx}
                            className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-xs"
                          >
                            <div>
                              <p className="font-semibold text-slate-800">
                                {entry.subject_name ?? entry.subject ?? "Subject"}
                              </p>
                              <div className="mt-0.5 flex flex-wrap gap-3 text-slate-500">
                                <span className="inline-flex items-center gap-1">
                                  <Clock3 size={12} aria-hidden="true" />
                                  Period {entry.period ?? entry.period_number ?? "—"} ({formatTimeRange(entry)})
                                </span>
                                <span className="inline-flex items-center gap-1">
                                  <MapPin size={12} aria-hidden="true" />
                                  {entry.classroom ?? entry.room ?? "—"}
                                </span>
                              </div>
                            </div>
                            <StatusBadge status="emergency" label="Impacted" />
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <EmptyState
                  title="No affected classes returned"
                  description="No classes match the selected emergency window."
                />
              )}
            </div>
          </section>
        </div>
      </div>

      <ConfirmModal
        open={confirmOpen}
        title="Confirm emergency absence submission"
        description="Submitting an emergency absence notifies the HOD/Admin for urgent coverage."
        confirmLabel="Submit Emergency Absence"
        confirmVariant="danger"
        submitting={submitting}
        error={submitError}
        onConfirm={handleConfirmSubmit}
        onClose={() => !submitting && setConfirmOpen(false)}
      >
        <dl className="grid grid-cols-1 gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-xs text-slate-500">Date</dt>
            <dd className="font-medium text-slate-900">{date}</dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Category</dt>
            <dd className="font-medium text-slate-900">{category}</dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Effective From</dt>
            <dd className="font-medium text-slate-900">
              {startTime || (affectedPeriod ? `Period ${affectedPeriod}` : "—")}
              {endTime ? ` to ${endTime}` : ""}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Impacted Sections</dt>
            <dd className="font-medium text-slate-900">
              {previewError ? "Preview unavailable" : `${groupedBySection.length} section(s)`}
            </dd>
          </div>
        </dl>
      </ConfirmModal>
    </div>
  );
}
