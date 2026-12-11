import { AlertTriangle, CheckCircle2, Info, XCircle } from "lucide-react";

const VARIANTS = {
  warning: {
    container: "border-amber-200 bg-amber-50 text-amber-900",
    Icon: AlertTriangle,
  },
  error: {
    container: "border-rose-200 bg-rose-50 text-rose-900",
    Icon: XCircle,
  },
  success: {
    container: "border-emerald-200 bg-emerald-50 text-emerald-900",
    Icon: CheckCircle2,
  },
  info: {
    container: "border-blue-200 bg-blue-50 text-blue-900",
    Icon: Info,
  },
};

export default function AlertBanner({ variant = "warning", title, message, children, className = "" }) {
  const { container, Icon } = VARIANTS[variant] ?? VARIANTS.warning;
  const role = variant === "error" || variant === "warning" ? "alert" : "status";

  return (
    <div role={role} className={`flex items-start gap-3 rounded-xl border p-4 text-sm ${container} ${className}`}>
      <Icon className="mt-0.5 shrink-0" size={18} aria-hidden="true" />
      <div className="min-w-0 flex-1">
        {title && <strong className="block font-semibold">{title}</strong>}
        {message && <p className={title ? "mt-1" : ""}>{message}</p>}
        {children}
      </div>
    </div>
  );
}
