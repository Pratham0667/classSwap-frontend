import { ArrowLeft, KeyRound } from "lucide-react";
import { Link } from "react-router-dom";

const cardClassName = "w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8";

export default function ResetPasswordPage() {
  return (
    <section className={cardClassName}>
      <span className="mb-4 inline-flex rounded-xl bg-slate-100 p-2.5 text-slate-700">
        <KeyRound size={22} />
      </span>
      <h1 className="text-2xl font-bold tracking-tight text-slate-900">Reset password</h1>
      <p role="status" className="mt-3 text-sm leading-6 text-slate-600">
        Password reset is not available in this frontend preview.
      </p>
      <Link
        to="/forgot-password"
        className="mt-6 inline-flex items-center gap-2 text-sm font-medium text-slate-700 hover:text-slate-950"
      >
        <ArrowLeft size={16} />
        Back to Forgot Password
      </Link>
    </section>
  );
}
