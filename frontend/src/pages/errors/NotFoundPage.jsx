import { Link } from "react-router-dom";
export default function NotFoundPage() {
  return <main className="grid min-h-screen place-content-center p-6 text-center"><h1 className="text-3xl font-bold">404</h1><p className="my-2 text-slate-600">Page not found.</p><Link className="text-indigo-600 underline" to="/dashboard">Return to dashboard</Link></main>;
}
