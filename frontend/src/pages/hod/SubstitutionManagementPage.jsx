import PageHeader from "../../components/layout/PageHeader.jsx";
import EmptyState from "../../components/common/EmptyState.jsx";
import { Link } from "react-router-dom";

export default function SubstitutionManagementPage() {
  return (
    <div className="min-h-full bg-slate-50">
      <div className="mx-auto w-full max-w-[1500px] p-4 sm:p-6 lg:p-8">
        <PageHeader title="Substitution Management" description="Review substitution activity from the local demonstration data." />
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <EmptyState
            title="No substitution assignments"
            description="This frontend preview does not create or assign substitutes."
            action={
              <Link to="/hod/absence" className="rounded-lg bg-slate-800 px-4 py-2 text-sm font-medium text-white hover:bg-slate-900">
                Review faculty absences
              </Link>
            }
          />
        </section>
      </div>
    </div>
  );
}