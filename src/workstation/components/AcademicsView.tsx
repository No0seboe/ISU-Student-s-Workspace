import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  BookMarked,
  Calculator,
  Check,
  Copy,
  FileUp,
  GraduationCap,
  Plus,
  Quote,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  extractUploadedDocument,
  generateCitationsWithAi,
  parseSyllabusWithAi,
  readFileAsBase64,
} from '../api';
import {
  calculateCourseSimulation,
  calculateOverallGwa,
  percentageToPhilippineGwa,
} from '../store';
import type {
  CitationItem,
  CourseItem,
  DeadlineItem,
  GradeComponent,
} from '../types';
import { WorkstationSelect } from './WorkstationSelect';

interface AcademicsViewProps {
  courses: CourseItem[];
  citations: CitationItem[];
  onAddCourse: (course: Omit<CourseItem, 'id'>) => string;
  onUpdateCourse: (courseId: string, patch: Partial<CourseItem>) => void;
  onDeleteCourse: (courseId: string) => void;
  onImportDeadlines: (items: Array<Omit<DeadlineItem, 'id' | 'completed'>>) => void;
  onSaveCitation: (citation: CitationItem) => void;
  onDeleteCitation: (id: string) => void;
}

type AcademicsSubTab = 'courses' | 'simulator' | 'citations';

export const AcademicsView: React.FC<AcademicsViewProps> = ({
  courses,
  citations,
  onAddCourse,
  onUpdateCourse,
  onDeleteCourse,
  onImportDeadlines,
  onSaveCitation,
  onDeleteCitation,
}) => {
  const [subTab, setSubTab] = useState<AcademicsSubTab>('courses');
  const [selectedCourseId, setSelectedCourseId] = useState<string>(
    courses[0]?.id || ''
  );

  // Add Course form
  const [showAddCourse, setShowAddCourse] = useState(false);
  const [cCode, setCCode] = useState('');
  const [cTitle, setCTitle] = useState('');
  const [cInstructor, setCInstructor] = useState('');
  const [cSchedule, setCSchedule] = useState('');
  const [cUnits, setCUnits] = useState(3);

  // AI Syllabus Parser
  const [syllabusText, setSyllabusText] = useState('');
  const [syllabusLoading, setSyllabusLoading] = useState(false);
  const [syllabusError, setSyllabusError] = useState('');
  const [syllabusSuccess, setSyllabusSuccess] = useState('');

  // Citation Generator
  const [sourceInput, setSourceInput] = useState('');
  const [sourceType, setSourceType] = useState<'url' | 'book' | 'article'>('article');
  const [citeLoading, setCiteLoading] = useState(false);
  const [citeError, setCiteError] = useState('');
  const [copiedKey, setCopiedKey] = useState('');

  const selectedCourse =
    courses.find((c) => c.id === selectedCourseId) || courses[0] || null;

  const overallGwa = useMemo(() => calculateOverallGwa(courses), [courses]);

  const activeSim = useMemo(() => {
    if (!selectedCourse) return null;
    return calculateCourseSimulation(
      selectedCourse.components,
      selectedCourse.targetGrade
    );
  }, [selectedCourse]);

  function handleCreateCourse(e: React.FormEvent) {
    e.preventDefault();
    if (!cCode.trim() || !cTitle.trim()) return;
    const newId = onAddCourse({
      code: cCode.trim().toUpperCase(),
      title: cTitle.trim(),
      instructor: cInstructor.trim() || 'TBA',
      schedule: cSchedule.trim() || 'Schedule TBA',
      units: Math.max(1, Number(cUnits) || 3),
      targetGrade: 90,
      components: [
        { id: `gc-${Date.now()}-1`, name: 'Prelim Period', weight: 25, score: null },
        { id: `gc-${Date.now()}-2`, name: 'Midterm Period', weight: 25, score: null },
        { id: `gc-${Date.now()}-3`, name: 'Quizzes & Labs', weight: 20, score: null },
        { id: `gc-${Date.now()}-4`, name: 'Final Exam', weight: 30, score: null },
      ],
    });
    setSelectedCourseId(newId);
    setCCode('');
    setCTitle('');
    setCInstructor('');
    setCSchedule('');
    setShowAddCourse(false);
  }

  async function handleSyllabusFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setSyllabusError('');
    setSyllabusLoading(true);
    try {
      const lower = file.name.toLowerCase();
      if (lower.endsWith('.txt') || lower.endsWith('.md')) {
        setSyllabusText(await file.text());
      } else if (lower.endsWith('.pdf') || lower.endsWith('.docx')) {
        const base64Data = await readFileAsBase64(file);
        const resp = await extractUploadedDocument({
          fileName: file.name,
          mimeType: file.type,
          base64Data,
        });
        setSyllabusText(resp.text);
      } else {
        throw new Error('Upload a PDF, DOCX, or TXT syllabus.');
      }
    } catch (err) {
      setSyllabusError((err as Error).message || 'Could not read syllabus file.');
    } finally {
      setSyllabusLoading(false);
    }
  }

  async function handleParseSyllabus() {
    if (!syllabusText.trim()) return;
    setSyllabusError('');
    setSyllabusSuccess('');
    setSyllabusLoading(true);
    try {
      const parsed = await parseSyllabusWithAi({
        courseName: selectedCourse
          ? `${selectedCourse.code} ${selectedCourse.title}`
          : 'University Course',
        syllabusText,
      });

      const components: GradeComponent[] = (parsed.gradeComponents || []).map(
        (g, idx) => ({
          id: `sy-${Date.now()}-${idx}`,
          name: g.name,
          weight: Number(g.weight) || 0,
          score: null,
        })
      );

      if (selectedCourse && components.length > 0) {
        onUpdateCourse(selectedCourse.id, {
          components,
          instructor: parsed.instructor || selectedCourse.instructor,
          schedule: parsed.schedule || selectedCourse.schedule,
        });
      }

      const validTypes = new Set(['Exam', 'Assignment', 'Project', 'Quiz', 'Lab']);
      const extractedDeadlines = (parsed.deadlines || [])
        .filter((d) => d.title && /^\d{4}-\d{2}-\d{2}$/.test(d.dueDate))
        .map((d) => ({
          title: d.title,
          courseCode: parsed.courseCode || selectedCourse?.code || 'COURSE',
          dueDate: d.dueDate,
          type: (validTypes.has(d.type) ? d.type : 'Exam') as DeadlineItem['type'],
        }));

      if (extractedDeadlines.length > 0) {
        onImportDeadlines(extractedDeadlines);
      }

      setSyllabusSuccess(
        `Extracted ${components.length} grade weight(s) and added ${extractedDeadlines.length} deadline(s) to your Smart Deadline Tracker.`
      );
    } catch (err) {
      setSyllabusError((err as Error).message || 'Failed to parse syllabus.');
    } finally {
      setSyllabusLoading(false);
    }
  }

  function updateComponent(
    course: CourseItem,
    compId: string,
    patch: Partial<GradeComponent>
  ) {
    const next = course.components.map((c) =>
      c.id === compId ? { ...c, ...patch } : c
    );
    onUpdateCourse(course.id, { components: next });
  }

  function addComponentRow(course: CourseItem) {
    const next: GradeComponent[] = [
      ...course.components,
      {
        id: `gc-${Date.now()}`,
        name: 'New Component',
        weight: 10,
        score: null,
      },
    ];
    onUpdateCourse(course.id, { components: next });
  }

  function removeComponentRow(course: CourseItem, compId: string) {
    onUpdateCourse(course.id, {
      components: course.components.filter((c) => c.id !== compId),
    });
  }

  async function handleGenerateCitation(e: React.FormEvent) {
    e.preventDefault();
    if (!sourceInput.trim() || citeLoading) return;
    setCiteError('');
    setCiteLoading(true);
    try {
      const data = await generateCitationsWithAi({
        sourceInput: sourceInput.trim(),
        sourceType,
      });
      onSaveCitation({
        id: `cit-${Date.now()}`,
        sourceInput: sourceInput.trim(),
        sourceType,
        apa: data.apa,
        mla: data.mla,
        ieee: data.ieee,
        inTextApa: data.inTextApa,
        createdAt: new Date().toLocaleTimeString(),
      });
      setSourceInput('');
    } catch (err) {
      setCiteError((err as Error).message || 'Could not generate citations.');
    } finally {
      setCiteLoading(false);
    }
  }

  function copyCitation(key: string, text: string) {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedKey(key);
    window.setTimeout(() => setCopiedKey(''), 1800);
  }

  return (
    <div className="ws-stack">
      <div className="ws-page-header">
        <div>
          <p className="ws-kicker">Academics &amp; Grades</p>
          <h1 className="ws-page-title">Academic Command Center</h1>
        </div>

        <div className="ws-segmented" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'courses'}
            className={`ws-seg-btn ${subTab === 'courses' ? 'is-active' : ''}`}
            onClick={() => setSubTab('courses')}
          >
            <BookMarked size={14} />
            <span>Courses &amp; Syllabus</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'simulator'}
            className={`ws-seg-btn ${subTab === 'simulator' ? 'is-active' : ''}`}
            onClick={() => setSubTab('simulator')}
          >
            <Calculator size={14} />
            <span>GWA &amp; What-If</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'citations'}
            className={`ws-seg-btn ${subTab === 'citations' ? 'is-active' : ''}`}
            onClick={() => setSubTab('citations')}
          >
            <Quote size={14} />
            <span>Citations</span>
          </button>
        </div>
      </div>

      {/* Summary Metrics Strip */}
      <div className="ws-grid-3">
        <div className="ws-card ws-metric-card">
          <span className="ws-label-sm">Projected GWA (PH 1.0–5.0)</span>
          <span className="ws-stat-big tabular-nums">
            {overallGwa.gwa !== null ? overallGwa.gwa.toFixed(2) : '—'}
          </span>
        </div>
        <div className="ws-card ws-metric-card">
          <span className="ws-label-sm">Weighted Percentage</span>
          <span className="ws-stat-big tabular-nums">
            {overallGwa.averagePercent !== null ? `${overallGwa.averagePercent}%` : '—'}
          </span>
        </div>
        <div className="ws-card ws-metric-card">
          <span className="ws-label-sm">Enrolled Load</span>
          <span className="ws-stat-big tabular-nums">
            {overallGwa.totalUnits} <small>units ({courses.length} courses)</small>
          </span>
        </div>
      </div>

      {/* SUB-TAB 1: COURSE HUB & AI SYLLABUS PARSER */}
      {subTab === 'courses' && (
        <div className="ws-stack">
          <div className="ws-card-header">
            <h2 className="ws-card-title">Course Hub</h2>
            <button
              type="button"
              className="ws-btn ws-btn-primary ws-btn-sm"
              onClick={() => setShowAddCourse((v) => !v)}
            >
              <Plus size={14} />
              <span>Add Course</span>
            </button>
          </div>

          {showAddCourse && (
            <form className="ws-card ws-inline-form" onSubmit={handleCreateCourse}>
              <div className="ws-inline-form-row">
                <input
                  type="text"
                  className="ws-input ws-input-sm"
                  placeholder="Code (e.g. IT 206)"
                  value={cCode}
                  onChange={(e) => setCCode(e.target.value)}
                  required
                />
                <input
                  type="text"
                  className="ws-input"
                  placeholder="Course title..."
                  value={cTitle}
                  onChange={(e) => setCTitle(e.target.value)}
                  required
                />
                <input
                  type="number"
                  min={1}
                  max={6}
                  className="ws-input ws-input-xs tabular-nums"
                  value={cUnits}
                  onChange={(e) => setCUnits(Number(e.target.value) || 3)}
                />
              </div>
              <div className="ws-inline-form-row">
                <input
                  type="text"
                  className="ws-input"
                  placeholder="Instructor name"
                  value={cInstructor}
                  onChange={(e) => setCInstructor(e.target.value)}
                />
                <input
                  type="text"
                  className="ws-input"
                  placeholder="Schedule (e.g. Tue / Thu 1:00 PM)"
                  value={cSchedule}
                  onChange={(e) => setCSchedule(e.target.value)}
                />
                <button type="submit" className="ws-btn ws-btn-primary ws-btn-sm">
                  Create Subject
                </button>
              </div>
            </form>
          )}

          <div className="ws-grid-2">
            {courses.map((course) => {
              const sim = calculateCourseSimulation(
                course.components,
                course.targetGrade
              );
              const isSelected = course.id === selectedCourse?.id;
              return (
                <article
                  key={course.id}
                  className={`ws-card ws-course-card ${isSelected ? 'is-selected' : ''}`}
                >
                  <div className="ws-card-header">
                    <div>
                      <span className="ws-code-badge tabular-nums">
                        {course.code} · {course.units}u
                      </span>
                      <h3 className="ws-course-title">{course.title}</h3>
                    </div>
                    {courses.length > 1 && (
                      <button
                        type="button"
                        className="ws-icon-btn-sm"
                        aria-label={`Delete ${course.code}`}
                        onClick={() => onDeleteCourse(course.id)}
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                  <p className="ws-muted-xs">{course.instructor}</p>
                  <p className="ws-muted-xs">{course.schedule}</p>
                  <div className="ws-course-footer">
                    <span className="tabular-nums ws-label-sm">
                      Standing:{' '}
                      <strong>
                        {sim.currentWeightedAverage !== null
                          ? `${sim.currentWeightedAverage.toFixed(1)}% (GWA ${sim.projectedGwa?.toFixed(2)})`
                          : 'No grades yet'}
                      </strong>
                    </span>
                    <button
                      type="button"
                      className="ws-link-btn"
                      onClick={() => {
                        setSelectedCourseId(course.id);
                        setSubTab('simulator');
                      }}
                    >
                      Simulate Grades →
                    </button>
                  </div>
                </article>
              );
            })}
          </div>

          {/* AI Syllabus Parser */}
          <section className="ws-card ws-stack-sm" aria-label="AI Syllabus Parser">
            <div className="ws-card-header">
              <div className="ws-card-title-row">
                <Sparkles size={16} />
                <h2 className="ws-card-title">AI Syllabus Parser</h2>
              </div>
              <div className="ws-header-actions">
                <WorkstationSelect
                  className="ws-select-course"
                  value={selectedCourse?.id || ''}
                  onChange={(val) => setSelectedCourseId(val)}
                  ariaLabel="Target course for syllabus"
                  options={courses.map((c) => ({
                    value: c.id,
                    label: `${c.code} — ${c.title}`,
                  }))}
                />
                <label className="ws-btn ws-btn-secondary ws-btn-sm ws-file-btn">
                  <FileUp size={14} />
                  <span>Upload Syllabus</span>
                  <input
                    type="file"
                    accept=".txt,.md,.pdf,.docx"
                    hidden
                    disabled={syllabusLoading}
                    onChange={handleSyllabusFile}
                  />
                </label>
              </div>
            </div>

            <textarea
              className="ws-textarea"
              rows={5}
              placeholder="Paste syllabus grading breakdown and exam/project dates here (e.g., 'Midterm Exam 30% on 2026-12-10, Labs 30%, Final Exam 40% on 2026-12-18')..."
              value={syllabusText}
              onChange={(e) => setSyllabusText(e.target.value)}
            />

            {syllabusError && (
              <div className="ws-alert-error" role="alert">
                <AlertCircle size={15} />
                <span>{syllabusError}</span>
              </div>
            )}

            {syllabusSuccess && (
              <div className="ws-alert-success" role="status">
                <Check size={15} />
                <span>{syllabusSuccess}</span>
              </div>
            )}

            {syllabusLoading && (
              <div className="ws-skeleton-stack" aria-busy="true">
                <div className="ws-skeleton-line" style={{ width: '70%' }} />
                <div className="ws-skeleton-line" style={{ width: '50%' }} />
              </div>
            )}

            <div>
              <button
                type="button"
                className="ws-btn ws-btn-primary"
                disabled={syllabusLoading || !syllabusText.trim()}
                onClick={handleParseSyllabus}
              >
                <Sparkles size={15} />
                <span>
                  {syllabusLoading
                    ? 'Parsing Syllabus...'
                    : 'Auto-Extract Weights & Deadlines'}
                </span>
              </button>
            </div>
          </section>
        </div>
      )}

      {/* SUB-TAB 2: INTERACTIVE GWA CALCULATOR & WHAT-IF SIMULATOR */}
      {subTab === 'simulator' && selectedCourse && activeSim && (
        <section className="ws-card ws-stack">
          <div className="ws-card-header">
            <div className="ws-card-title-row">
              <GraduationCap size={18} />
              <h2 className="ws-card-title">
                What-If Grade Simulator — {selectedCourse.code}
              </h2>
            </div>
            <WorkstationSelect
              className="ws-select-course"
              value={selectedCourse.id}
              onChange={(val) => setSelectedCourseId(val)}
              ariaLabel="Select course to simulate"
              options={courses.map((c) => ({
                value: c.id,
                label: `${c.code} — ${c.title}`,
              }))}
            />
          </div>

          {/* Target Grade Slider */}
          <div className="ws-whatif-banner">
            <div className="ws-whatif-slider-col">
              <div className="ws-slider-label-row">
                <span className="ws-label-sm">Target Final Grade</span>
                <span className="ws-code-badge tabular-nums">
                  {selectedCourse.targetGrade}% (GWA{' '}
                  {percentageToPhilippineGwa(selectedCourse.targetGrade).toFixed(2)})
                </span>
              </div>
              <input
                type="range"
                min={75}
                max={100}
                step={0.5}
                value={selectedCourse.targetGrade}
                onChange={(e) =>
                  onUpdateCourse(selectedCourse.id, {
                    targetGrade: Number(e.target.value),
                  })
                }
              />
            </div>

            <div className="ws-whatif-result">
              {activeSim.remainingWeight > 0 && activeSim.neededOnRemaining !== null ? (
                <>
                  <span className="ws-label-sm">
                    Required Avg on Remaining {activeSim.remainingWeight}%
                  </span>
                  <span
                    className={`ws-stat-big tabular-nums ${
                      activeSim.isTargetAchievable ? 'is-nominal' : 'is-alert'
                    }`}
                  >
                    {Math.max(0, activeSim.neededOnRemaining).toFixed(1)}%
                  </span>
                  <span className="ws-muted-xs">
                    {activeSim.neededOnRemaining <= 0
                      ? 'Target already secured!'
                      : activeSim.isTargetAchievable
                      ? 'Achievable — stay on pace.'
                      : 'Exceeds 100% — lower target or review weights.'}
                  </span>
                </>
              ) : (
                <>
                  <span className="ws-label-sm">Final Computed Grade</span>
                  <span className="ws-stat-big tabular-nums">
                    {activeSim.currentWeightedAverage !== null
                      ? `${activeSim.currentWeightedAverage.toFixed(1)}%`
                      : '—'}
                  </span>
                  <span className="ws-muted-xs">All components graded</span>
                </>
              )}
            </div>
          </div>

          {/* Weighted Grade Table */}
          <div className="ws-table-wrap">
            <table className="ws-table">
              <thead>
                <tr>
                  <th>Component</th>
                  <th style={{ width: '110px' }}>Weight (%)</th>
                  <th style={{ width: '130px' }}>Score (%)</th>
                  <th style={{ width: '110px', textAlign: 'right' }}>Earned</th>
                  <th style={{ width: '44px' }} />
                </tr>
              </thead>
              <tbody>
                {selectedCourse.components.map((comp) => {
                  const earned =
                    comp.score !== null
                      ? ((comp.score * comp.weight) / 100).toFixed(2)
                      : 'Pending';
                  return (
                    <tr key={comp.id}>
                      <td>
                        <input
                          type="text"
                          className="ws-input ws-table-input"
                          value={comp.name}
                          onChange={(e) =>
                            updateComponent(selectedCourse, comp.id, {
                              name: e.target.value,
                            })
                          }
                        />
                      </td>
                      <td>
                        <input
                          type="number"
                          min={0}
                          max={100}
                          className="ws-input ws-table-input tabular-nums"
                          value={comp.weight}
                          onChange={(e) =>
                            updateComponent(selectedCourse, comp.id, {
                              weight: Math.max(0, Number(e.target.value) || 0),
                            })
                          }
                        />
                      </td>
                      <td>
                        <input
                          type="number"
                          min={0}
                          max={100}
                          placeholder="Pending"
                          className="ws-input ws-table-input tabular-nums"
                          value={comp.score === null ? '' : comp.score}
                          onChange={(e) =>
                            updateComponent(selectedCourse, comp.id, {
                              score:
                                e.target.value === ''
                                  ? null
                                  : Math.max(0, Math.min(100, Number(e.target.value))),
                            })
                          }
                        />
                      </td>
                      <td className="tabular-nums" style={{ textAlign: 'right' }}>
                        {earned}
                      </td>
                      <td>
                        <button
                          type="button"
                          className="ws-icon-btn-sm"
                          aria-label={`Delete ${comp.name}`}
                          onClick={() => removeComponentRow(selectedCourse, comp.id)}
                        >
                          <Trash2 size={14} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="ws-card-header">
            <button
              type="button"
              className="ws-btn ws-btn-ghost ws-btn-sm"
              onClick={() => addComponentRow(selectedCourse)}
            >
              <Plus size={14} />
              <span>Add Grade Row</span>
            </button>
            <span className="ws-muted-xs tabular-nums">
              Total Weight: <strong>{activeSim.totalWeight}%</strong> · Completed:{' '}
              <strong>{activeSim.completedWeight}%</strong>
            </span>
          </div>
        </section>
      )}

      {/* SUB-TAB 3: ONE-CLICK CITATION GENERATOR */}
      {subTab === 'citations' && (
        <div className="ws-stack">
          <section className="ws-card ws-stack-sm">
            <div className="ws-card-header">
              <div className="ws-card-title-row">
                <Quote size={16} />
                <h2 className="ws-card-title">One-Click Citation Generator</h2>
              </div>
              <span className="ws-muted-xs">APA 7th · MLA 9th · IEEE</span>
            </div>

            <form className="ws-inline-form" onSubmit={handleGenerateCitation}>
              <div className="ws-inline-form-row">
                <WorkstationSelect
                  className="ws-input-sm"
                  value={sourceType}
                  ariaLabel="Citation source type"
                  onChange={(val) =>
                    setSourceType(val as 'url' | 'book' | 'article')
                  }
                  options={[
                    { value: 'article', label: 'Journal Article' },
                    { value: 'book', label: 'Book' },
                    { value: 'url', label: 'Website / URL' },
                  ]}
                />
                <input
                  type="text"
                  className="ws-input"
                  placeholder="Paste URL, book title & author, DOI, or article details..."
                  value={sourceInput}
                  onChange={(e) => setSourceInput(e.target.value)}
                  required
                />
                <button
                  type="submit"
                  className="ws-btn ws-btn-primary ws-btn-sm"
                  disabled={citeLoading || !sourceInput.trim()}
                >
                  <Sparkles size={14} />
                  <span>{citeLoading ? 'Formatting...' : 'Cite'}</span>
                </button>
              </div>
            </form>

            {citeError && (
              <div className="ws-alert-error" role="alert">
                <AlertCircle size={15} />
                <span>{citeError}</span>
              </div>
            )}

            {citeLoading && (
              <div className="ws-skeleton-stack" aria-busy="true">
                <div className="ws-skeleton-line" style={{ width: '90%' }} />
                <div className="ws-skeleton-line" style={{ width: '78%' }} />
              </div>
            )}
          </section>

          {citations.length === 0 ? (
            <div className="ws-card ws-empty-box">
              <Quote size={26} />
              <h3>No Saved Citations Yet</h3>
              <p className="ws-muted-xs">
                Paste any article title, book, or URL above to generate APA 7th, MLA 9th, and IEEE references with one-click copy.
              </p>
            </div>
          ) : (
            citations.map((item) => (
              <article key={item.id} className="ws-card ws-stack-sm">
                <div className="ws-card-header">
                  <span className="ws-label-sm">{item.sourceInput}</span>
                  <button
                    type="button"
                    className="ws-icon-btn-sm"
                    aria-label="Delete citation"
                    onClick={() => onDeleteCitation(item.id)}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>

                {(
                  [
                    ['APA 7th', item.apa, `${item.id}-apa`],
                    ['MLA 9th', item.mla, `${item.id}-mla`],
                    ['IEEE', item.ieee, `${item.id}-ieee`],
                  ] as const
                ).map(([label, text, key]) => (
                  <div key={key} className="ws-citation-row">
                    <div>
                      <span className="ws-code-badge">{label}</span>
                      <p className="ws-citation-text">{text}</p>
                    </div>
                    <button
                      type="button"
                      className="ws-btn ws-btn-ghost ws-btn-sm"
                      onClick={() => copyCitation(key, text)}
                    >
                      {copiedKey === key ? <Check size={14} /> : <Copy size={14} />}
                      <span>{copiedKey === key ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>
                ))}
              </article>
            ))
          )}
        </div>
      )}
    </div>
  );
};
