# ScreenBoo

A browser extension that keeps ChatGPT, Claude and Gemini in a sidebar next to whatever page you're on.

> Status: early development. ChatGPT, Claude and Gemini load inside the sidebar, and you can send them the page you're on or a picture of your screen.

## Features

- Side panel in Chrome (and the sidebar in Firefox)
- ChatGPT, Claude and Gemini load right inside the sidebar, using your normal sign-ins
- Switch between them without losing your chat
- Reload and open-in-tab buttons
- **Summarize page** and **Explain selection** in one click
- Saved prompts you can edit, with `{{page}}`, `{{selection}}`, `{{title}}` and `{{url}}`
- Long pages are never cut: when a page is too long to type into the chat (over 15,000 characters), the prompt is typed and the full page is attached as a text file
- Right-click menu on any page: **ScreenBoo → your prompts**
- Choose whether messages are sent automatically or just typed in
- **Share screen**: share a screen, window or tab, with a live preview in the panel
- **📸 Visible / Add now**: put a picture of what you see in the chat box
- **📜 Full page**: scroll through the whole page and add all of it: one screen-sized image per part (up to 8), plus a `page-text.txt` file with all of the page's text
- **📄 Text only**: just the `page-text.txt` file, no screenshots: quick, light, and no scrolling
- **Split view**: ChatGPT, Claude and Gemini side by side (stacked when the panel is narrow)
- **Ask all**: one question sent to every chat in split view; prompts and quick actions go to all of them too
- **Screen-aware mode**: every message you send to ChatGPT, Claude or Gemini includes a picture of your screen at that moment, the visible part, the whole page, or only the page text
- Remembers the last site you used
- `Alt+Shift+S` to open the panel
- Light and dark mode, following your system

## How the chat sites load in the sidebar

Chat sites send headers (`X-Frame-Options` and `Content-Security-Policy: frame-ancestors`) that stop other pages from showing them in a frame. ScreenBoo uses the `declarativeNetRequest` API to remove those headers, but only for:

1. frames that the ScreenBoo panel opens, and
2. pages loaded inside those frames by the chat or sign-in sites themselves.

Claude's artifacts, ChatGPT's canvas and Gemini's canvas load from separate domains (`claudeusercontent.com`, `oaiusercontent.com`, `usercontent.goog`) that are covered by the same rules. Other websites can't use this to frame the chat sites. The rules live in `lib/frameRules.ts`.

Because the frame uses your browser's normal cookies, you stay signed in. If a site asks you to sign in or to prove you're human, do it once in a normal tab and press reload in the panel.

## How sending to the chat works

1. The panel reads the page you're on with `scripting.executeScript` (it asks for permission the first time).
2. It fills your prompt template and posts it to the chat frame with `postMessage`.
3. A content script inside the chat site (`entrypoints/chat.content.ts`) checks the message came from the ScreenBoo panel, types the text into the message box and presses send.

Each site's message box and send button are listed in `lib/sites.ts`. If a site changes its page and sending stops working, update those selectors. If ScreenBoo can't find the box, it copies the text so you can paste it.

Up to 15,000 characters of page text are typed into the message. Longer pages are attached in full as `page-text.txt` instead (`lib/promptInput.ts`); the text file holds up to 600,000 characters, about 100,000 words.

## How screen-aware mode works

ChatGPT and Claude can't watch a live video of your screen in their web chats, but they do read images. ScreenBoo gives them a fresh one whenever you send a message:

1. You share a screen with **Share screen** (or ScreenBoo uses the current tab if you don't).
2. When you press Enter or click send in the chat, the content script holds the message for a moment.
3. It asks the panel for the current frame through the extension's own messaging (the chat page itself can't make that request).
4. It pastes the image into the chat box, waits for the upload, then sends your message.

### Full-page capture

Chrome can only screenshot what's visible, so for a whole page ScreenBoo scrolls through it (`lib/fullPage.ts`). Many web apps (Google Drive, Gmail, dashboards) scroll a box inside the page rather than the page itself, so ScreenBoo picks whatever covers the most of the screen and has the most to scroll, and checks it really moves. Then it captures one screen at a time, hides small sticky bars after the first shot so they don't repeat (never anything holding the scrolling area), trims the overlap from the last shot, and scrolls back to where you were. It sends separate screen-sized images rather than one tall image, because chat sites shrink tall images until the text is unreadable. Chrome allows about two captures a second, so a long page takes a few seconds.

Screenshots miss some things: boxes that scroll on their own, embedded frames, collapsed sections, and anything past the 8th screen. So a full page also comes with a text file (`readAllText` in `lib/pageContent.ts`) holding all of the page's readable text, including those parts and the text of frames on the page. Hidden text (collapsed sections, closed tabs) is listed in its own section; code and styles are left out.

Messages sent from ScreenBoo itself (Ask all, prompts, quick actions) include the screen too: ScreenBoo takes one picture and adds it to each chat.

Each message uploads an image, which counts toward the sites' image limits. Turn the switch off when you don't need it. Sharing stops when you close the panel.

On a Mac, Chrome needs **Screen Recording** permission (System Settings → Privacy & Security) to share your whole screen or other apps.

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
- [x] Split view and asking several AIs at once
- [x] Screenshots and screen-aware mode for the chat
- [ ] Bring-your-own-API-key chat mode
- [ ] Browser agent that can click and type for you
