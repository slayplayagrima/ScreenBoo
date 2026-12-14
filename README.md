# ScreenBoo

A browser extension that keeps ChatGPT, Claude and Gemini in a sidebar next to whatever page you're on.

> Status: early development. The sidebar, site tabs and keyboard shortcut work; embedding the chat sites is next.

## Features

- Side panel in Chrome (and the sidebar in Firefox)
- Tabs for ChatGPT, Claude and Gemini
- Remembers the last site you used
- `Alt+Shift+S` to open the panel
- Light and dark mode, following your system

## Tech stack

- [WXT](https://wxt.dev) for building the extension for Chrome and Firefox
- React + TypeScript
- Manifest V3 on Chrome, MV2 on Firefox

## Getting started

Requirements: Node.js 20 or later.

```bash
npm install
npm run dev            # Chrome, with hot reload
npm run dev:firefox    # Firefox
```

`npm run dev` opens a fresh browser with the extension loaded.

### Load it in your everyday Chrome

```bash
npm run build
```

1. Open `chrome://extensions`
2. Turn on **Developer mode**
3. Click **Load unpacked** and choose `.output/chrome-mv3`

## Scripts

| Script            | What it does                         |
| ----------------- | ------------------------------------ |
| `npm run dev`     | Dev build for Chrome with hot reload |
| `npm run build`   | Production build in `.output/`       |
| `npm run zip`     | Zip for the Chrome Web Store         |
| `npm run compile` | Type check                           |
| `npm run format`  | Format with Prettier                 |

## Project structure

```
entrypoints/
  background.ts      # service worker: panel behaviour, shortcuts
  sidepanel/         # the sidebar UI
components/          # React components
hooks/               # React hooks
lib/                 # sites config and storage
public/icon/         # extension icons
```

## Roadmap

- [x] Side panel, site tabs, shortcut
- [ ] Load the chat sites inside the sidebar
- [ ] Send the current page or selection to the chat
- [ ] Split view and asking several AIs at once
- [ ] Screenshot of the current tab to chat
- [ ] Bring-your-own-API-key chat mode
- [ ] Browser agent that can click and type for you
