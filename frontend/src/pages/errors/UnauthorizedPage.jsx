import { Link } from "react-router-dom";
export default function UnauthorizedPage() {
  return <main className="grid min-h-screen place-content-center p-6 text-center"><h1 className="text-2xl font-bold">Access denied</h1><p className="my-2 text-slate-600">You do not have permission to view this page.</p><Link className="text-indigo-600 underline" to="/dashboard">Return to dashboard</Link></main>;
}
