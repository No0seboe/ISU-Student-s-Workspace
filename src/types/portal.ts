export type NavSection =
  | 'Application'
  | 'Student'
  | 'Schedule'
  | 'Faculty'
  | 'Library';

export type CampusName =
  | 'Jones'
  | 'Roxas'
  | 'San Mariano'
  | 'Echague'
  | 'Angadanan'
  | 'Cauayan'
  | 'San Mateo'
  | 'Santiago';

export interface CampusGroup {
  id: string;
  label: string;
  campuses: CampusName[];
}

export interface StudentProfile {
  firstName: string;
  fullName: string;
  email: string;
  studentNumber: string;
  program: string;
  yearLevel: string;
  semester: string;
}

export interface GradeComponent {
  term: string;
  weight: string;
  score: string;
  status: 'Completed' | 'In Progress' | 'Upcoming';
}

export interface CourseSubject {
  id: string;
  courseCode?: string;
  courseTitle: string;
  subjectTeacher: string;
  units: number;
  progressPercent: number;
  scheduleDay: string;
  scheduleTime: string;
  room: string;
  currentGrade: string;
  gradeComponents: GradeComponent[];
}

export interface ApplicationRequirement {
  id: string;
  title: string;
  category: string;
  status: 'Verified' | 'Pending Review' | 'Submitted';
  updatedAt: string;
}

export interface FacultyDirectoryItem {
  id: string;
  name: string;
  department: string;
  designation: string;
  consultationHours: string;
  email: string;
}

export interface LibraryResourceItem {
  id: string;
  title: string;
  author: string;
  callNumber: string;
  category: string;
  availability: 'Available' | 'Checked Out';
}
