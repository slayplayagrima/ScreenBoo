# ScreenBoo

A browser extension that keeps ChatGPT, Claude and Gemini in a sidebar next to whatever page you're on.

> Status: early development. ChatGPT, Claude and Gemini load inside the sidebar, and you can send the page you're on to them.

## Features

- Side panel in Chrome (and the sidebar in Firefox)
- ChatGPT, Claude and Gemini load right inside the sidebar, using your normal sign-ins
- Switch between them without losing your chat
- Reload and open-in-tab buttons
- **Summarize page** and **Explain selection** in one click
- Saved prompts you can edit, with `{{page}}`, `{{selection}}`, `{{title}}` and `{{url}}`
- Right-click menu on any page: **ScreenBoo → your prompts**
- Choose whether messages are sent automatically or just typed in
- Remembers the last site you used
- `Alt+Shift+S` to open the panel
- Light and dark mode, following your system

## How the chat sites load in the sidebar

Chat sites send headers (`X-Frame-Options` and `Content-Security-Policy: frame-ancestors`) that stop other pages from showing them in a frame. ScreenBoo uses the `declarativeNetRequest` API to remove those headers, but only for:

1. frames that the ScreenBoo panel opens, and
2. pages loaded inside those frames by the chat or sign-in sites themselves.

Other websites can't use this to frame the chat sites. The rules live in `lib/frameRules.ts`.

Because the frame uses your browser's normal cookies, you stay signed in. If a site asks you to sign in or to prove you're human, do it once in a normal tab and press reload in the panel.

## How sending to the chat works

1. The panel reads the page you're on with `scripting.executeScript` (it asks for permission the first time).
2. It fills your prompt template and posts it to the chat frame with `postMessage`.
3. A content script inside the chat site (`entrypoints/chat.content.ts`) checks the message came from the ScreenBoo panel, types the text into the message box and presses send.

Each site's message box and send button are listed in `lib/sites.ts`. If a site changes its page and sending stops working, update those selectors. If ScreenBoo can't find the box, it copies the text so you can paste it.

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
  background.ts      # service worker: panel, frame rules, right-click menu
  chat.content.ts    # runs inside the chat sites, types and sends
  sidepanel/         # the sidebar UI
components/          # React components
hooks/               # React hooks
lib/                 # sites, storage, frame rules, prompts, messaging
public/icon/         # extension icons
```

## Roadmap

- [x] Side panel, site tabs, shortcut
- [x] Load the chat sites inside the sidebar
- [x] Send the current page or selection to the chat
- [ ] Split view and asking several AIs at once
- [ ] Screenshot of the current tab to chat
- [ ] Bring-your-own-API-key chat mode
- [ ] Browser agent that can click and type for you
