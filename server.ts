import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, Type } from '@google/genai';
import mammoth from 'mammoth';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const TEXT_MODEL = 'gemini-4-hydrogen';
const TRANSCRIBE_MODEL = 'gemini-3.5-transcribe';

const ALLOWED_AUDIO_MIMES = new Set([
  'audio/webm',
  'audio/mp3',
  'audio/mpeg',
  'audio/wav',
  'audio/ogg',
  'audio/mp4',
  'audio/x-m4a',
  'audio/flac',
]);

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    const err = new Error(
      'Gemini API key is not configured. Please check Settings > Secrets to configure GEMINI_API_KEY.'
    );
    (err as Error & { statusCode?: number }).statusCode = 503;
    throw err;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function sendAiError(res: Response, error: unknown, fallbackMessage: string) {
  const errObj = error as { status?: number; statusCode?: number; message?: string };
  const rawMessage = errObj?.message || fallbackMessage;
  const status =
    errObj?.statusCode ||
    (errObj?.status && errObj.status >= 400 && errObj.status < 600
      ? errObj.status
      : 500);

  let userMessage = rawMessage;
  if (rawMessage.includes('API_KEY_INVALID') || status === 403) {
    userMessage =
      'Unable to authenticate with Gemini. Please verify your API key in Settings > Secrets.';
  } else if (rawMessage.includes('RESOURCE_EXHAUSTED') || status === 429) {
    userMessage =
      'Gemini rate limit reached. Please wait a moment and try again.';
  }

  res.status(status).json({ error: userMessage });
}

function parseJsonSafely<T>(rawText: string | undefined, fallback: T): T {
  const trimmed = (rawText || '').trim();
  if (!trimmed) return fallback;
  try {
    return JSON.parse(trimmed) as T;
  } catch {
    const cleaned = trimmed
      .replace(/^```(?:json)?/i, '')
      .replace(/```$/i, '')
      .trim();
    return JSON.parse(cleaned) as T;
  }
}

function normalizeTextInput(value: unknown, maxLength: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLength);
}

async function createApp() {
  const app = express();
  app.use(express.json({ limit: '16mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  // 1. Document Extraction (DOCX via mammoth, PDF via Gemini native PDF understanding)
  app.post('/api/ai/extract-document', async (req: Request, res: Response) => {
    try {
      const fileName = normalizeTextInput(req.body?.fileName, 200);
      const mimeType = normalizeTextInput(req.body?.mimeType, 120);
      const base64Data =
        typeof req.body?.base64Data === 'string' ? req.body.base64Data.trim() : '';

      if (!fileName || !base64Data) {
        res.status(400).json({ error: 'Missing file name or file data.' });
        return;
      }
      if (base64Data.length > 14_000_000) {
        res.status(413).json({ error: 'File is too large. Please keep uploads under 10 MB.' });
        return;
      }

      const lower = fileName.toLowerCase();
      if (
        lower.endsWith('.docx') ||
        mimeType ===
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
      ) {
        const buffer = Buffer.from(base64Data, 'base64');
        const result = await mammoth.extractRawText({ buffer });
        const extracted = (result.value || '').trim();
        res.json({
          text: extracted || 'No readable text found in this DOCX document.',
        });
        return;
      }

      if (lower.endsWith('.pdf') || mimeType === 'application/pdf') {
        const ai = getGeminiClient();
        const response = await ai.models.generateContent({
          model: TEXT_MODEL,
          contents: {
            parts: [
              {
                inlineData: {
                  mimeType: 'application/pdf',
                  data: base64Data,
                },
              },
              {
                text: 'Extract the clean, well-structured Markdown text content from this academic PDF document. Preserve headings, bullet points, equations, and definitions accurately without inventing content.',
              },
            ],
          },
        });
        res.json({
          text: (response.text || '').trim() || 'Could not extract text from PDF.',
        });
        return;
      }

      res.status(400).json({ error: 'Unsupported document format. Upload TXT, MD, PDF, or DOCX.' });
    } catch (error) {
      sendAiError(res, error, 'Failed to extract document text.');
    }
  });

  // 2. Study & AI Suite — Assistant / Summarizer / Key Terms / Explain / Chat
  app.post('/api/ai/assistant', async (req: Request, res: Response) => {
    try {
      const mode = normalizeTextInput(req.body?.mode, 40) || 'chat';
      const noteTitle = normalizeTextInput(req.body?.noteTitle, 160) || 'Study Note';
      const noteContent = normalizeTextInput(req.body?.noteContent, 28_000);
      const question = normalizeTextInput(req.body?.question, 2_000);

      if (!noteContent && !question) {
        res.status(400).json({ error: 'Please open a note or enter a study question.' });
        return;
      }

      let prompt = '';
      if (mode === 'summary') {
        prompt = `Summarize the following study note titled "${noteTitle}" into crisp, high-yield bullet points organized by topic, followed by a 2-sentence takeaway.\n\nCONTENT:\n${noteContent}`;
      } else if (mode === 'terms') {
        prompt = `Extract the key academic terms, formulas, and concepts from "${noteTitle}". Format each as "**Term** — concise exam-ready definition".\n\nCONTENT:\n${noteContent}`;
      } else if (mode === 'explain') {
        prompt = `Explain the most complex concepts in "${noteTitle}" in plain, intuitive language using concrete real-world analogies and step-by-step reasoning.\n\nFOCUS QUESTION (optional): ${question || 'Explain the core ideas clearly.'}\n\nCONTENT:\n${noteContent}`;
      } else {
        prompt = `Answer the student's question directly and accurately using the provided study note "${noteTitle}" as primary context.\n\nSTUDENT QUESTION:\n${question}\n\nSTUDY NOTE CONTENT:\n${noteContent}`;
      }

      const ai = getGeminiClient();
      const response = await ai.models.generateContent({
        model: TEXT_MODEL,
        contents: prompt,
        config: {
          systemInstruction:
            'You are an academic study coach inside ISU Student Workstation. Give clear, concise, structured Markdown responses tailored for university students preparing for exams.',
        },
      });

      res.json({ reply: (response.text || '').trim() });
    } catch (error) {
      sendAiError(res, error, 'Failed to generate AI study response.');
    }
  });

  // 3. Auto Flashcards & Quiz Generator (Structured JSON Output)
  app.post('/api/ai/study-set', async (req: Request, res: Response) => {
    try {
      const noteTitle = normalizeTextInput(req.body?.noteTitle, 160) || 'Study Material';
      const noteContent = normalizeTextInput(req.body?.noteContent, 28_000);

      if (noteContent.length < 20) {
        res.status(400).json({
          error: 'Please provide at least a paragraph of note content to generate a study set.',
        });
        return;
      }

      const ai = getGeminiClient();
      const response = await ai.models.generateContent({
        model: TEXT_MODEL,
        contents: `Generate a focused university study set from the following material titled "${noteTitle}". Create 6 spaced-repetition flashcards and 5 multiple-choice quiz questions with 4 distinct options each and a brief explanation.\n\nMATERIAL:\n${noteContent}`,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              flashcards: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    front: { type: Type.STRING },
                    back: { type: Type.STRING },
                    topic: { type: Type.STRING },
                  },
                  required: ['front', 'back', 'topic'],
                },
              },
              quiz: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    question: { type: Type.STRING },
                    options: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                    },
                    correctIndex: { type: Type.INTEGER },
                    explanation: { type: Type.STRING },
                  },
                  required: ['question', 'options', 'correctIndex', 'explanation'],
                },
              },
            },
            required: ['flashcards', 'quiz'],
          },
        },
      });

      const parsed = parseJsonSafely<{
        flashcards: Array<{ front: string; back: string; topic: string }>;
        quiz: Array<{
          question: string;
          options: string[];
          correctIndex: number;
          explanation: string;
        }>;
      }>(response.text, { flashcards: [], quiz: [] });

      res.json(parsed);
    } catch (error) {
      sendAiError(res, error, 'Failed to generate flashcards and quiz.');
    }
  });

  // 4. Audio Lecture Transcriber (gemini-3.5-transcribe + structured Key Exam Hints)
  app.post('/api/ai/transcribe', async (req: Request, res: Response) => {
    try {
      const rawMime = normalizeTextInput(req.body?.mimeType, 80).split(';')[0].toLowerCase();
      const base64Audio =
        typeof req.body?.base64Audio === 'string' ? req.body.base64Audio.trim() : '';

      if (!base64Audio) {
        res.status(400).json({ error: 'No audio payload received.' });
        return;
      }
      if (base64Audio.length > 14_000_000) {
        res.status(413).json({ error: 'Audio recording is too large. Keep clips under 10 MB.' });
        return;
      }

      const mimeType = ALLOWED_AUDIO_MIMES.has(rawMime) ? rawMime : 'audio/webm';
      const ai = getGeminiClient();

      // Step 1: Transcribe audio using gemini-3.5-transcribe
      const transcribeResp = await ai.models.generateContent({
        model: TRANSCRIBE_MODEL,
        contents: {
          parts: [
            {
              inlineData: {
                mimeType,
                data: base64Audio,
              },
            },
            {
              text: 'Transcribe this lecture audio accurately with clear speaker/segment timestamps (e.g., [00:00], [00:25]) whenever a new point starts.',
            },
          ],
        },
      });

      const rawTranscript = (transcribeResp.text || '').trim();

      // Step 2: Structure timestamped lines + extract Key Exam Hints with gemini-4-hydrogen
      const analysisResp = await ai.models.generateContent({
        model: TEXT_MODEL,
        contents: `From this lecture transcript, produce clean timestamped segments, a concise summary, and high-yield "Key Exam Hints" (definitions, emphasized formulas, potential exam questions).\n\nTRANSCRIPT:\n${rawTranscript}`,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              segments: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    timestamp: { type: Type.STRING },
                    text: { type: Type.STRING },
                  },
                  required: ['timestamp', 'text'],
                },
              },
              examHints: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              summary: { type: Type.STRING },
            },
            required: ['segments', 'examHints', 'summary'],
          },
        },
      });

      const structured = parseJsonSafely<{
        segments: Array<{ timestamp: string; text: string }>;
        examHints: string[];
        summary: string;
      }>(analysisResp.text, {
        segments: [{ timestamp: '00:00', text: rawTranscript }],
        examHints: [],
        summary: '',
      });

      res.json({
        transcript: rawTranscript,
        ...structured,
      });
    } catch (error) {
      sendAiError(res, error, 'Failed to transcribe lecture audio.');
    }
  });

  // 5. AI Syllabus Parser (Extracts grade weights + exam/assignment deadlines)
  app.post('/api/ai/parse-syllabus', async (req: Request, res: Response) => {
    try {
      const courseName = normalizeTextInput(req.body?.courseName, 140) || 'Course';
      const syllabusText = normalizeTextInput(req.body?.syllabusText, 24_000);

      if (syllabusText.length < 20) {
        res.status(400).json({ error: 'Please paste or upload syllabus text first.' });
        return;
      }

      const todayIso = new Date().toISOString().slice(0, 10);
      const ai = getGeminiClient();
      const response = await ai.models.generateContent({
        model: TEXT_MODEL,
        contents: `Parse this university course syllabus for "${courseName}". Today is ${todayIso}. Extract:\n1) Grading breakdown components with percentage weights summing to 100.\n2) Upcoming exams, projects, or assignment deadlines as ISO dates (YYYY-MM-DD). If a syllabus only gives relative weeks or months without a year, infer realistic upcoming dates after ${todayIso}.\n\nSYLLABUS:\n${syllabusText}`,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              courseCode: { type: Type.STRING },
              courseTitle: { type: Type.STRING },
              instructor: { type: Type.STRING },
              schedule: { type: Type.STRING },
              gradeComponents: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    name: { type: Type.STRING },
                    weight: { type: Type.NUMBER },
                  },
                  required: ['name', 'weight'],
                },
              },
              deadlines: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    dueDate: { type: Type.STRING },
                    type: { type: Type.STRING },
                  },
                  required: ['title', 'dueDate', 'type'],
                },
              },
            },
            required: ['gradeComponents', 'deadlines'],
          },
        },
      });

      const parsed = parseJsonSafely(response.text, {
        gradeComponents: [],
        deadlines: [],
      });
      res.json(parsed);
    } catch (error) {
      sendAiError(res, error, 'Failed to parse syllabus.');
    }
  });

  // 6. One-Click Citation Generator (APA 7th, MLA 9th, IEEE)
  app.post('/api/ai/citation', async (req: Request, res: Response) => {
    try {
      const sourceInput = normalizeTextInput(req.body?.sourceInput, 2_000);
      const sourceType = normalizeTextInput(req.body?.sourceType, 40) || 'article';

      if (!sourceInput) {
        res.status(400).json({ error: 'Please paste a URL, book title, DOI, or article metadata.' });
        return;
      }

      const ai = getGeminiClient();
      const response = await ai.models.generateContent({
        model: TEXT_MODEL,
        contents: `Format the following ${sourceType} reference cleanly into APA 7th edition, MLA 9th edition, and IEEE citation styles. If details like author or date are not present in the input, use standard academic placeholders (e.g., n.d.) without fabricating fake authors.\n\nSOURCE INPUT:\n${sourceInput}`,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              apa: { type: Type.STRING },
              mla: { type: Type.STRING },
              ieee: { type: Type.STRING },
              inTextApa: { type: Type.STRING },
            },
            required: ['apa', 'mla', 'ieee', 'inTextApa'],
          },
        },
      });

      const parsed = parseJsonSafely(response.text, {
        apa: '',
        mla: '',
        ieee: '',
        inTextApa: '',
      });
      res.json(parsed);
    } catch (error) {
      sendAiError(res, error, 'Failed to format citations.');
    }
  });

  // Mount Vite middleware in development or serve built dist in production
  const isProd = process.env.NODE_ENV === 'production';
  const distDir = path.resolve(__dirname, 'dist');

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else if (fs.existsSync(distDir)) {
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ISU Student Workstation running on http://localhost:${PORT}`);
  });
}

createApp().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
