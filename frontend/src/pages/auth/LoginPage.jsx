import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext.jsx";

export default function LoginPage() {
  const navigate = useNavigate();
  const { setUser } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  function handleSubmit(event) {
    event.preventDefault();
    setError("Connect this form to the backend authentication endpoint before using it.");
  }

  function handleDeanPreview() {
    setUser({ name: "Dean Preview", role: "dean" });
    navigate("/dean");
  }

  function handleFacultyPreview() {
    setUser({ name: "Faculty Preview", role: "faculty", department_name: "Computer Science" });
    navigate("/faculty");
  }

  function handleStudentPreview() {
    setUser({ name: "Student Preview", role: "student", department_name: "Computer Science", year: 3, semester: 5, section: "A" });
    navigate("/student");
  }

  return (
    <form onSubmit={handleSubmit} className="w-full max-w-md rounded-2xl bg-white p-8 shadow-sm">
      <h1 className="text-2xl font-bold text-slate-900">Sign in to ClassSwap</h1>
      <p className="mb-6 mt-2 text-sm text-slate-500">Use your institution account.</p>
      <label className="mb-1 block text-sm font-medium" htmlFor="email">Email</label>
      <input id="email" type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} className="mb-4 w-full rounded-lg border border-slate-300 px-3 py-2" />
      <label className="mb-1 block text-sm font-medium" htmlFor="password">Password</label>
      <input id="password" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} className="mb-4 w-full rounded-lg border border-slate-300 px-3 py-2" />
      {error && <p role="alert" className="mb-3 text-sm text-rose-600">{error}</p>}
      <button className="w-full rounded-lg bg-indigo-600 px-4 py-2.5 font-medium text-white hover:bg-indigo-700" type="submit">Sign in</button>
      {import.meta.env.DEV && (
        <div className="mt-5 border-t border-slate-200 pt-4">
          <p className="mb-3 text-xs text-amber-700">Development preview only. This does not authenticate with the backend.</p>
          <div className="space-y-2">
            <button
              className="w-full rounded-lg border border-slate-300 px-4 py-2.5 font-medium text-slate-700 hover:bg-slate-50"
              type="button"
              onClick={handleDeanPreview}
            >
              Preview Dean dashboard
            </button>
            <button
              className="w-full rounded-lg border border-slate-300 px-4 py-2.5 font-medium text-slate-700 hover:bg-slate-50"
              type="button"
              onClick={handleFacultyPreview}
            >
              Preview Faculty dashboard
            </button>
            <button
              className="w-full rounded-lg border border-slate-300 px-4 py-2.5 font-medium text-slate-700 hover:bg-slate-50"
              type="button"
              onClick={handleStudentPreview}
            >
              Preview Student dashboard
            </button>
          </div>
        </div>
      )}
    </form>
  );
}
