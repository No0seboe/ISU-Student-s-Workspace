import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createLoginParticles,
  resolveLoginThemePalette,
} from './loginLiveBg.js';

test('resolveLoginThemePalette returns matching palettes for all 3 workstation themes and falls back safely', () => {
  const midnight = resolveLoginThemePalette('midnight-glass');
  const mono = resolveLoginThemePalette('retro-monochrome');
  const paper = resolveLoginThemePalette('minimalist-paper');
  const fallback = resolveLoginThemePalette('unknown-theme');

  assert.equal(midnight.orbs.length, 3);
  assert.equal(mono.ribbons.length, 2);
  assert.equal(paper.backdropTop, '#f5f2eb');
  assert.deepEqual(fallback, midnight);
});

test('createLoginParticles generates bounded normalized particle configs', () => {
  const particles = createLoginParticles(16);
  assert.equal(particles.length, 16);
  for (const p of particles) {
    assert.ok(p.xNorm >= 0 && p.xNorm <= 1);
    assert.ok(p.yNorm >= 0 && p.yNorm <= 1);
    assert.ok(p.radius > 0);
    assert.ok(p.alpha > 0 && p.alpha <= 1);
  }
});
