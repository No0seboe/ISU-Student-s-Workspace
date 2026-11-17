import React from 'react';
import { ArrowRight, Compass, MapPin, Target } from 'lucide-react';
import {
  CAMPUS_GROUPS,
  CAMPUS_METADATA,
  ISU_MISSION_TEXT,
  ISU_VISION_TEXT,
} from '../data/portalData';
import type { CampusName, NavSection, StudentProfile } from '../types/portal';

interface StudentDashboardProps {
  selectedCampus: CampusName;
  onSelectCampus: (campus: CampusName) => void;
  student: StudentProfile;
  onNavigate: (section: NavSection) => void;
}

export const StudentDashboard: React.FC<StudentDashboardProps> = ({
  selectedCampus,
  onSelectCampus,
  student,
  onNavigate,
}) => {
  const activeCampusInfo = CAMPUS_METADATA[selectedCampus];

  return (
    <div className="space-y-6">
      {/* Page Title & Quick Action Row */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-wide text-[#166534]">
            Student Portal Overview
          </p>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 mt-1">
            Student Dashboard
          </h2>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('Schedule')}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#14532D] hover:bg-[#0F3D22] text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#CA8A04] focus-visible:ring-offset-2"
        >
          <span>View Grades & Schedule</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>

      {/* Student Academic Profile Strip */}
      <section
        aria-label="Academic Summary"
        className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 divide-y sm:divide-y-0 sm:divide-x divide-slate-100">
          <div className="pt-1 sm:pt-0 sm:pr-4">
            <p className="text-xs text-slate-500">Student Number</p>
            <p className="text-base font-mono font-semibold text-slate-900 mt-1 tabular-nums">
              {student.studentNumber}
            </p>
          </div>
          <div className="pt-4 sm:pt-0 sm:px-4">
            <p className="text-xs text-slate-500">Degree Program</p>
            <p className="text-sm font-semibold text-slate-900 mt-1">
              {student.program}
            </p>
          </div>
          <div className="pt-4 lg:pt-0 sm:pr-4 lg:px-4">
            <p className="text-xs text-slate-500">Standing & Term</p>
            <p className="text-sm font-semibold text-slate-900 mt-1">
              {student.yearLevel} · {student.semester}
            </p>
          </div>
          <div className="pt-4 lg:pt-0 sm:pl-4">
            <p className="text-xs text-slate-500">Selected Campus</p>
            <p className="text-sm font-semibold text-[#14532D] mt-1">
              {selectedCampus} ({activeCampusInfo.registrarCode})
            </p>
          </div>
        </div>
      </section>

      {/* Campus Selection Widget */}
      <section
        aria-labelledby="campus-selection-heading"
        className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <MapPin className="w-5 h-5 text-[#166534] shrink-0" aria-hidden="true" />
            <h3
              id="campus-selection-heading"
              className="text-base font-bold text-slate-900"
            >
              Campus Selection
            </h3>
          </div>
          <p className="text-xs text-slate-500">
            Select an Isabela State University campus to inspect its academic focus
          </p>
        </div>

        {/* 3 Campus Button Groups */}
        <div className="mt-5 grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-0 lg:divide-x divide-slate-200">
          {CAMPUS_GROUPS.map((group, idx) => (
            <div
              key={group.id}
              className={`${
                idx === 0
                  ? 'lg:pr-5'
                  : idx === 1
                  ? 'pt-4 lg:pt-0 border-t lg:border-t-0 border-slate-100 lg:px-5'
                  : 'pt-4 lg:pt-0 border-t lg:border-t-0 border-slate-100 lg:pl-5'
              }`}
            >
              <p className="text-xs font-semibold text-slate-500 mb-2.5">
                {group.label}
              </p>
              <div className="flex flex-wrap gap-2">
                {group.campuses.map((campus) => {
                  const isSelected = selectedCampus === campus;
                  return (
                    <button
                      key={campus}
                      type="button"
                      onClick={() => onSelectCampus(campus)}
                      aria-pressed={isSelected}
                      className={`px-3.5 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#166534] ${
                        isSelected
                          ? 'bg-[#14532D] text-white shadow-sm'
                          : 'bg-slate-50 text-slate-700 border border-slate-200 hover:border-[#166534] hover:text-[#14532D] hover:bg-emerald-50/40'
                      }`}
                    >
                      {campus}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        {/* Selected Campus Details Line */}
        <div className="mt-4 pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
          <div>
            <span className="font-semibold text-slate-900">
              ISU {selectedCampus} Campus
            </span>
            <span aria-hidden="true" className="mx-2 text-slate-300">
              ·
            </span>
            <span>{activeCampusInfo.provinceArea}</span>
            <span aria-hidden="true" className="mx-2 text-slate-300">
              ·
            </span>
            <span>{activeCampusInfo.focus}</span>
          </div>
          <span className="font-mono text-slate-500 tabular-nums">
            {activeCampusInfo.registrarCode}
          </span>
        </div>
      </section>

      {/* Vision & Mission Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Vision Card */}
        <section
          aria-labelledby="isu-vision-heading"
          className="lg:col-span-5 bg-[#14532D] text-white rounded-xl p-6 sm:p-7 flex flex-col justify-between"
        >
          <div>
            <div className="flex items-center gap-2.5 mb-4">
              <Compass className="w-5 h-5 text-[#FACC15]" aria-hidden="true" />
              <h3
                id="isu-vision-heading"
                className="text-lg font-bold tracking-tight text-[#FDE047]"
              >
                Vision
              </h3>
            </div>
            <p className="text-base sm:text-lg leading-relaxed font-medium text-white">
              {ISU_VISION_TEXT}
            </p>
          </div>
          <p className="mt-6 pt-4 border-t border-white/15 text-xs text-emerald-100/80">
            Isabela State University · Strategic Horizon 2030
          </p>
        </section>

        {/* Mission Card */}
        <section
          aria-labelledby="isu-mission-heading"
          className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 sm:p-7 flex flex-col justify-between"
        >
          <div>
            <div className="flex items-center gap-2.5 mb-4">
              <Target className="w-5 h-5 text-[#166534]" aria-hidden="true" />
              <h3
                id="isu-mission-heading"
                className="text-lg font-bold tracking-tight text-slate-900"
              >
                Mission
              </h3>
            </div>
            <p className="text-sm sm:text-base leading-relaxed text-slate-700">
              {ISU_MISSION_TEXT}
            </p>
          </div>
          <p className="mt-6 pt-4 border-t border-slate-100 text-xs text-slate-500">
            SMART-Green Higher Education Commitment
          </p>
        </section>
      </div>
    </div>
  );
};
