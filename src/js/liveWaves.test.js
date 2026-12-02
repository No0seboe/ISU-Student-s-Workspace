import test from 'node:test';
import assert from 'node:assert/strict';
import { createWaveConfigs, sampleWaveY } from './liveWaves.js';

test('createWaveConfigs distributes abstract wave layers across the viewport height', () => {
  const waves = createWaveConfigs(900);
  assert.equal(waves.length, 3);
  for (let i = 0; i < waves.length; i += 1) {
    assert.ok(waves[i].baseY > 0 && waves[i].baseY < 900);
    assert.ok(waves[i].thickness > 0);
    if (i > 0) {
      assert.ok(waves[i].baseY > waves[i - 1].baseY);
    }
  }
});

test('sampleWaveY produces continuous floating oscillation over time and x-coordinate', () => {
  const [wave] = createWaveConfigs(900);
  const y0 = sampleWaveY(wave, 200, 0);
  const y1 = sampleWaveY(wave, 200, 1.5);
  const y2 = sampleWaveY(wave, 600, 1.5);

  assert.equal(typeof y0, 'number');
  assert.notEqual(y0, y1);
  assert.notEqual(y1, y2);
});
