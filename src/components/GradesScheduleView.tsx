import React, { useEffect, useMemo, useState } from 'react';
import {
  CalendarClock,
  CheckCircle2,
  Clock,
  MapPin,
  Search,
  X,
} from 'lucide-react';
import type { CourseSubject } from '../types/portal';
import {
  calculateAverageProgress,
  calculateTotalUnits,
  filterCoursesByQuery,
} from '../utils/portalLogic';

interface GradesScheduleViewProps {
  courses: CourseSubject[];
}

interface CircularProgressProps {
  percent: number;
  label: string;
}

const CircularProgress: React.FC<CircularProgressProps> = ({ percent, label }) => {
  const size = 76;
  const strokeWidth = 6.5;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (percent / 100) * circumference;

  return (
    <div
      className="relative inline-flex items-center justify-center shrink-0"
      role="img"
      aria-label={`${label}: ${percent}% course completion`}
    >
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#E2E8F0"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#166534"
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          strokeLinecap="round"
        />
      </svg>
      <span className="absolute text-sm font-mono font-bold text-[#14532D] tabular-nums">
        {percent}%
      </span>
    </div>
  );
};

export const GradesScheduleView: React.FC<GradesScheduleViewProps> = ({
  courses,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCourse, setSelectedCourse] = useState<CourseSubject | null>(null);

  const filteredCourses = useMemo(
    () => filterCoursesByQuery(courses, searchQuery),
    [courses, searchQuery]
  );

  const totalUnits = useMemo(() => calculateTotalUnits(courses), [courses]);
  const averageProgress = useMemo(
    () => calculateAverageProgress(courses),
    [courses]
  );

  useEffect(() => {
    if (!selectedCourse) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setSelectedCourse(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedCourse]);

  return (
    <div className="space-y-6">
      {/* Header & Summary Strip */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-wide text-[#166534]">
            Academic Records & Timetable
          </p>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 mt-1">
            Grades & Schedule
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-6 bg-white border border-slate-200 rounded-xl px-5 py-3">
          <div>
            <p className="text-xs text-slate-500">Enrolled Subjects</p>
            <p className="text-base font-mono font-bold text-slate-900 tabular-nums">
              {courses.length}
            </p>
          </div>
          <div className="h-8 w-px bg-slate-200" aria-hidden="true" />
          <div>
            <p className="text-xs text-slate-500">Total Units</p>
            <p className="text-base font-mono font-bold text-slate-900 tabular-nums">
              {totalUnits}
            </p>
          </div>
          <div className="h-8 w-px bg-slate-200" aria-hidden="true" />
          <div>
            <p className="text-xs text-slate-500">Term Progress</p>
            <p className="text-base font-mono font-bold text-[#166534] tabular-nums">
              {averageProgress}%
            </p>
          </div>
        </div>
      </div>

      {/* Filter Input */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative w-full sm:max-w-md">
          <label htmlFor="course-search" className="sr-only">
            Filter enrolled courses
          </label>
          <Search
            className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            id="course-search"
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter by course code or subject title..."
            className="w-full pl-10 pr-4 py-2.5 text-sm rounded-xl border border-slate-200 bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#166534]/20 focus:border-[#166534] transition-colors"
          />
        </div>
        <p className="text-xs font-medium text-slate-500 tabular-nums">
          Showing {filteredCourses.length} of {courses.length} enrolled subjects
        </p>
      </div>

      {/* Subjects List */}
      {filteredCourses.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-3">
          <p className="text-base font-semibold text-slate-900">
            No enrolled subjects match &ldquo;{searchQuery}&rdquo;
          </p>
          <p className="text-sm text-slate-500">
            Try clearing your filter to view all registered subjects for this semester.
          </p>
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            className="inline-flex items-center px-4 py-2 rounded-lg bg-[#14532D] hover:bg-[#0F3D22] text-white text-sm font-medium transition-colors cursor-pointer"
          >
            Reset Filter
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
          {filteredCourses.map((course) => (
            <article
              key={course.id}
              className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-5 hover:border-[#166534]/50 transition-colors"
            >
              <div className="space-y-3 min-w-0">
                <div>
                  <p className="text-xs font-mono font-semibold text-[#166534] tabular-nums mb-1">
                    {course.courseCode
                      ? `Course Code: ${course.courseCode}`
                      : 'NSTP Required Course'}
                  </p>
                  <h3 className="text-lg font-bold text-slate-900 leading-snug">
                    {course.courseTitle}
                  </h3>
                </div>

                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-slate-600">
                  <span>Subject Teacher: {course.subjectTeacher}</span>
                  <span aria-hidden="true" className="text-slate-300">
                    |
                  </span>
                  <span className="font-mono tabular-nums font-medium text-slate-800">
                    Units: {course.units}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                  <span className="inline-flex items-center gap-1.5">
                    <CalendarClock className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                    <span>
                      {course.scheduleDay} · {course.scheduleTime}
                    </span>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                    <span>{course.room}</span>
                  </span>
                </div>

                <div className="pt-1">
                  <button
                    type="button"
                    onClick={() => setSelectedCourse(course)}
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#14532D] hover:text-[#CA8A04] underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#166534] rounded px-1 -ml-1 py-0.5 cursor-pointer transition-colors"
                  >
                    check grade
                  </button>
                </div>
              </div>

              <div className="flex sm:flex-col items-center justify-between sm:justify-center gap-2 pt-3 sm:pt-0 border-t sm:border-t-0 sm:border-l border-slate-100 sm:pl-6 shrink-0">
                <CircularProgress
                  percent={course.progressPercent}
                  label={course.courseTitle}
                />
                <span className="text-xs font-medium text-slate-500">
                  Term Completion
                </span>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Grade Breakdown Modal */}
      {selectedCourse && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="grade-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setSelectedCourse(null);
            }
          }}
        >
          <div className="bg-white border border-slate-200 rounded-2xl shadow-xl w-full max-w-lg overflow-hidden">
            <div className="bg-[#14532D] text-white px-6 py-4 flex items-start justify-between gap-4">
              <div>
                {selectedCourse.courseCode && (
                  <p className="text-xs font-mono text-[#FDE047] tabular-nums">
                    Course Code: {selectedCourse.courseCode}
                  </p>
                )}
                <h3 id="grade-modal-title" className="text-lg font-bold mt-0.5">
                  {selectedCourse.courseTitle}
                </h3>
                <p className="text-xs text-emerald-100 mt-1">
                  Subject Teacher: {selectedCourse.subjectTeacher} · Units:{' '}
                  {selectedCourse.units}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCourse(null)}
                aria-label="Close grade details"
                className="p-1.5 rounded-lg text-emerald-100 hover:text-white hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FACC15] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
                <div>
                  <p className="text-xs text-slate-500">Current Standing</p>
                  <p className="text-xl font-mono font-bold text-[#14532D] tabular-nums mt-0.5">
                    {selectedCourse.currentGrade}
                  </p>
                </div>
                <div className="text-left sm:text-right">
                  <p className="text-xs text-slate-500">Class Schedule</p>
                  <p className="text-sm font-medium text-slate-800 mt-0.5">
                    {selectedCourse.scheduleDay} · {selectedCourse.scheduleTime}
                  </p>
                </div>
              </div>

              <div>
                <h4 className="text-xs font-semibold tracking-wide text-slate-500 mb-3">
                  GRADING PERIOD BREAKDOWN
                </h4>
                <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
                  {selectedCourse.gradeComponents.map((comp) => (
                    <div
                      key={comp.term}
                      className="flex items-center justify-between gap-4 px-4 py-3 text-sm bg-white"
                    >
                      <div className="min-w-0">
                        <p className="font-medium text-slate-900">{comp.term}</p>
                        <p className="text-xs text-slate-500">
                          Weight: <span className="font-mono tabular-nums">{comp.weight}</span>
                        </p>
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        <span className="text-xs font-medium text-slate-600 inline-flex items-center gap-1">
                          {comp.status === 'Completed' ? (
                            <CheckCircle2 className="w-3.5 h-3.5 text-[#166534]" aria-hidden="true" />
                          ) : (
                            <Clock className="w-3.5 h-3.5 text-[#CA8A04]" aria-hidden="true" />
                          )}
                          {comp.status}
                        </span>
                        <span className="font-mono font-semibold text-slate-900 tabular-nums w-16 text-right">
                          {comp.score}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex justify-end pt-1">
                <button
                  type="button"
                  onClick={() => setSelectedCourse(null)}
                  className="px-4 py-2 rounded-lg bg-[#14532D] hover:bg-[#0F3D22] text-white text-sm font-semibold transition-colors cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
