import type {
  ApplicationRequirement,
  CampusGroup,
  CampusName,
  CourseSubject,
  FacultyDirectoryItem,
  LibraryResourceItem,
  StudentProfile,
} from '../types/portal';

export const DEFAULT_STUDENT: StudentProfile = {
  firstName: 'Darwin',
  fullName: 'Darwin Magbual',
  email: 'magbualdarwin@gmail.com',
  studentNumber: '25-0182',
  program: 'Bachelor of Science in Information Technology',
  yearLevel: '1st Year',
  semester: '2nd Semester, AY 2026–2027',
};

export const CAMPUS_GROUPS: CampusGroup[] = [
  {
    id: 'northern-cluster',
    label: 'Cluster I',
    campuses: ['Jones', 'Roxas', 'San Mariano'],
  },
  {
    id: 'central-cluster',
    label: 'Cluster II',
    campuses: ['Echague', 'Angadanan', 'Cauayan'],
  },
  {
    id: 'southern-cluster',
    label: 'Cluster III',
    campuses: ['San Mateo', 'Santiago'],
  },
];

export const CAMPUS_METADATA: Record<
  CampusName,
  { provinceArea: string; focus: string; registrarCode: string }
> = {
  Jones: {
    provinceArea: 'Southern Isabela',
    focus: 'Agriculture, Forestry & Fisheries',
    registrarCode: 'ISU-JNS',
  },
  Roxas: {
    provinceArea: 'Western Isabela',
    focus: 'Information Technology, Education & Business',
    registrarCode: 'ISU-RXS',
  },
  'San Mariano': {
    provinceArea: 'Eastern Isabela',
    focus: 'Environmental Science & Agribusiness',
    registrarCode: 'ISU-SMN',
  },
  Echague: {
    provinceArea: 'Main Campus',
    focus: 'Engineering, Sciences, Law & Graduate Studies',
    registrarCode: 'ISU-ECH',
  },
  Angadanan: {
    provinceArea: 'Central Isabela',
    focus: 'Industrial Technology & Criminology',
    registrarCode: 'ISU-ANG',
  },
  Cauayan: {
    provinceArea: 'Cauayan City',
    focus: 'Computing Studies, Law & Health Sciences',
    registrarCode: 'ISU-CYN',
  },
  'San Mateo': {
    provinceArea: 'Central-West Isabela',
    focus: 'Agri-Technology & Teacher Education',
    registrarCode: 'ISU-SMT',
  },
  Santiago: {
    provinceArea: 'Santiago City Extension',
    focus: 'Management & Extension Programs',
    registrarCode: 'ISU-STG',
  },
};

export const ISU_VISION_TEXT =
  'By 2030, ISU as a model SMART-green university internationally recognized for positive societal transformation.';

export const ISU_MISSION_TEXT =
  'The Isabela State University is committed to develop lifelong and future-ready professionals empowered to become generators of knowledge and agents of positive change for the inclusive and sustainable transformation of communities and viable resource generation management through paramount SMART-green higher education experience.';

export const ENROLLED_COURSES: CourseSubject[] = [
  {
    id: 'course-1064',
    courseCode: '1064',
    courseTitle: 'Understanding the Self',
    subjectTeacher: '[Placeholder]',
    units: 3,
    progressPercent: 25,
    scheduleDay: 'Mon / Wed',
    scheduleTime: '08:30 AM – 10:00 AM',
    room: 'Academic Bldg, Rm 204',
    currentGrade: '1.50 (Prelim)',
    gradeComponents: [
      {
        term: 'Prelim Period',
        weight: '25%',
        score: '1.50',
        status: 'Completed',
      },
      {
        term: 'Midterm Period',
        weight: '25%',
        score: 'Pending',
        status: 'In Progress',
      },
      {
        term: 'Semi-Final Period',
        weight: '25%',
        score: '—',
        status: 'Upcoming',
      },
      {
        term: 'Final Period',
        weight: '25%',
        score: '—',
        status: 'Upcoming',
      },
    ],
  },
  {
    id: 'course-nstp-2',
    courseTitle: 'NSTP 2 CWTS/LTS/MS',
    subjectTeacher: '[Placeholder]',
    units: 3,
    progressPercent: 25,
    scheduleDay: 'Saturday',
    scheduleTime: '07:30 AM – 10:30 AM',
    room: 'Roxas Campus Grounds / Hall B',
    currentGrade: '1.25 (Prelim)',
    gradeComponents: [
      {
        term: 'Module 1: Civic Orientation',
        weight: '25%',
        score: '1.25',
        status: 'Completed',
      },
      {
        term: 'Module 2: Community Immersion Plan',
        weight: '25%',
        score: 'Pending',
        status: 'In Progress',
      },
      {
        term: 'Module 3: Field Implementation',
        weight: '25%',
        score: '—',
        status: 'Upcoming',
      },
      {
        term: 'Module 4: Reflection & Evaluation',
        weight: '25%',
        score: '—',
        status: 'Upcoming',
      },
    ],
  },
];

export const APPLICATION_REQUIREMENTS: ApplicationRequirement[] = [
  {
    id: 'req-1',
    title: 'Admission Form & Student Profile Sheet',
    category: 'Registrar',
    status: 'Verified',
    updatedAt: 'Nov 04, 2026',
  },
  {
    id: 'req-2',
    title: 'Senior High School Report Card (Form 138)',
    category: 'Academic Credential',
    status: 'Verified',
    updatedAt: 'Nov 06, 2026',
  },
  {
    id: 'req-3',
    title: 'Certificate of Good Moral Character',
    category: 'Student Affairs',
    status: 'Verified',
    updatedAt: 'Nov 06, 2026',
  },
  {
    id: 'req-4',
    title: 'NSTP Component Selection (CWTS / LTS / MS)',
    category: 'Enrollment',
    status: 'Submitted',
    updatedAt: 'Nov 12, 2026',
  },
];

export const FACULTY_DIRECTORY: FacultyDirectoryItem[] = [
  {
    id: 'fac-1',
    name: 'Prof. Elena R. Bautista',
    department: 'General Education & Social Sciences',
    designation: 'Course Coordinator — Understanding the Self',
    consultationHours: 'Tue / Thu · 1:00 PM – 3:00 PM',
    email: 'ebautista@isu.edu.ph',
  },
  {
    id: 'fac-2',
    name: 'Engr. Marco V. Dela Cruz',
    department: 'NSTP & Civic Welfare Office',
    designation: 'NSTP Coordinator — CWTS / LTS / MS',
    consultationHours: 'Fri · 9:00 AM – 12:00 PM',
    email: 'mdelacruz@isu.edu.ph',
  },
  {
    id: 'fac-3',
    name: 'Dr. Clarissa T. Mendoza',
    department: 'College of Computing Studies, ICT',
    designation: 'Program Chair — Roxas Campus',
    consultationHours: 'Mon / Wed · 2:00 PM – 4:00 PM',
    email: 'cmendoza@isu.edu.ph',
  },
];

export const LIBRARY_RESOURCES: LibraryResourceItem[] = [
  {
    id: 'lib-1',
    title: 'Understanding the Self: Holistic Perspectives in Higher Education',
    author: 'Alata, E. J. P., Caslib, B. N., & Serafica, J. P. J.',
    callNumber: 'BF 697 .A43 2024',
    category: 'General Education',
    availability: 'Available',
  },
  {
    id: 'lib-2',
    title: 'Civic Welfare Training Service & Community Development Manual',
    author: 'ISU NSTP Curriculum Committee',
    callNumber: 'HN 720 .I88 2025',
    category: 'NSTP',
    availability: 'Available',
  },
  {
    id: 'lib-3',
    title: 'SMART-Green Campus Sustainability & Resource Management',
    author: 'Isabela State University Press',
    callNumber: 'GE 195 .I83 2025',
    category: 'Institutional',
    availability: 'Checked Out',
  },
];
