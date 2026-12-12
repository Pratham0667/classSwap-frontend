import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Bell, ChevronRight } from "lucide-react";
import { useAuth } from "../../context/AuthContext.jsx";
import { getNotifications, markNotificationRead } from "../../services/notificationService.js";
import { extractList, firstDateValue } from "../../utils/dataHelpers.js";

function targetForNotification(item, role) {
  if (item?.link) return item.link;
  const type = String(item?.type ?? item?.category ?? "").toLowerCase();
  const date = firstDateValue(item);
  if (role === "student") return date ? `/student/changes?date=${encodeURIComponent(date)}` : "/student/changes";
  if (role === "faculty") {
    if (type.includes("request") || type.includes("substitution")) return "/inbox";
    if (type.includes("comp")) return "/faculty/compensation";
    if (type.includes("absence") || type.includes("affected")) return "/faculty/affected-classes";
    if (type.includes("timetable") || type.includes("adjustment")) {
      return date ? `/timetable?date=${encodeURIComponent(date)}` : "/timetable";
    }
  }
  return "/notifications";
}

export default function NotificationBell() {
  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const containerRef = useRef(null);

  const [open, setOpen] = useState(false);
  const [items, setItems] = useState([]);
  const [loaded, setLoaded] = useState(false);

  const fetchLatest = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      const data = await getNotifications({ limit: 5 });
      setItems(extractList(data, ["notifications", "items", "data"]));
    } catch {
      setItems([]);
    } finally {
      setLoaded(true);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    fetchLatest();
  }, [fetchLatest]);

  useEffect(() => {
    if (!open) return undefined;
    function handleOutside(event) {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setOpen(false);
      }
    }
    function handleEsc(event) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", handleOutside);
    window.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      window.removeEventListener("keydown", handleEsc);
    };
  }, [open]);

  const unreadCount = items.filter((item) => item.is_read === false || item.read === false).length;

  async function handleItemClick(item) {
    const id = item.id ?? item.notification_id;
    if (id && (item.is_read === false || item.read === false)) {
      try {
        await markNotificationRead(id);
        setItems((prev) =>
          prev.map((entry) =>
            (entry.id ?? entry.notification_id) === id ? { ...entry, is_read: true, read: true } : entry,
          ),
        );
      } catch {
        // Ignore read receipt error during navigation.
      }
    }
    setOpen(false);
    navigate(targetForNotification(item, user?.role));
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => {
          const next = !open;
          setOpen(next);
          if (next) fetchLatest();
        }}
        aria-label={`Notifications${unreadCount ? ` (${unreadCount} unread)` : ""}`}
        aria-expanded={open}
        className="relative inline-flex items-center justify-center rounded-lg p-2 text-slate-600 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
      >
        <Bell size={18} aria-hidden="true" />
        {unreadCount > 0 && (
          <span className="absolute -right-0.5 -top-0.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white">
            {unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 z-40 mt-2 w-80 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg">
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
            <span className="text-sm font-semibold text-slate-900">Notifications</span>
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                navigate("/notifications");
              }}
              className="text-xs font-semibold text-indigo-700 hover:underline"
            >
              View all
            </button>
          </div>
          {items.length ? (
            <div className="max-h-80 divide-y divide-slate-100 overflow-y-auto">
              {items.slice(0, 5).map((item, idx) => {
                const unread = item.is_read === false || item.read === false;
                return (
                  <button
                    key={item.id ?? idx}
                    type="button"
                    onClick={() => handleItemClick(item)}
                    className={`flex w-full items-start gap-2.5 px-4 py-3 text-left hover:bg-slate-50 ${
                      unread ? "bg-indigo-50/40" : ""
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold text-slate-900">
                        {item.title ?? item.message ?? "Notification"}
                      </p>
                      {firstDateValue(item) && (
                        <p className="mt-0.5 text-[11px] text-slate-500">{firstDateValue(item)}</p>
                      )}
                    </div>
                    <ChevronRight size={14} className="mt-0.5 shrink-0 text-slate-300" aria-hidden="true" />
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="px-4 py-6 text-center text-xs text-slate-500">
              {loaded ? "No notifications returned by backend." : "Loading notifications..."}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
