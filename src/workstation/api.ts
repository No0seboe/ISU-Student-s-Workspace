async function postJson<T>(url: string, body: Record<string, unknown>): Promise<T> {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  const payload = (await response.json().catch(() => ({}))) as {
    error?: string;
  } & T;

  if (!response.ok) {
    throw new Error(
      payload?.error || `Request failed with status ${response.status}.`
    );
  }
  return payload;
}

export function extractUploadedDocument(params: {
  fileName: string;
  mimeType: string;
  base64Data: string;
}) {
  return postJson<{ text: string }>('/api/ai/extract-document', params);
}

export function askStudyAssistant(params: {
  mode: 'summary' | 'terms' | 'explain' | 'chat';
  noteTitle: string;
  noteContent: string;
  question?: string;
}) {
  return postJson<{ reply: string }>('/api/ai/assistant', params);
}

export function generateStudySetFromNote(params: {
  noteTitle: string;
  noteContent: string;
}) {
  return postJson<{
    flashcards: Array<{ front: string; back: string; topic: string }>;
    quiz: Array<{
      question: string;
      options: string[];
      correctIndex: number;
      explanation: string;
    }>;
  }>('/api/ai/study-set', params);
}

export function transcribeLectureAudio(params: {
  mimeType: string;
  base64Audio: string;
}) {
  return postJson<{
    transcript: string;
    segments: Array<{ timestamp: string; text: string }>;
    examHints: string[];
    summary: string;
  }>('/api/ai/transcribe', params);
}

export function parseSyllabusWithAi(params: {
  courseName: string;
  syllabusText: string;
}) {
  return postJson<{
    courseCode?: string;
    courseTitle?: string;
    instructor?: string;
    schedule?: string;
    gradeComponents: Array<{ name: string; weight: number }>;
    deadlines: Array<{ title: string; dueDate: string; type: string }>;
  }>('/api/ai/parse-syllabus', params);
}

export function generateCitationsWithAi(params: {
  sourceInput: string;
  sourceType: 'url' | 'book' | 'article';
}) {
  return postJson<{
    apa: string;
    mla: string;
    ieee: string;
    inTextApa: string;
  }>('/api/ai/citation', params);
}

export function readFileAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const commaIdx = result.indexOf(',');
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(new Error('Could not read selected file.'));
    reader.readAsDataURL(file);
  });
}

export function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const commaIdx = result.indexOf(',');
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(new Error('Could not encode audio recording.'));
    reader.readAsDataURL(blob);
  });
}
