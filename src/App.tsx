import { useEffect, useState } from 'react';
import { GradesScheduleView } from './components/GradesScheduleView';
import { LoginView } from './components/LoginView';
import { PortalShell } from './components/PortalShell';
import {
  ApplicationView,
  FacultyView,
  LibraryView,
} from './components/SecondaryViews';
import { StudentDashboard } from './components/StudentDashboard';
import { DEFAULT_STUDENT, ENROLLED_COURSES } from './data/portalData';
import type { CampusName, NavSection } from './types/portal';

const STORAGE_KEYS = {
  authenticated: 'isu_roxas_authenticated',
  campus: 'isu_roxas_selected_campus',
  section: 'isu_roxas_active_section',
  email: 'isu_roxas_student_email',
};

function getInitialAuth(): boolean {
  if (typeof window === 'undefined') return false;
  const params = new URLSearchParams(window.location.search);
  if (params.get('autostart') === '1') return true;
  return window.localStorage.getItem(STORAGE_KEYS.authenticated) === 'true';
}

function getInitialSection(): NavSection {
  if (typeof window === 'undefined') return 'Student';
  const params = new URLSearchParams(window.location.search);
  const viewParam = params.get('view');
  const validSections: NavSection[] = [
    'Application',
    'Student',
    'Schedule',
    'Faculty',
    'Library',
  ];
  if (viewParam && validSections.includes(viewParam as NavSection)) {
    return viewParam as NavSection;
  }
  const saved = window.localStorage.getItem(STORAGE_KEYS.section);
  if (saved && validSections.includes(saved as NavSection)) {
    return saved as NavSection;
  }
  return 'Student';
}

function getInitialCampus(): CampusName {
  if (typeof window === 'undefined') return 'Roxas';
  const saved = window.localStorage.getItem(STORAGE_KEYS.campus);
  const validCampuses: CampusName[] = [
    'Jones',
    'Roxas',
    'San Mariano',
    'Echague',
    'Angadanan',
    'Cauayan',
    'San Mateo',
    'Santiago',
  ];
  if (saved && validCampuses.includes(saved as CampusName)) {
    return saved as CampusName;
  }
  return 'Roxas';
}

export default function App() {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(getInitialAuth);
  const [activeSection, setActiveSection] = useState<NavSection>(getInitialSection);
  const [selectedCampus, setSelectedCampus] = useState<CampusName>(getInitialCampus);
  const [studentEmail, setStudentEmail] = useState<string>(() => {
    if (typeof window === 'undefined') return DEFAULT_STUDENT.email;
    return (
      window.localStorage.getItem(STORAGE_KEYS.email) || DEFAULT_STUDENT.email
    );
  });

  useEffect(() => {
    window.localStorage.setItem(
      STORAGE_KEYS.authenticated,
      String(isAuthenticated)
    );
  }, [isAuthenticated]);

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEYS.section, activeSection);
  }, [activeSection]);

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEYS.campus, selectedCampus);
  }, [selectedCampus]);

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEYS.email, studentEmail);
  }, [studentEmail]);

  const handleLoginSuccess = (email: string) => {
    setStudentEmail(email || DEFAULT_STUDENT.email);
    setIsAuthenticated(true);
    setActiveSection('Student');
  };

  const handleLogout = () => {
    setIsAuthenticated(false);
    setActiveSection('Student');
  };

  if (!isAuthenticated) {
    return <LoginView onLoginSuccess={handleLoginSuccess} />;
  }

  const studentProfile = {
    ...DEFAULT_STUDENT,
    email: studentEmail || DEFAULT_STUDENT.email,
  };

  return (
    <PortalShell
      activeSection={activeSection}
      onSelectSection={setActiveSection}
      selectedCampus={selectedCampus}
      student={studentProfile}
      onLogout={handleLogout}
    >
      {activeSection === 'Student' && (
        <StudentDashboard
          selectedCampus={selectedCampus}
          onSelectCampus={setSelectedCampus}
          student={studentProfile}
          onNavigate={setActiveSection}
        />
      )}

      {activeSection === 'Schedule' && (
        <GradesScheduleView courses={ENROLLED_COURSES} />
      )}

      {activeSection === 'Application' && (
        <ApplicationView
          student={studentProfile}
          selectedCampus={selectedCampus}
        />
      )}

      {activeSection === 'Faculty' && (
        <FacultyView selectedCampus={selectedCampus} />
      )}

      {activeSection === 'Library' && <LibraryView />}
    </PortalShell>
  );
}
