import PageHeader from "../../components/layout/PageHeader.jsx";
export default function DepartmentSelectPage() {
  return <div className="page-container"><PageHeader title="Select Department" description="Choose from departments assigned to your account." /><p className="text-slate-600">Load permitted departments from the backend. The backend must validate the selected department on every request.</p></div>;
}
