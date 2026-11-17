import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Clock,
  Mail,
  Search,
  UserCheck,
} from 'lucide-react';
import {
  APPLICATION_REQUIREMENTS,
  FACULTY_DIRECTORY,
  LIBRARY_RESOURCES,
} from '../data/portalData';
import type { CampusName, StudentProfile } from '../types/portal';

export const ApplicationView: React.FC<{
  student: StudentProfile;
  selectedCampus: CampusName;
}> = ({ student, selectedCampus }) => {
  const [filter, setFilter] = useState<'All' | 'Verified' | 'Submitted'>('All');

  const items = useMemo(() => {
    if (filter === 'All') return APPLICATION_REQUIREMENTS;
    return APPLICATION_REQUIREMENTS.filter((item) => item.status === filter);
  }, [filter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-wide text-[#166534]">
            Enrollment Clearance
          </p>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 mt-1">
            Application & Requirements
          </h2>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg self-start sm:self-auto">
          {(['All', 'Verified', 'Submitted'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                filter === tab
                  ? 'bg-white text-[#14532D] shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
          <div>
            <p className="text-sm font-bold text-slate-900">
              {student.fullName} · {student.studentNumber}
            </p>
            <p className="text-xs text-slate-500 mt-0.5">
              {student.program} · ISU {selectedCampus} Campus
            </p>
          </div>
          <span className="text-xs font-semibold text-[#166534]">
            Status: Officially Enrolled
          </span>
        </div>

        <div className="divide-y divide-slate-100 mt-2">
          {items.map((req) => (
            <div
              key={req.id}
              className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
            >
              <div>
                <p className="text-sm font-semibold text-slate-900">{req.title}</p>
                <p className="text-xs text-slate-500 mt-0.5">
                  {req.category} · Updated {req.updatedAt}
                </p>
              </div>
              <span
                className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                  req.status === 'Verified' ? 'text-[#166534]' : 'text-[#B45309]'
                }`}
              >
                {req.status === 'Verified' ? (
                  <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <Clock className="w-4 h-4" aria-hidden="true" />
                )}
                {req.status}
              </span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};

export const FacultyView: React.FC<{ selectedCampus: CampusName }> = ({
  selectedCampus,
}) => {
  const [query, setQuery] = useState('');

  const filteredFaculty = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return FACULTY_DIRECTORY;
    return FACULTY_DIRECTORY.filter(
      (f) =>
        f.name.toLowerCase().includes(q) ||
        f.department.toLowerCase().includes(q) ||
        f.designation.toLowerCase().includes(q)
    );
  }, [query]);

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold tracking-wide text-[#166534]">
          ISU {selectedCampus} Academic Directory
        </p>
        <h2 className="text-2xl font-bold tracking-tight text-slate-900 mt-1">
          Faculty & Coordinators
        </h2>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-4">
        <label htmlFor="faculty-search" className="sr-only">
          Search faculty
        </label>
        <div className="relative max-w-md">
          <Search
            className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            id="faculty-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by instructor, department, or subject..."
            className="w-full pl-10 pr-4 py-2 text-sm rounded-lg border border-slate-200 bg-slate-50/70 text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#166534]/20 focus:border-[#166534]"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filteredFaculty.map((member) => (
          <article
            key={member.id}
            className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4"
          >
            <div className="space-y-2">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-full bg-[#EBF3EE] text-[#14532D] flex items-center justify-center shrink-0">
                  <UserCheck className="w-4 h-4" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-bold text-slate-900 truncate">
                    {member.name}
                  </h3>
                  <p className="text-xs text-[#166534] font-medium truncate">
                    {member.department}
                  </p>
                </div>
              </div>
              <p className="text-xs text-slate-700 leading-relaxed pt-1">
                {member.designation}
              </p>
            </div>

            <div className="pt-3 border-t border-slate-100 space-y-1.5 text-xs text-slate-500">
              <p>Consultation: {member.consultationHours}</p>
              <a
                href={`mailto:${member.email}`}
                className="inline-flex items-center gap-1.5 font-medium text-[#14532D] hover:text-[#CA8A04] transition-colors"
              >
                <Mail className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{member.email}</span>
              </a>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
};

export const LibraryView: React.FC = () => {
  const [query, setQuery] = useState('');
  const [reservedIds, setReservedIds] = useState<string[]>([]);

  const filteredBooks = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return LIBRARY_RESOURCES;
    return LIBRARY_RESOURCES.filter(
      (b) =>
        b.title.toLowerCase().includes(q) ||
        b.author.toLowerCase().includes(q) ||
        b.callNumber.toLowerCase().includes(q)
    );
  }, [query]);

  const toggleReserve = (id: string) => {
    setReservedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold tracking-wide text-[#166534]">
          SMART-Green Learning Commons
        </p>
        <h2 className="text-2xl font-bold tracking-tight text-slate-900 mt-1">
          Campus Library Catalog
        </h2>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-4">
        <label htmlFor="library-search" className="sr-only">
          Search library catalog
        </label>
        <div className="relative max-w-md">
          <Search
            className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            id="library-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search books by title, author, or call number..."
            className="w-full pl-10 pr-4 py-2 text-sm rounded-lg border border-slate-200 bg-slate-50/70 text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#166534]/20 focus:border-[#166534]"
          />
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
        {filteredBooks.map((book) => {
          const isReserved = reservedIds.includes(book.id);
          return (
            <div
              key={book.id}
              className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-1 min-w-0">
                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <BookOpen className="w-3.5 h-3.5 text-[#166534]" aria-hidden="true" />
                  <span>{book.category}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">{book.callNumber}</span>
                </div>
                <h3 className="text-sm font-bold text-slate-900">{book.title}</h3>
                <p className="text-xs text-slate-600">{book.author}</p>
              </div>

              <div className="flex items-center gap-4 shrink-0">
                <span
                  className={`text-xs font-semibold ${
                    book.availability === 'Available'
                      ? 'text-[#166534]'
                      : 'text-slate-500'
                  }`}
                >
                  {isReserved ? 'Reserved for Pickup' : book.availability}
                </span>

                <button
                  type="button"
                  disabled={book.availability !== 'Available' && !isReserved}
                  onClick={() => toggleReserve(book.id)}
                  className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                    isReserved
                      ? 'bg-amber-100 text-amber-900 hover:bg-amber-200 cursor-pointer'
                      : book.availability === 'Available'
                      ? 'bg-[#14532D] hover:bg-[#0F3D22] text-white cursor-pointer'
                      : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                  }`}
                >
                  {isReserved
                    ? 'Cancel Hold'
                    : book.availability === 'Available'
                    ? 'Place Hold'
                    : 'Unavailable'}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
