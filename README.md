# Creator Toolkit

Two browser tools for planning and editing videos. Download or clone this repository, then open `index.html` in a modern browser. Both tools include samples and run offline without dependencies.

## AI Shot Brief

Enter a title, audience, aspect ratio, visual direction, duration, and a shot list. The tool allocates the total duration across your shots and formats a production brief. Download it as Markdown to share or paste into an AI video tool. Prompt assembly uses local templates. Any video generation happens in the AI tool you choose.

## Caption Check

Open a SubRip (`.srt`) file or paste caption text to review cue numbering, timestamp structure, chronological order, overlaps, line length, and reading speed. The default review targets are two lines per cue, 42 characters per line, and 20 characters per second. Use the results as an editing checklist for your project. Your input stays in the browser.

## Tests

```sh
node --test core.test.js
```
