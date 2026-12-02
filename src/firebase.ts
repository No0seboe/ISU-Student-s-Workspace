import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  getDocFromServer,
  getFirestore,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import type { StudentSession } from './workstation/types';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({
  prompt: 'select_account',
});

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

void testConnection();

const DEFAULT_STUDENT_NUMBER = '2026-04182';
const DEFAULT_PROGRAM = 'BS Information Technology';
const DEFAULT_CAMPUS = 'Roxas Campus';
const VALID_ID_REGEX = /^[a-zA-Z0-9_-]+$/;

function clampString(value: string, maxLen: number, fallback: string): string {
  const cleaned = String(value || '').trim();
  if (!cleaned) return fallback.slice(0, maxLen);
  return cleaned.slice(0, maxLen);
}

function buildNameFromEmail(email: string): string {
  const handle = (email.split('@')[0] || 'Student').trim();
  const formatted = handle
    .replace(/[._-]+/g, ' ')
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
  return formatted || 'ISU Student';
}

export function mapFirebaseUserToSession(
  user: User,
  stored?: Partial<StudentSession>
): StudentSession {
  const email = clampString(user.email || '', 160, 'student@gmail.com');
  const fullName = clampString(
    stored?.fullName || user.displayName || buildNameFromEmail(email),
    100,
    'ISU Student'
  );
  const firstName = clampString(
    stored?.firstName || fullName.split(/\s+/)[0] || 'Student',
    60,
    'Student'
  );
  const photoURL = clampString(
    user.photoURL || stored?.photoURL || '',
    500,
    ''
  );

  return {
    uid: user.uid,
    firstName,
    fullName,
    email,
    studentNumber: clampString(
      stored?.studentNumber || DEFAULT_STUDENT_NUMBER,
      32,
      DEFAULT_STUDENT_NUMBER
    ),
    program: clampString(
      stored?.program || DEFAULT_PROGRAM,
      120,
      DEFAULT_PROGRAM
    ),
    campus: clampString(
      stored?.campus || DEFAULT_CAMPUS,
      80,
      DEFAULT_CAMPUS
    ),
    ...(photoURL ? { photoURL } : {}),
    authProvider: 'google',
  };
}

export async function syncGoogleUserProfile(user: User): Promise<StudentSession> {
  const fallbackSession = mapFirebaseUserToSession(user);
  if (!user.uid || !VALID_ID_REGEX.test(user.uid) || !user.emailVerified) {
    return fallbackSession;
  }

  const docPath = `users/${user.uid}`;
  const userRef = doc(db, 'users', user.uid);

  let existingData: Record<string, unknown> | null = null;
  try {
    const snap = await getDoc(userRef);
    if (snap.exists()) {
      existingData = snap.data() as Record<string, unknown>;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, docPath);
  }

  const session = mapFirebaseUserToSession(user, {
    fullName: typeof existingData?.fullName === 'string' ? existingData.fullName : undefined,
    firstName: typeof existingData?.firstName === 'string' ? existingData.firstName : undefined,
    studentNumber:
      typeof existingData?.studentNumber === 'string'
        ? existingData.studentNumber
        : undefined,
    program: typeof existingData?.program === 'string' ? existingData.program : undefined,
    campus: typeof existingData?.campus === 'string' ? existingData.campus : undefined,
    photoURL: typeof existingData?.photoUrl === 'string' ? existingData.photoUrl : undefined,
  });

  if (existingData) {
    const updatePayload: Record<string, unknown> = {
      fullName: session.fullName,
      firstName: session.firstName,
      email: session.email,
      studentNumber: session.studentNumber,
      program: session.program,
      campus: session.campus,
      authProvider: 'google',
      updatedAt: serverTimestamp(),
    };
    if (session.photoURL) {
      updatePayload.photoUrl = session.photoURL;
    }
    try {
      await updateDoc(userRef, updatePayload);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, docPath);
    }
  } else {
    const createPayload: Record<string, unknown> = {
      uid: user.uid,
      fullName: session.fullName,
      firstName: session.firstName,
      email: session.email,
      studentNumber: session.studentNumber,
      program: session.program,
      campus: session.campus,
      authProvider: 'google',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (session.photoURL) {
      createPayload.photoUrl = session.photoURL;
    }
    try {
      await setDoc(userRef, createPayload);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, docPath);
    }
  }

  return session;
}

export function formatFirebaseAuthError(error: unknown): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code || '')
      : '';

  switch (code) {
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return 'Google sign-in was cancelled before completing.';
    case 'auth/popup-blocked':
      return 'Your browser blocked the Google sign-in popup. Please allow popups for this site and try again.';
    case 'auth/network-request-failed':
      return 'Network error while contacting Google Sign-In. Please check your connection and try again.';
    case 'auth/unauthorized-domain':
      return 'This preview domain is not yet authorized for Google Sign-In. Please try again from the app URL.';
    default:
      return 'Unable to complete Google Sign-In right now. Please try again.';
  }
}

export async function signInWithGoogleAccount(): Promise<StudentSession> {
  const credential = await signInWithPopup(auth, googleProvider);
  const user = credential.user;
  try {
    return await syncGoogleUserProfile(user);
  } catch {
    // Profile sync errors are already logged via handleFirestoreError;
    // still allow the verified Google sign-in session to enter the workspace.
    return mapFirebaseUserToSession(user);
  }
}

export async function signOutFirebaseAccount(): Promise<void> {
  try {
    if (auth.currentUser) {
      await signOut(auth);
    }
  } catch (error) {
    console.error('Firebase sign-out failed:', error);
  }
}

export function subscribeFirebaseAuth(
  callback: (user: User | null) => void
): () => void {
  return onAuthStateChanged(auth, callback);
}
