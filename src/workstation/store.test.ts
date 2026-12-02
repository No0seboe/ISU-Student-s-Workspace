import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateCourseSimulation,
  detectDeadlineCluster,
  parseWikiLinks,
  sanitizeExternalUrl,
} from './store.ts';

test('parseWikiLinks extracts unique linked note titles', () => {
  const links = parseWikiLinks(
    'See [[Discrete Graph Proofs]] and [[Memory & Spaced Repetition]] plus [[Discrete Graph Proofs]].'
  );
  assert.deepEqual(links, [
    'Discrete Graph Proofs',
    'Memory & Spaced Repetition',
  ]);
});

test('detectDeadlineCluster flags 3 or more deadlines within 48 hours', () => {
  const clustered = detectDeadlineCluster([
    { id: '1', title: 'A', courseCode: 'IT 204', dueDate: '2026-12-05', type: 'Exam', completed: false },
    { id: '2', title: 'B', courseCode: 'GE 1064', dueDate: '2026-12-06', type: 'Quiz', completed: false },
    { id: '3', title: 'C', courseCode: 'MATH 112', dueDate: '2026-12-07', type: 'Lab', completed: false },
  ]);
  assert.equal(clustered.hasCluster, true);
  assert.equal(clustered.count, 3);

  const spread = detectDeadlineCluster([
    { id: '1', title: 'A', courseCode: 'IT 204', dueDate: '2026-12-01', type: 'Exam', completed: false },
    { id: '2', title: 'B', courseCode: 'GE 1064', dueDate: '2026-12-05', type: 'Quiz', completed: false },
    { id: '3', title: 'C', courseCode: 'MATH 112', dueDate: '2026-12-10', type: 'Lab', completed: false },
  ]);
  assert.equal(spread.hasCluster, false);
});

test('calculateCourseSimulation computes exact score needed on remaining weight', () => {
  const sim = calculateCourseSimulation(
    [
      { id: '1', name: 'Midterm', weight: 50, score: 86 },
      { id: '2', name: 'Final', weight: 50, score: null },
    ],
    90
  );
  assert.equal(sim.remainingWeight, 50);
  assert.equal(sim.neededOnRemaining, 94);
  assert.equal(sim.isTargetAchievable, true);
});

test('sanitizeExternalUrl allows http/https and blocks javascript/data schemes', () => {
  assert.equal(sanitizeExternalUrl('https://isu.edu.ph'), 'https://isu.edu.ph/');
  assert.equal(sanitizeExternalUrl('javascript:alert(1)'), null);
  assert.equal(sanitizeExternalUrl('data:text/html,<script>alert(1)</script>'), null);
});
