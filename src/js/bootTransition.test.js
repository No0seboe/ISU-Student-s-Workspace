import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BOOT_AUDIO_PREF_KEY,
  BOOT_SESSION_KEY,
  BOOT_TIMING,
  computeBootDurationMs,
  hasBootPlayedThisSession,
  isBootAudioEnabled,
  markBootPlayedThisSession,
  resetBootSessionFlag,
  setBootAudioEnabled,
  shouldTriggerBootTransition,
} from './bootTransition.js';

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem(key) {
      return map.has(key) ? map.get(key) : null;
    },
    setItem(key, value) {
      map.set(key, String(value));
    },
    removeItem(key) {
      map.delete(key);
    },
  };
}

test('boot transition runs only once per session and resets on logout', () => {
  const session = createMemoryStorage();
  assert.equal(hasBootPlayedThisSession(session), false);
  assert.equal(
    shouldTriggerBootTransition({ sessionStorageRef: session, userInitiated: true }),
    true
  );

  markBootPlayedThisSession(session);
  assert.equal(session.getItem(BOOT_SESSION_KEY), '1');
  assert.equal(hasBootPlayedThisSession(session), true);
  assert.equal(
    shouldTriggerBootTransition({ sessionStorageRef: session, userInitiated: true }),
    false
  );

  resetBootSessionFlag(session);
  assert.equal(hasBootPlayedThisSession(session), false);
  assert.equal(
    shouldTriggerBootTransition({ sessionStorageRef: session, userInitiated: true }),
    true
  );
});

test('boot audio is muted by default and toggles cleanly', () => {
  const local = createMemoryStorage();
  assert.equal(isBootAudioEnabled(local), false);

  setBootAudioEnabled(true, local);
  assert.equal(local.getItem(BOOT_AUDIO_PREF_KEY), 'true');
  assert.equal(isBootAudioEnabled(local), true);

  setBootAudioEnabled(false, local);
  assert.equal(isBootAudioEnabled(local), false);
});

test('prefers-reduced-motion shortens boot duration to 400ms', () => {
  assert.equal(computeBootDurationMs(false), BOOT_TIMING.totalDurationMs);
  assert.equal(computeBootDurationMs(true), 400);
});
