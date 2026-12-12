import { useMemo } from "react";
import EmptyState from "./EmptyState.jsx";
import {
  DEMO_FACULTY,
  DEMO_FACULTY_SUBJECTS,
  DEMO_SUBJECTS,
  TIMETABLE_DEMO_CLASSES,
} from "../../constants/timetableDemoData.js";

const SUBJECT_NAMES = new Map(DEMO_SUBJECTS.map((subject) => [subject.id, subject.name]));

export default function SuggestedSubstitutes({
  classes,
  departmentId,
  excludedFacultyId,
  selectedSubstitutes,
  onSelect,
}) {
  const candidates = useMemo(
    () => DEMO_FACULTY
      .filter((faculty) =>
        faculty.role.toLowerCase() === "faculty"
        && faculty.departmentId === departmentId
        && faculty.id !== excludedFacultyId)
      .map((faculty) => ({
        ...faculty,
        expertise: DEMO_FACULTY_SUBJECTS
          .filter((item) => item.facultyId === faculty.id)
          .map((item) => SUBJECT_NAMES.get(item.subjectId))
          .filter(Boolean),
        weeklyClasses: TIMETABLE_DEMO_CLASSES
          .filter((entry) => entry.facultyId === faculty.id)
          .length,
      })),
    [departmentId, excludedFacultyId],
  );

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="mb-4">
        <h2 className="font-semibold text-slate-900">Suggested Substitutes</h2>
        <p className="mt-1 text-xs text-slate-500">
          Static department demo options. Confirm availability and timetable compatibility before finalizing.
        </p>
      </div>

      {classes.length ? (
        <div className="space-y-4">
          {classes.map((classItem) => (
            <fieldset key={classItem.id} className="rounded-lg border border-slate-200 p-4">
              <legend className="px-1 text-sm font-semibold text-slate-900">
                {classItem.subjectName} · Section {classItem.section} · Period {classItem.period}
              </legend>
              <div className="mt-2 grid grid-cols-1 gap-3 lg:grid-cols-2">
                <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-slate-200 bg-slate-50 p-3 hover:border-indigo-200">
                  <input
                    type="radio"
                    name={`substitute-${classItem.id}`}
                    value=""
                    checked={!selectedSubstitutes[classItem.id]}
                    onChange={() => onSelect(classItem.id, "")}
                    className="mt-1 accent-indigo-700"
                  />
                  <span>
                    <span className="block text-sm font-medium text-slate-800">No preference</span>
                    <span className="mt-1 block text-xs text-slate-500">Leave the choice for review.</span>
                  </span>
                </label>
                {candidates.map((candidate) => (
                  <label
                    key={`${classItem.id}-${candidate.id}`}
                    className="flex cursor-pointer items-start gap-3 rounded-lg border border-slate-200 p-3 hover:border-indigo-200"
                  >
                    <input
                      type="radio"
                      name={`substitute-${classItem.id}`}
                      value={candidate.id}
                      checked={selectedSubstitutes[classItem.id] === candidate.id}
                      onChange={() => onSelect(classItem.id, candidate.id)}
                      className="mt-1 accent-indigo-700"
                    />
                    <span className="min-w-0">
                      <span className="block text-sm font-semibold text-slate-900">{candidate.name}</span>
                      <span className="mt-1 block text-xs text-slate-600">
                        Subject expertise: {candidate.expertise.join(", ") || "Department teaching"}
                      </span>
                      <span className="mt-1 block text-xs text-slate-600">Availability: Verify directly</span>
                      <span className="mt-1 block text-xs text-slate-600">
                        Current workload: {candidate.weeklyClasses} scheduled classes / week
                      </span>
                      <span className="mt-1 block text-xs text-slate-600">
                        Timetable compatibility: Manual review required
                      </span>
                    </span>
                  </label>
                ))}
              </div>
              {!candidates.length && (
                <p className="mt-3 text-sm text-slate-600">
                  No other faculty are listed for this department in the demo data.
                </p>
              )}
            </fieldset>
          ))}
        </div>
      ) : (
        <EmptyState
          title="No substitute preferences needed"
          description="There are no affected classes for the selected absence details."
        />
      )}
    </section>
  );
}
