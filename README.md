# Read Meter

A small Chrome extension (Manifest V3) that shows how long an article takes to read:

- a thin amber progress bar at the top of the page that fills as you scroll,
- the minutes left on the extension icon (the badge), for each tab,
- a popup with the word count, the total reading time and the minutes left.

It reads at 230 words per minute. Plain JavaScript, no build step, no libraries.
It sends nothing anywhere: everything happens on the page you are reading.

Built with Claude Code for the BakesCode video
"I Built a Chrome Extension With Claude Code in 3 Minutes".
The whole build, one bug fix included, took 3 minutes 7 seconds.

## Install

1. Download this repository (Code > Download ZIP) and unzip it.
2. Open `chrome://extensions` and turn on **Developer mode** (top right).
3. Click **Load unpacked** and pick the unzipped folder (the one with `manifest.json`).
4. Pin Read Meter from the puzzle-piece menu, then open or reload any article.

Pages with fewer than 200 words are skipped. Chrome does not run extensions on `chrome://` pages or the Chrome Web Store.

## Files

| File | What it does |
|------|--------------|
| `manifest.json` | Name, icons, popup, service worker and content script |
| `content.js` | Runs inside the page: finds the article, counts the words, draws the bar, sends the minutes left |
| `background.js` | Service worker: puts the minutes left on the icon badge |
| `popup.html`, `popup.css`, `popup.js` | The popup |
| `icons/` | 16, 48 and 128 px icons |
| `prompts/` | The two prompts sent to Claude Code, word for word |
| `test-pages/` | The demo article used for testing; `late.html` loads its text 2.5 s after opening |

## The bug and the fix

The first version measured the page only once, when it finished loading. On sites that show
"Loading..." first and add the article a moment later, it found no article and stopped.
The fix (prompt 2) watches the page with a `MutationObserver` for up to 30 seconds and starts
as soon as the article appears.

## Test it

Serve the test pages locally (for example `python3 -m http.server` inside `test-pages`)
and open `http://localhost:8000/article.html` and `http://localhost:8000/late.html`.
The demo article has 1,091 words, so the badge starts at 5m.
