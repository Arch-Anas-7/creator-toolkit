'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const { buildShotBrief, reviewCaptions } = require('./core.js');

const brief = { title: 'Coffee', audience: 'Beginners', format: '9:16', style: 'Warm', seconds: 9, scenes: 'Pour\nCut\nServe\nEnd' };

test('allocates the full duration in whole seconds and keeps the shot order', () => {
  const result = buildShotBrief(brief);
  assert.deepEqual(result.timeline.map((shot) => shot.seconds), [3, 2, 2, 2]);
  assert.match(result.markdown, /4\. \(2s\) End/);
});

test('requires enough whole seconds for each shot', () => {
  assert.throws(() => buildShotBrief({ ...brief, seconds: 3 }), /4 to 600/);
  assert.throws(() => buildShotBrief({ ...brief, seconds: 9.5 }), /whole duration/);
});

test('reads BOM and CRLF and counts visible caption text', () => {
  const report = reviewCaptions('\uFEFF1\r\n00:00:00,000 --> 00:00:01,000\r\n<i>Hello</i>');
  assert.deepEqual(report, { total: 1, valid: 1, findings: [] });
});

test('flags overlaps across nested cues and fast reading', () => {
  const report = reviewCaptions('1\n00:00:00,000 --> 00:00:10,000\nLong\n\n2\n00:00:01,000 --> 00:00:02,000\nShort\n\n3\n00:00:03,000 --> 00:00:03,200\nSix characters or more');
  assert.deepEqual(report.findings.filter((item) => item.message.includes('overlap')).map((item) => item.cue), [2, 3]);
  assert.ok(report.findings.some((item) => item.message.includes('Reading speed')));
});

test('flags invalid timestamps while retaining later cues', () => {
  const report = reviewCaptions('1\n00:99:00,000 --> 00:99:01,000\nBad\n\n2\n00:01:01,000 --> 00:01:03,000\nGood');
  assert.equal(report.valid, 1);
  assert.match(report.findings[0].message, /valid start time/);
});
