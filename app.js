'use strict';

const shotForm = document.querySelector('#shot-form');
const shotStatus = document.querySelector('#shot-status');
const briefResult = document.querySelector('#brief-result');
const download = document.querySelector('#save-brief');
const captionForm = document.querySelector('#caption-form');
const captionSource = document.querySelector('#caption-source');
const captionStatus = document.querySelector('#caption-status');
const captionResults = document.querySelector('#caption-results');
const captionFile = document.querySelector('#caption-file');
const maxCaptionSize = 500000;
let lastBrief = '';
let captionVersion = 0;

function setStatus(target, text, error = false) {
  target.textContent = text;
  target.classList.toggle('error', error);
}

function renderBrief() {
  const values = Object.fromEntries(new FormData(shotForm));
  try {
    const brief = buildShotBrief({ ...values, seconds: Number(values.seconds) });
    lastBrief = brief.markdown;
    briefResult.textContent = lastBrief;
    download.disabled = false;
    setStatus(shotStatus, `${brief.timeline.length} shots · ${values.seconds} seconds`);
  } catch (error) {
    lastBrief = '';
    briefResult.textContent = 'Build a brief to see the prompt here.';
    download.disabled = true;
    setStatus(shotStatus, error.message, true);
  }
}

shotForm.addEventListener('submit', (event) => {
  event.preventDefault();
  renderBrief();
});

document.querySelector('#shot-sample').addEventListener('click', () => {
  const sample = {
    title: 'Iced coffee in 30 seconds',
    audience: 'Beginner home baristas watching a short video',
    format: '9:16 vertical',
    seconds: '30',
    style: 'Warm morning light, close-up textures, steady camera moves',
    scenes: 'Open on ice tumbling into a glass.\nPour the coffee from a low side angle.\nCut overhead as milk swirls through the coffee.\nEnd with a slow push toward the finished glass.',
  };
  for (const [name, value] of Object.entries(sample)) shotForm.elements.namedItem(name).value = value;
  renderBrief();
});

download.addEventListener('click', () => {
  const url = URL.createObjectURL(new Blob([lastBrief], { type: 'text/markdown;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'shot-brief.md';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});

function renderCaptions() {
  captionResults.replaceChildren();
  try {
    const report = reviewCaptions(captionSource.value);
    const notes = report.findings.map(({ cue, message }) => `Cue ${cue} · ${message}`);
    if (!notes.length) notes.push('No flags for the checks shown here.');
    for (const note of notes) {
      const item = document.createElement('li');
      item.textContent = note;
      captionResults.append(item);
    }
    setStatus(captionStatus, `${report.valid} of ${report.total} cues have readable timing and text · ${report.findings.length} flags`);
  } catch (error) {
    setStatus(captionStatus, error.message, true);
  }
}

captionForm.addEventListener('submit', (event) => {
  event.preventDefault();
  renderCaptions();
});

captionSource.addEventListener('input', () => { captionVersion += 1; });
captionFile.addEventListener('change', async () => {
  const file = captionFile.files[0];
  if (!file) return;
  const version = ++captionVersion;
  try {
    if (file.size > maxCaptionSize) throw new Error('Choose an SRT file under 500 KB.');
    const text = await file.text();
    if (version !== captionVersion) return;
    captionSource.value = text;
    renderCaptions();
  } catch (error) {
    if (version === captionVersion) setStatus(captionStatus, error.message, true);
  } finally {
    if (version === captionVersion) captionFile.value = '';
  }
});

document.querySelector('#caption-sample').addEventListener('click', () => {
  captionVersion += 1;
  captionFile.value = '';
  captionSource.value = '1\n00:00:00,000 --> 00:00:02,200\nStart with a glass full of ice.\n\n2\n00:00:01,900 --> 00:00:02,700\nPour the cold coffee slowly over the ice before adding milk.\n\n3\n00:00:03,100 --> 00:00:05,500\nWatch the milk swirl.\n';
  renderCaptions();
});
