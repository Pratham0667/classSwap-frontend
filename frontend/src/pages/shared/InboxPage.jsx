import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { RefreshCw, Search } from "lucide-react";
import PageHeader from "../../components/layout/PageHeader.jsx";
import AlertBanner from "../../components/common/AlertBanner.jsx";
import ConfirmModal from "../../components/common/ConfirmModal.jsx";
import EmptyState from "../../components/common/EmptyState.jsx";
import LoadingState from "../../components/common/LoadingState.jsx";
import StatusBadge from "../../components/common/StatusBadge.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import {
  acceptSubstitutionRequest,
  declineSubstitutionRequest,
  getSubstitutionRequests,
} from "../../services/requestService.js";
import { extractList, formatTimeRange } from "../../utils/dataHelpers.js";

const TABS = [
  { id: "pending", label: "Pending Requests" },
  { id: "accepted", label: "Accepted Requests" },
  { id: "declined", label: "Declined Requests" },
];

export default function InboxPage() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = searchParams.get("status");
  const [activeTab, setActiveTab] = useState(
    TABS.some((tab) => tab.id === initialTab) ? initialTab : "pending",
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [dateFilter, setDateFilter] = useState("");
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState(null);

  const [modalState, setModalState] = useState({ open: false, mode: null, request: null });
  const [submittingId, setSubmittingId] = useState(null);
  const [modalError, setModalError] = useState("");

  const isFaculty = user?.role === "faculty";

  const loadRequests = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await getSubstitutionRequests({
        status: isFaculty ? activeTab : undefined,
        date: dateFilter || undefined,
      });
      setRequests(extractList(data, ["requests", "items", "data"]));
    } catch (err) {
      setRequests([]);
      setError(err.message || "Unable to load substitution requests.");
    } finally {
      setLoading(false);
    }
  }, [activeTab, dateFilter, isFaculty]);

  useEffect(() => {
    loadRequests();
  }, [loadRequests]);

  function handleTabChange(tabId) {
    setActiveTab(tabId);
    const next = new URLSearchParams(searchParams);
    next.set("status", tabId);
    setSearchParams(next, { replace: true });
  }

  const filteredRequests = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return requests.filter((item) => {
      const status = String(item.status ?? "pending").toLowerCase();
      if (isFaculty && status !== activeTab && !(activeTab === "declined" && status === "rejected")) {
        return false;
      }
      if (dateFilter) {
        const scheduledDate = item.scheduled_date ?? item.date ?? "";
        if (scheduledDate && scheduledDate !== dateFilter) return false;
      }
      if (!q) return true;
      const haystack = [
        item.subject_name,
        item.subject,
        item.section_name,
        item.section,
        item.classroom,
        item.room,
        item.original_faculty,
        item.faculty_name,
        item.instructions,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [requests, searchQuery, dateFilter, isFaculty, activeTab]);

  async function handleConfirmAction(reason) {
    const { mode, request } = modalState;
    if (!request || submittingId) return;
    const requestId = request.id ?? request.request_id;
    setSubmittingId(requestId);
    setModalError("");
    try {
      if (mode === "accept") {
        await acceptSubstitutionRequest(requestId);
        setFeedback({
          variant: "success",
          title: "Request accepted",
          message: `Confirmed acceptance for ${request.subject_name ?? request.subject ?? "substitution"}.`,
        });
      } else {
        await declineSubstitutionRequest(requestId, { reason });
        setFeedback({
          variant: "info",
          title: "Request declined",
          message: "Decline reason submitted for HOD review.",
        });
      }
      setModalState({ open: false, mode: null, request: null });
      await loadRequests();
    } catch (err) {
      setModalError(err.message || "Could not process request response.");
    } finally {
      setSubmittingId(null);
    }
  }

  return (
    <div className="min-h-full bg-slate-50">
      <div className="mx-auto w-full max-w-[1500px] p-4 sm:p-6 lg:p-8">
        <PageHeader
          title={isFaculty ? "Substitution Requests" : "Substitution Activity & Requests"}
          description={
            isFaculty
              ? "Manage incoming substitution requests across pending, accepted, and declined tabs."
              : "Review substitution requests relevant to your role."
          }
          action={
            <button
              type="button"
              onClick={loadRequests}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50"
            >
              <RefreshCw size={16} aria-hidden="true" /> Refresh
            </button>
          }
        />

        {isFaculty && (
          <div
            className="mb-4 flex flex-wrap gap-2 rounded-xl border border-slate-200 bg-white p-2 shadow-sm"
            role="tablist"
            aria-label="Substitution request status"
          >
            {TABS.map((tab) => {
              const selected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => handleTabChange(tab.id)}
                  className={`rounded-lg px-4 py-2 text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                    selected
                      ? "bg-indigo-600 text-white shadow-sm"
                      : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        )}

        <div className="mb-6 flex flex-wrap items-end gap-3 rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
          <label className="min-w-60 flex-1 text-xs font-semibold uppercase tracking-wide text-slate-500">
            Search
            <div className="relative mt-1">
              <Search size={15} className="pointer-events-none absolute left-3 top-2.5 text-slate-400" aria-hidden="true" />
              <input
                type="search"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder="Subject, section, room, or faculty..."
                className="block w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm font-normal normal-case text-slate-800"
              />
            </div>
          </label>
          <label className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Scheduled Date
            <input
              type="date"
              value={dateFilter}
              onChange={(event) => setDateFilter(event.target.value)}
              className="mt-1 block rounded-lg border border-slate-300 px-3 py-2 text-sm font-normal normal-case text-slate-800"
            />
          </label>
          {(searchQuery || dateFilter) && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                setDateFilter("");
              }}
              className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50"
            >
              Clear filters
            </button>
          )}
        </div>

        {feedback && (
          <AlertBanner
            variant={feedback.variant}
            title={feedback.title}
            message={feedback.message}
            className="mb-6"
          />
        )}

        {error && <AlertBanner variant="warning" title="Data availability" message={error} className="mb-6" />}

        {loading ? (
          <LoadingState label="Loading substitution requests..." />
        ) : filteredRequests.length ? (
          <div className="space-y-4">
            {filteredRequests.map((request, index) => {
              const reqId = request.id ?? request.request_id ?? index;
              const status = String(request.status ?? "pending").toLowerCase();
              const canRespond = isFaculty && status === "pending";
              const busy = submittingId === reqId;

              return (
                <article
                  key={reqId}
                  className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-slate-300"
                >
                  <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <h2 className="text-base font-semibold text-slate-900">
                          {request.subject_name ?? request.subject ?? "Substitution Request"}
                        </h2>
                        <StatusBadge status={status} />
                      </div>
                      <dl className="grid grid-cols-1 gap-x-6 gap-y-1.5 text-sm text-slate-600 sm:grid-cols-2 lg:grid-cols-3">
                        <div>
                          <dt className="inline text-slate-400">Request Date: </dt>
                          <dd className="inline font-medium text-slate-800">
                            {request.request_date ?? request.created_at?.slice(0, 10) ?? "—"}
                          </dd>
                        </div>
                        <div>
                          <dt className="inline text-slate-400">Teaching Date: </dt>
                          <dd className="inline font-medium text-slate-800">
                            {request.scheduled_date ?? request.date ?? "—"}
                          </dd>
                        </div>
                        <div>
                          <dt className="inline text-slate-400">Period &amp; Time: </dt>
                          <dd className="inline font-medium text-slate-800">
                            Period {request.period ?? request.period_number ?? "—"} ({formatTimeRange(request)})
                          </dd>
                        </div>
                        <div>
                          <dt className="inline text-slate-400">Section: </dt>
                          <dd className="inline font-medium text-slate-800">
                            {request.section_name ?? request.section ?? "—"}
                          </dd>
                        </div>
                        <div>
                          <dt className="inline text-slate-400">Classroom: </dt>
                          <dd className="inline font-medium text-slate-800">
                            {request.classroom ?? request.room ?? "—"}
                          </dd>
                        </div>
                        {(request.original_faculty || request.faculty_name) && (
                          <div>
                            <dt className="inline text-slate-400">Original Faculty: </dt>
                            <dd className="inline font-medium text-slate-800">
                              {request.original_faculty ?? request.faculty_name}
                            </dd>
                          </div>
                        )}
                      </dl>
                      {request.instructions && (
                        <p className="rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600">
                          <strong>Details:</strong> {request.instructions}
                        </p>
                      )}
                      {request.decline_reason && (
                        <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700">
                          <strong>Decline reason:</strong> {request.decline_reason}
                        </p>
                      )}
                    </div>

                    {canRespond && (
                      <div className="flex shrink-0 flex-wrap gap-2">
                        <button
                          type="button"
                          disabled={Boolean(submittingId)}
                          onClick={() => {
                            setModalError("");
                            setModalState({ open: true, mode: "accept", request });
                          }}
                          className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:opacity-50"
                        >
                          {busy ? "Processing..." : "Accept Request"}
                        </button>
                        <button
                          type="button"
                          disabled={Boolean(submittingId)}
                          onClick={() => {
                            setModalError("");
                            setModalState({ open: true, mode: "decline", request });
                          }}
                          className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:opacity-50"
                        >
                          Decline Request
                        </button>
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <EmptyState
            title={`No ${isFaculty ? activeTab : ""} substitution requests`}
            description="No substitution requests match your current filter criteria."
          />
        )}
      </div>

      <ConfirmModal
        open={modalState.open}
        title={modalState.mode === "accept" ? "Accept substitution request?" : "Decline substitution request"}
        description={
          modalState.request
            ? `${modalState.request.subject_name ?? modalState.request.subject ?? "Class"} · ${
                modalState.request.scheduled_date ?? modalState.request.date ?? ""
              } · Period ${modalState.request.period ?? modalState.request.period_number ?? "—"}`
            : ""
        }
        confirmLabel={modalState.mode === "accept" ? "Confirm Accept" : "Submit Decline"}
        confirmVariant={modalState.mode === "decline" ? "danger" : "primary"}
        requireReason={modalState.mode === "decline"}
        reasonLabel="Reason for declining (sent to HOD)"
        reasonPlaceholder="Explain why you cannot take this substitution..."
        submitting={Boolean(submittingId)}
        error={modalError}
        onConfirm={handleConfirmAction}
        onClose={() => !submittingId && setModalState({ open: false, mode: null, request: null })}
      />
    </div>
  );
}
