import { test } from 'node:test';
import assert from 'node:assert/strict';
import { compareVersions, isComparable, isPlainVersion, lessThanOrEqualWildcard, branchOf } from '../src/engine/version.js';

test('numeric versions compare numerically, not as strings', () => {
  assert.equal(compareVersions('5.15.189', '5.15.210'), -1);
  assert.equal(compareVersions('6.6.144', '6.6.143'), 1);
  assert.equal(compareVersions('6.12.71', '6.12.71'), 0);
  assert.equal(compareVersions('6.10', '6.9'), 1);
  assert.equal(compareVersions('5.15', '5.15.0'), -1);
});

test('pre-releases sort before the release, letter suffixes after', () => {
  assert.equal(compareVersions('7.1-rc1', '7.1'), -1);
  assert.equal(compareVersions('7.1-rc2', '7.1-rc1'), 1);
  assert.equal(compareVersions('7.1', '7.1.1'), -1);
  assert.equal(compareVersions('10.6p1', '10.6p2'), -1);
  assert.equal(compareVersions('10.6', '10.6p1'), -1);
  assert.equal(compareVersions('9.9p1', '10.0'), -1);
});

test('snapshot and hash versions are not comparable', () => {
  assert.equal(isPlainVersion('2023-09-08-e5ccbfc6'), false);
  assert.equal(isPlainVersion('git-24.067.01746-69867db'), false);
  assert.equal(isPlainVersion('2.4.9.git-2021-01-04'), true);
  assert.equal(isPlainVersion('2022.82'), true);
  assert.equal(isComparable('5.15.189', '2023-09-08-e5ccbfc6'), false);
});

test('wildcard upper bounds used by CVE JSON 5 records', () => {
  assert.equal(lessThanOrEqualWildcard('6.6.144', '6.6.*'), true);
  assert.equal(lessThanOrEqualWildcard('6.12.71', '6.6.*'), false);
  assert.equal(lessThanOrEqualWildcard('5.15.189', '6.6.*'), true);
  assert.equal(lessThanOrEqualWildcard('99.0', '*'), true);
});

test('branch of a version', () => {
  assert.equal(branchOf('5.15.189'), '5.15');
  assert.equal(branchOf('6.12.122'), '6.12');
});
