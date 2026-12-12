import { useEffect, useState } from "react";
import { Building2, Mail, ShieldCheck, UserRound } from "lucide-react";
import PageHeader from "../../components/layout/PageHeader.jsx";
import AlertBanner from "../../components/common/AlertBanner.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { apiRequest } from "../../services/apiClient.js";

export default function ProfilePage() {
  const { user } = useAuth();
  const [profile, setProfile] = useState(user);
  const [warning, setWarning] = useState("");

  useEffect(() => {
    if (user?.role === "hod") return undefined;
    let active = true;
    apiRequest("/auth/me")
      .then((data) => {
        if (active && data) setProfile(data);
      })
      .catch(() => {
        if (active && user) {
          setWarning("Showing active session profile details; backend profile endpoint is unavailable.");
        }
      });

    return () => {
      active = false;
    };
  }, [user]);

  const current = profile ?? user ?? {};
  const details = [
    ["Full Name", current.name ?? "Signed-in user", UserRound],
    ["Email", current.email ?? "—", Mail],
    ["Role", current.role ? String(current.role).toUpperCase() : "—", ShieldCheck],
    ["Department", current.department_name ?? current.department ?? "—", Building2],
  ];

  if (current.role === "student") {
    details.push(
      ["Year / Semester", [current.year ? `Year ${current.year}` : null, current.semester ? `Sem ${current.semester}` : null].filter(Boolean).join(" · ") || "—", ShieldCheck],
      ["Section", current.section_name ?? current.section ?? "—", Building2],
    );
  }

  return (
    <div className="min-h-full bg-slate-50">
      <div className="mx-auto w-full max-w-[1500px] p-4 sm:p-6 lg:p-8">
        <PageHeader title="Profile" description="View your authenticated account information and role scope." />

        {warning && <AlertBanner variant="info" message={warning} className="mb-6" />}

        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="font-semibold text-slate-900">Account Details</h2>
          <dl className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {details.map(([label, value, _Icon]) => (
              <div key={label} className="rounded-lg border border-slate-100 bg-slate-50 p-4">
                <dt className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <_Icon size={14} aria-hidden="true" />
                  {label}
                </dt>
                <dd className="mt-1.5 text-sm font-semibold text-slate-900">{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </div>
  );
}
