import PageHeader from "../../components/layout/PageHeader.jsx";
export default function ProfilePage() {
  return <div className="page-container"><PageHeader title="Profile" description="View your account information." /><p className="text-slate-600">Connect profile details from the authenticated-user endpoint.</p></div>;
}
