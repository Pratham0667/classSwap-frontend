import { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import PageHeader from "../../components/layout/PageHeader.jsx";
import TimetableView from "../../components/timetable/TimetableView.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import {
  DEMO_DEPARTMENTS,
  DEMO_FACULTY,
  DEMO_SECTIONS,
  TIMETABLE_DEMO_CLASSES,
  WEEKDAYS,
} from "../../constants/timetableDemoData.js";

const ALL_FILTER = "";
const SEMESTER_OPTIONS = [3, 4, 5, 6, 7, 8];
const SECTION_OPTIONS = ["A", "B"];

function localDateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function dateFromKey(dateKey) {
  return new Date(`${dateKey}T12:00:00`);
}

function shiftDate(dateKey, days) {
  const date = dateFromKey(dateKey);
  date.setDate(date.getDate() + days);
  return localDateKey(date);
}

function weekdayForDate(dateKey) {
  const jsDay = dateFromKey(dateKey).getDay();
  return jsDay === 0 ? 7 : jsDay;
}

function startOfWeek(dateKey) {
  const date = dateFromKey(dateKey);
  date.setDate(date.getDate() - ((date.getDay() + 6) % 7));
  return localDateKey(date);
}

function displayDate(dateKey) {
  return new Intl.DateTimeFormat(undefined, {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  }).format(dateFromKey(dateKey));
}

function classMatchesFilters(classItem, filters) {
  return (
    (!filters.departmentId || classItem.departmentId === filters.departmentId)
    && (!filters.semester || String(classItem.semester) === filters.semester)
    && (!filters.section || classItem.section === filters.section)
    && (!filters.faculty || classItem.facultyId === filters.faculty)
  );
}

function toTimetableViewEntry(classItem, dateKey) {
  const [startHour, startMinute] = classItem.startTime.split(":").map(Number);
  const [endHour, endMinute] = classItem.endTime.split(":").map(Number);

  return {
    id: classItem.timetableEntryId,
    day: classItem.dayOfWeek,
    date: dateKey,
    period: classItem.period,
    start_time: classItem.startTime,
    end_time: classItem.endTime,
    subject_name: classItem.subjectName,
    subject_code: classItem.subjectCode,
    section_name: `Section ${classItem.section}`,
    semester: classItem.semester,
    faculty_name: classItem.facultyName,
    classroom: classItem.roomName,
    class_type: classItem.classType,
    duration_minutes: (endHour * 60 + endMinute) - (startHour * 60 + startMinute),
  };
}

function identityMatches(record, user) {
  return record.id === user?.id
    || record.id === user?.user_id
    || record.email.toLowerCase() === user?.email?.toLowerCase()
    || user?.id?.toLowerCase() === `demo:${record.email.toLowerCase()}`;
}

function getStudentSection(user, departmentId) {
  const departmentSections = DEMO_SECTIONS.filter((section) => section.departmentId === departmentId);
  const semesterValue = user?.semester
    ?? user?.semester_id
    ?? user?.semesterId
    ?? user?.student_semester
    ?? user?.current_semester;
  const semesterMatch = String(semesterValue ?? "").match(/\d+/);
  const requestedSemester = semesterMatch ? Number(semesterMatch[0]) : null;
  const sectionValue = user?.section_id
    ?? user?.sectionId
    ?? user?.section_name
    ?? user?.section
    ?? user?.class_section;
  const requestedSectionValue = sectionValue && typeof sectionValue === "object"
    ? sectionValue.id ?? sectionValue.name
    : sectionValue;
  const requestedSection = String(requestedSectionValue ?? "").trim();
  const normalizedSection = requestedSection.replace(/^section\s+/i, "").toLowerCase();
  const matchingSections = departmentSections.filter((section) => (
    (requestedSemester === null || section.semester === requestedSemester)
    && (!requestedSection
      || section.id.toLowerCase() === requestedSection.toLowerCase()
      || section.name.toLowerCase() === normalizedSection)
  ));

  return matchingSections.length === 1 ? matchingSections[0] : null;
}

export default function TimetablePage() {
  const { user, selectedDepartment } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [date, setDate] = useState(searchParams.get("date") || localDateKey(new Date()));
  const [view, setView] = useState("day");
  const [semester, setSemester] = useState(ALL_FILTER);
  const [section, setSection] = useState(ALL_FILTER);
  const [facultyFilter, setFacultyFilter] = useState(ALL_FILTER);

  const role = user?.role;
  const isHod = role === "hod";
  const isFaculty = role === "faculty";
  const isStudent = role === "student";
  const isDean = role === "dean";
  const matchingIdentity = DEMO_FACULTY.find((record) => identityMatches(record, user));
  const linkedHodDepartment = isHod
    ? DEMO_DEPARTMENTS.find((department) => department.hodUserId === matchingIdentity?.id)
    : null;
  const userDepartmentId = linkedHodDepartment?.id
    ?? matchingIdentity?.departmentId
    ?? selectedDepartment?.id
    ?? selectedDepartment?.department_id
    ?? user?.departmentId
    ?? user?.department_id
    ?? "";
  const studentSection = isStudent ? getStudentSection(user, userDepartmentId) : null;
  const [departmentId, setDepartmentId] = useState(userDepartmentId);
  const departmentIsScoped = !isDean && Boolean(userDepartmentId);

  const availableDepartments = departmentIsScoped
    ? DEMO_DEPARTMENTS.filter((department) => department.id === userDepartmentId)
    : DEMO_DEPARTMENTS;
  const availableSections = SECTION_OPTIONS;
  const availableFaculty = DEMO_FACULTY.filter(
    (item) => item.role.toLowerCase() === "faculty"
      && (!departmentId || item.departmentId === departmentId),
  );

  const filteredEntries = useMemo(() => {
    const activeFilters = {
      departmentId: isStudent ? userDepartmentId || "__no_student_department__" : departmentId,
      semester: isStudent
        ? studentSection ? String(studentSection.semester) : "__no_student_semester__"
        : semester,
      section: isStudent ? studentSection?.name ?? "__no_student_section__" : section,
      faculty: isFaculty ? matchingIdentity?.id ?? "__no_matching_faculty__" : facultyFilter,
    };
    const entries = TIMETABLE_DEMO_CLASSES.filter((classItem) => (
      classMatchesFilters(classItem, activeFilters)
    ));
    const selectedWeekday = weekdayForDate(date);
    const monday = startOfWeek(date);

    return entries
      .filter((classItem) => view === "week" || classItem.weekday === selectedWeekday)
      .sort((left, right) => (
        left.weekday - right.weekday || left.period - right.period
      ))
      .map((classItem) => {
        const weekdayOffset = classItem.weekday - 1;
        const entryDate = view === "week" ? shiftDate(monday, weekdayOffset) : date;
        return toTimetableViewEntry(classItem, entryDate);
      });
  }, [
    date,
    departmentId,
    facultyFilter,
    isFaculty,
    isStudent,
    matchingIdentity?.id,
    section,
    semester,
    studentSection?.name,
    studentSection?.semester,
    userDepartmentId,
    view,
  ]);

  const title = isFaculty
    ? "My Personal Timetable"
    : isHod
      ? "Department Timetable"
      : isStudent
        ? "My Timetable"
        : "College Timetable";
  const selectedDepartmentName = DEMO_DEPARTMENTS.find(
    (department) => department.id === departmentId,
  )?.name;
  const weekStart = startOfWeek(date);
  const weekEnd = shiftDate(weekStart, 4);

  function handleDateChange(nextDate) {
    if (!nextDate) return;
    setDate(nextDate);
    const next = new URLSearchParams(searchParams);
    next.set("date", nextDate);
    setSearchParams(next, { replace: true });
  }

  return (
    <div className="min-h-full bg-slate-50">
      <div className="mx-auto w-full max-w-[1500px] p-4 sm:p-6 lg:p-8">
        <PageHeader
          title={title}
          description={isStudent
            ? "Read-only timetable for your assigned department, semester and section."
            : "Static ClassSwap timetable data from the supplied CSV package."}
        />

        <section className="mb-6 space-y-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {(isHod || isDean) && (
              <label className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Department
                <select
                  value={departmentId}
                  onChange={(event) => {
                    setDepartmentId(event.target.value);
                    setFacultyFilter(ALL_FILTER);
                    setSection(ALL_FILTER);
                  }}
                  disabled={departmentIsScoped}
                  className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-normal normal-case text-slate-800 disabled:bg-slate-50"
                >
                  <option value="">{isDean ? "All Departments" : "Select Department"}</option>
                  {availableDepartments.map((department) => (
                    <option key={department.id} value={department.id}>{department.name}</option>
                  ))}
                </select>
              </label>
            )}

            {!isStudent && (
              <>
                <label className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Semester
                  <select
                    value={semester}
                    onChange={(event) => setSemester(event.target.value)}
                    className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-normal normal-case text-slate-800"
                  >
                    <option value="">All Semesters</option>
                    {SEMESTER_OPTIONS.map((item) => (
                      <option key={item} value={item}>Semester {item}</option>
                    ))}
                  </select>
                </label>
                <label className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Section
                  <select
                    value={section}
                    onChange={(event) => setSection(event.target.value)}
                    className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-normal normal-case text-slate-800"
                  >
                    <option value="">All Sections</option>
                    {availableSections.map((item) => (
                      <option key={item} value={item}>Section {item}</option>
                    ))}
                  </select>
                </label>
              </>
            )}
          </div>
          {(isHod || isDean) && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <label className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Faculty
                <select
                  value={facultyFilter}
                  onChange={(event) => setFacultyFilter(event.target.value)}
                  className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-normal normal-case text-slate-800"
                >
                  <option value="">All Faculty</option>
                  {availableFaculty.map((item) => (
                    <option key={item.id} value={item.id}>{item.name}</option>
                  ))}
                </select>
              </label>
            </div>
          )}

          {selectedDepartmentName && (
            <p className="ml-auto self-center text-sm text-slate-500">
              {selectedDepartmentName}
            </p>
          )}
        </section>

        <TimetableView
          title={view === "day" ? displayDate(date) : `Week of ${displayDate(weekStart)} – ${displayDate(weekEnd)}`}
          subtitle="Static timetable from the supplied CSV package."
          entries={filteredEntries}
          date={date}
          onDateChange={handleDateChange}
          view={view}
          onViewChange={setView}
          showFaculty={!isFaculty}
          showViewToggle={!isStudent}
          scheduleLayout
          emptyTitle="No timetable entries"
          emptyDescription="No CSV timetable records match the selected date and filters."
        />
      </div>
    </div>
  );
}
