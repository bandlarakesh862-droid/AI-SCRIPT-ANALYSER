import assert from 'node:assert/strict';
import test from 'node:test';
import {
  DEFAULT_ANIMATION_STYLE,
  PROJECT_ANIMATION_STYLES,
  formatSlateCode,
  getAnimationMeta,
  isValidAnimationStyle,
} from './projectAnimations';

test('formatSlateCode builds uppercase initials with zero-padded season', () => {
  assert.equal(formatSlateCode('The Last Signal', 1), 'TLS-S01');
  assert.equal(formatSlateCode('harborline noir mystery chronicles', 12), 'HNM-S12');
  assert.equal(formatSlateCode('   ', 3), 'SG-S03');
  assert.equal(formatSlateCode('Echo', 0), 'E-S01');
});

test('getAnimationMeta returns requested style or safe default', () => {
  assert.equal(PROJECT_ANIMATION_STYLES.length, 5);
  assert.equal(getAnimationMeta('iris').id, 'iris');
  assert.equal(getAnimationMeta('curtain').id, 'curtain');
  assert.equal(getAnimationMeta(undefined).id, DEFAULT_ANIMATION_STYLE);
});

test('isValidAnimationStyle validates allowed animation keys', () => {
  assert.equal(isValidAnimationStyle('warp'), true);
  assert.equal(isValidAnimationStyle('typewriter'), true);
  assert.equal(isValidAnimationStyle('unknown-style'), false);
});
