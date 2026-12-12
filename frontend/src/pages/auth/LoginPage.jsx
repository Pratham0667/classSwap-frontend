import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Eye, EyeOff, Loader2, ShieldCheck } from "lucide-react";
import { useAuth } from "../../context/AuthContext.jsx";
import { login as loginRequest, verifyMfa } from "../../services/authService.js";
import { isRequired } from "../../utils/validation.js";

function routeForUser(user, departments = []) {
  if (departments.length > 1 && !user?.selected_department) {
    return "/department/select";
  }
  if (user?.role === "dean") return "/dean";
  if (user?.role === "hod") return "/hod";
  if (user?.role === "faculty") return "/faculty";
  if (user?.role === "student") return "/student";
  return "/dashboard";
}

export default function LoginPage() {
  const navigate = useNavigate();
  const { setUser, syncDepartments } = useAuth();

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const [mfaChallenge, setMfaChallenge] = useState(null);
  const [mfaCode, setMfaCode] = useState("");

  async function completeLogin(payload) {
    const authenticatedUser = payload?.user ?? payload;
    if (!authenticatedUser?.role) {
      throw new Error("Authentication succeeded, but no user role was returned.");
    }
    setUser(authenticatedUser);
    const list = await syncDepartments(authenticatedUser);
    navigate(routeForUser(authenticatedUser, list), { replace: true });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (submitting) return;

    const errors = {};
    if (!isRequired(identifier)) errors.identifier = "Email or username is required.";
    if (!isRequired(password)) errors.password = "Password is required.";
    setFieldErrors(errors);
    if (Object.keys(errors).length) return;

    setSubmitting(true);
    setError("");
    try {
      const result = await loginRequest({
        email: identifier.trim(),
        username: identifier.trim(),
        password,
      });

      if (result?.requires_mfa || result?.mfa_required || result?.requires_2fa || result?.requires_verification) {
        setMfaChallenge({
          challenge_token: result.challenge_token ?? result.temp_token ?? result.token ?? "",
          method: result.mfa_method ?? "Microsoft Authenticator",
          message:
            result.message ??
            "Enter the 6-digit verification code from Microsoft Authenticator to complete HOD sign-in.",
        });
        setPassword("");
        return;
      }

      await completeLogin(result);
    } catch (err) {
      setError(err.message || "Invalid credentials or unable to sign in.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleMfaSubmit(event) {
    event.preventDefault();
    if (submitting) return;

    const trimmedCode = mfaCode.trim();
    if (!/^\d{6}$/.test(trimmedCode)) {
      setError("Enter a valid 6-digit verification code from Microsoft Authenticator.");
      return;
    }

    setSubmitting(true);
    setError("");
    try {
      const result = await verifyMfa({
        email: identifier.trim(),
        challenge_token: mfaChallenge.challenge_token,
        code: trimmedCode,
        otp: trimmedCode,
      });
      await completeLogin(result);
    } catch (err) {
      setError(err.message || "Verification code is invalid or expired.");
    } finally {
      setSubmitting(false);
    }
  }

  function handlePreview(previewUser, targetRoute) {
    setUser(previewUser);
    navigate(targetRoute);
  }

  if (mfaChallenge) {
    return (
      <form onSubmit={handleMfaSubmit} noValidate className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="mb-4 flex items-center gap-3">
          <span className="rounded-xl bg-indigo-50 p-2.5 text-indigo-700">
            <ShieldCheck size={22} aria-hidden="true" />
          </span>
          <div>
            <h1 className="text-xl font-bold text-slate-900">Two-Step Verification</h1>
            <p className="text-xs text-slate-500">{mfaChallenge.method}</p>
          </div>
        </div>
        <p className="mb-5 text-sm text-slate-600">{mfaChallenge.message}</p>

        <label className="mb-1.5 block text-sm font-medium text-slate-700" htmlFor="mfa-code">
          6-Digit Verification Code
        </label>
        <input
          id="mfa-code"
          type="text"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={6}
          required
          value={mfaCode}
          onChange={(event) => {
            setMfaCode(event.target.value.replace(/\D/g, ""));
            if (error) setError("");
          }}
          placeholder="000000"
          className="mb-4 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-center text-lg font-semibold tracking-widest text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
        />

        {error && (
          <p role="alert" className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
            {error}
          </p>
        )}

        <button
          disabled={submitting}
          className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 font-medium text-white hover:bg-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:opacity-50"
          type="submit"
        >
          {submitting && <Loader2 size={16} className="animate-spin" aria-hidden="true" />}
          {submitting ? "Verifying..." : "Verify & Sign in"}
        </button>

        <button
          type="button"
          disabled={submitting}
          onClick={() => {
            setMfaChallenge(null);
            setMfaCode("");
            setError("");
          }}
          className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
        >
          <ArrowLeft size={15} aria-hidden="true" />
          Back to sign in
        </button>
      </form>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
      <div className="mb-1 text-sm font-bold text-indigo-700">ClassSwap</div>
      <h1 className="text-2xl font-bold text-slate-900">Sign in to ClassSwap</h1>
      <p className="mb-6 mt-1.5 text-sm text-slate-500">Use your institution email or username.</p>

      <div className="mb-4">
        <label className="mb-1 block text-sm font-medium text-slate-700" htmlFor="email">
          Email or Username
        </label>
        <input
          id="email"
          type="text"
          autoComplete="username"
          required
          value={identifier}
          onChange={(event) => {
            setIdentifier(event.target.value);
            if (fieldErrors.identifier) setFieldErrors((prev) => ({ ...prev, identifier: "" }));
          }}
          aria-invalid={Boolean(fieldErrors.identifier)}
          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
        />
        {fieldErrors.identifier && (
          <p role="alert" className="mt-1 text-xs font-medium text-rose-600">
            {fieldErrors.identifier}
          </p>
        )}
      </div>

      <div className="mb-4">
        <label className="mb-1 block text-sm font-medium text-slate-700" htmlFor="password">
          Password
        </label>
        <div className="relative">
          <input
            id="password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            required
            value={password}
            onChange={(event) => {
              setPassword(event.target.value);
              if (fieldErrors.password) setFieldErrors((prev) => ({ ...prev, password: "" }));
            }}
            aria-invalid={Boolean(fieldErrors.password)}
            className="w-full rounded-lg border border-slate-300 py-2 pl-3 pr-10 text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? "Hide password" : "Show password"}
            className="absolute right-2.5 top-2 rounded p-1 text-slate-400 hover:text-slate-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
          >
            {showPassword ? <EyeOff size={17} aria-hidden="true" /> : <Eye size={17} aria-hidden="true" />}
          </button>
        </div>
        {fieldErrors.password && (
          <p role="alert" className="mt-1 text-xs font-medium text-rose-600">
            {fieldErrors.password}
          </p>
        )}
      </div>

      {error && (
        <p role="alert" className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
          {error}
        </p>
      )}

      <button
        disabled={submitting}
        className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 font-medium text-white hover:bg-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:opacity-50"
        type="submit"
      >
        {submitting && <Loader2 size={16} className="animate-spin" aria-hidden="true" />}
        {submitting ? "Signing in..." : "Sign in"}
      </button>

      {import.meta.env.DEV && (
        <div className="mt-5 border-t border-slate-200 pt-4">
          <p className="mb-3 text-xs text-amber-700">Development preview only. This does not authenticate with the backend.</p>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <button
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              type="button"
              onClick={() => handlePreview({ name: "Dean Preview", role: "dean" }, "/dean")}
            >
              Preview Dean dashboard
            </button>
            <button
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              type="button"
              onClick={() =>
                handlePreview(
                  { name: "HOD Preview", role: "hod", department_name: "Computer Science" },
                  "/hod",
                )
              }
            >
              Preview HOD dashboard
            </button>
            <button
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              type="button"
              onClick={() =>
                handlePreview(
                  { name: "Faculty Preview", role: "faculty", department_name: "Computer Science" },
                  "/faculty",
                )
              }
            >
              Preview Faculty dashboard
            </button>
            <button
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              type="button"
              onClick={() =>
                handlePreview(
                  {
                    name: "Student Preview",
                    role: "student",
                    department_name: "Computer Science",
                    year: 3,
                    semester: 5,
                    section: "A",
                  },
                  "/student",
                )
              }
            >
              Preview Student dashboard
            </button>
          </div>
        </div>
      )}
    </form>
  );
}
