'use strict';

function buildShotBrief({ title, audience, format, style, seconds, scenes }) {
  const shots = scenes.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  if (!title.trim() || !audience.trim() || !style.trim() || shots.length < 2 || shots.length > 12) {
    throw new Error('Add a title, audience, visual style, and 2–12 shots.');
  }
  if (!Number.isInteger(seconds) || seconds < shots.length || seconds > 600) {
    throw new Error(`Choose a whole duration from ${shots.length} to 600 seconds.`);
  }

  const baseSeconds = Math.floor(seconds / shots.length);
  const extraSeconds = seconds % shots.length;
  const timeline = shots.map((description, index) => ({
    description,
    seconds: baseSeconds + Number(index < extraSeconds),
  }));

  const lines = [
    `# ${title.trim()}`, '',
    `Audience: ${audience.trim()}`,
    `Format: ${format}`,
    `Duration: ${seconds} seconds`,
    `Visual direction: ${style.trim()}`, '',
    '## Direction for an AI video tool', '',
    'Use the shot list below as a sequence. Keep subjects, setting, visual tone and lighting consistent across cuts. For each shot, return a compact generation prompt with a subject, framing and camera movement. Put any suggested voiceover in a separate field. Mark details that still need clarification.', '',
    '## Shot list', '',
    ...timeline.map((shot, index) => `${index + 1}. (${shot.seconds}s) ${shot.description}`),
  ];
  return { timeline, markdown: `${lines.join('\n')}\n` };
}

const captionTiming = /^(\d{2,}:\d{2}:\d{2},\d{3})\s+-->\s+(\d{2,}:\d{2}:\d{2},\d{3})$/;

function captionMillis(stamp) {
  const [hours, minutes, seconds, millis] = stamp.split(/[:,]/).map(Number);
  return minutes < 60 && seconds < 60 ? ((hours * 60 + minutes) * 60 + seconds) * 1000 + millis : NaN;
}

function reviewCaptions(source) {
  const text = source.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').trim();
  if (!text) throw new Error('Paste SubRip (.srt) captions or open a file first.');
  const blocks = text.split(/\n[^\S\n]*\n(?:[^\S\n]*\n)*/);
  const findings = [];
  let priorStart = -1;
  let latestEnd = -1;
  let valid = 0;

  for (const [index, block] of blocks.entries()) {
    const [cueNumber, times, ...captionLines] = block.split('\n');
    const cue = index + 1;
    const add = (message) => findings.push({ cue, message });
    if (!/^\d+$/.test(cueNumber.trim()) || Number(cueNumber) !== cue) add('Cue number is missing or out of sequence.');
    const match = captionTiming.exec(times?.trim() ?? '');
    if (!match) {
      add('Invalid timing line. Use HH:MM:SS,mmm --> HH:MM:SS,mmm.');
      continue;
    }
    const start = captionMillis(match[1]);
    const end = captionMillis(match[2]);
    if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || end <= start) {
      add('End time must be later than a valid start time.');
      continue;
    }
    if (start < priorStart) add('Cue is out of chronological order.');
    if (start >= priorStart && start < latestEnd) add('Cue overlaps an earlier cue.');
    priorStart = Math.max(priorStart, start);
    latestEnd = Math.max(latestEnd, end);

    const lines = captionLines.map((line) => line.replace(/<\/?(?:b|i|u|font)(?:\s[^>]*)?>/gi, '').trim()).filter(Boolean);
    if (!lines.length) {
      add('Cue has no visible text.');
      continue;
    }
    valid += 1;
    const lengths = lines.map((line) => Array.from(line).length);
    if (lines.length > 2) add('Cue uses more than 2 lines.');
    if (lengths.some((length) => length > 42)) add('At least one line exceeds 42 characters.');
    const speed = Array.from(lines.join(' ')).length / ((end - start) / 1000);
    if (speed > 20) add(`Reading speed is ${speed.toFixed(1)} characters per second (target 20 or lower).`);
  }

  return { total: blocks.length, valid, findings };
}

if (typeof module !== 'undefined') module.exports = { buildShotBrief, reviewCaptions };
