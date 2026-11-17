import React, { useState } from 'react';
import {
  BookOpen,
  CalendarDays,
  FileText,
  GraduationCap,
  LogOut,
  Menu,
  User,
  Users,
  X,
} from 'lucide-react';
import type { CampusName, NavSection, StudentProfile } from '../types/portal';

interface PortalShellProps {
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  selectedCampus: CampusName;
  student: StudentProfile;
  onLogout: () => void;
  children: React.ReactNode;
}

const NAV_ITEMS: { id: NavSection; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'Application', label: 'Application', icon: FileText },
  { id: 'Student', label: 'Student', icon: GraduationCap },
  { id: 'Schedule', label: 'Schedule', icon: CalendarDays },
  { id: 'Faculty', label: 'Faculty', icon: Users },
  { id: 'Library', label: 'Library', icon: BookOpen },
];

export const PortalShell: React.FC<PortalShellProps> = ({
  activeSection,
  onSelectSection,
  selectedCampus,
  student,
  onLogout,
  children,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleNavigate = (section: NavSection) => {
    onSelectSection(section);
    setMobileMenuOpen(false);
  };

  const SidebarContent = (
    <div className="flex flex-col h-full bg-[#14532D] text-white">
      {/* Brand Block */}
      <div className="px-5 py-6 border-b border-white/10">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className="w-9 h-9 rounded-lg bg-[#0F3D22] border border-[#FACC15]/40 flex items-center justify-center shrink-0"
              aria-hidden="true"
            >
              <span className="text-xs font-bold tracking-tight text-[#FACC15]">ISU</span>
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold tracking-wide text-[#FDE047] truncate">
                ISU-ROXAS
              </p>
              <p className="text-sm font-bold tracking-tight text-white truncate">
                ENROLLMENT
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Close navigation menu"
            className="lg:hidden p-1.5 rounded-lg text-emerald-100 hover:text-white hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FACC15]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Navigation Links */}
      <nav aria-label="Portal sections" className="flex-1 px-3 py-5 space-y-1">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNavigate(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FACC15] ${
                isActive
                  ? 'bg-white text-[#14532D] font-semibold shadow-sm'
                  : 'text-emerald-100 hover:bg-white/10 hover:text-white'
              }`}
            >
              <Icon
                className={`w-4 h-4 shrink-0 ${
                  isActive ? 'text-[#14532D]' : 'text-emerald-200'
                }`}
              />
              <span className="whitespace-nowrap truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Campus & Sign Out Footer */}
      <div className="p-4 border-t border-white/10 space-y-3">
        <div className="px-2 text-xs text-emerald-100/80">
          <p className="text-emerald-200/70">Active Campus</p>
          <p className="font-semibold text-white mt-0.5">ISU · {selectedCampus}</p>
        </div>
        <button
          type="button"
          onClick={onLogout}
          className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg text-sm font-medium text-emerald-100 hover:bg-white/10 hover:text-white transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FACC15]"
        >
          <LogOut className="w-4 h-4 shrink-0" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F4F6F5] flex">
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden lg:block lg:w-64 lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 border-r border-emerald-950/20">
        {SidebarContent}
      </aside>

      {/* Mobile Slide-Over Sidebar */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-[1px]"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative w-72 max-w-[82vw] h-full z-10 shadow-xl">
            {SidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content Column */}
      <div className="flex-1 flex flex-col min-w-0 lg:pl-64">
        {/* Top Header / Profile Area */}
        <header className="sticky top-0 z-20 bg-white border-b border-slate-200 px-4 sm:px-6 lg:px-8 py-3.5">
          <div className="max-w-6xl mx-auto flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Open navigation menu"
                aria-expanded={mobileMenuOpen}
                className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#166534] shrink-0"
              >
                <Menu className="w-5 h-5" />
              </button>

              <div className="flex items-center gap-3 min-w-0">
                <div
                  className="w-10 h-10 rounded-full bg-[#EBF3EE] border border-[#166534]/20 flex items-center justify-center text-[#14532D] shrink-0"
                  aria-hidden="true"
                >
                  <User className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h1 className="text-base sm:text-lg font-bold text-slate-900 truncate">
                    Welcome, {student.firstName}!
                  </h1>
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-600">
                    <span className="truncate">{student.email}</span>
                    <span aria-hidden="true" className="text-slate-300">
                      ·
                    </span>
                    <span className="font-mono tabular-nums font-medium text-slate-800 whitespace-nowrap">
                      {student.studentNumber}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="hidden sm:flex items-center gap-4 shrink-0 text-xs text-slate-600">
              <span>{student.semester}</span>
              <span aria-hidden="true" className="text-slate-300">
                ·
              </span>
              <span className="font-semibold text-[#14532D] whitespace-nowrap">
                {selectedCampus} Campus
              </span>
            </div>
          </div>
        </header>

        {/* Main Viewport */}
        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          <div className="max-w-6xl mx-auto">{children}</div>
        </main>
      </div>
    </div>
  );
};
