<div align="center">

<img src="src/assets/logo.png" alt="NoteSphere logo" width="96" />

# NoteSphere

**Your ideas, beautifully organized.**

A full-stack note-taking app with Markdown, tags, starred notes, autosave and light / dark / system themes.

[**Live demo →**](https://notesphere-plum.vercel.app) &nbsp;·&nbsp; [Backend API repo](https://github.com/rehanhaider0345/notesphere-api)

![React](https://img.shields.io/badge/React_19-20232A?logo=react&logoColor=61DAFB)
![Framer Motion](https://img.shields.io/badge/Framer_Motion-0055FF?logo=framer&logoColor=white)
![PHP](https://img.shields.io/badge/PHP_8.1-777BB4?logo=php&logoColor=white)
![MySQL](https://img.shields.io/badge/MySQL_(TiDB_Cloud)-4479A1?logo=mysql&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-2496ED?logo=docker&logoColor=white)
![Vercel](https://img.shields.io/badge/Vercel-000000?logo=vercel&logoColor=white)
![Render](https://img.shields.io/badge/Render-46E3B7?logo=render&logoColor=black)

<img src="docs/tour.gif" alt="Tour of NoteSphere: dashboard, editor, Markdown preview, dark mode, card menu and list view" width="100%" />

<sub>Dashboard → editor → Markdown preview → dark mode → card actions → list view</sub>

</div>

---

## Screenshots

| Light mode | Dark mode |
|---|---|
| <img src="docs/screenshots/dashboard-light.png" alt="Dashboard in light mode" /> | <img src="docs/screenshots/dashboard-dark.png" alt="Dashboard in dark mode" /> |

| Editor: write | Editor: preview |
|---|---|
| <img src="docs/screenshots/editor-write.png" alt="Editor in write mode" /> | <img src="docs/screenshots/editor-preview-dark.png" alt="Editor preview rendering a Markdown table" /> |

| Card actions | List view |
|---|---|
| <img src="docs/screenshots/card-menu.png" alt="Note card action menu with color picker" /> | <img src="docs/screenshots/list-view.png" alt="Notes in list view" /> |

| Sign in |
|:---:|
| <img src="docs/screenshots/login.png" alt="Login screen" width="70%" /> |

| Mobile | Mobile menu |
|---|---|
| <img src="docs/screenshots/mobile-light.png" alt="Mobile layout" width="320" /> | <img src="docs/screenshots/mobile-drawer-dark.png" alt="Mobile navigation drawer in dark mode" width="320" /> |

## Features

**Writing**
- Markdown notes with GitHub-flavored extras: task lists, tables, code blocks with syntax highlighting
- Write / Preview tabs in a focused editor, with word count and "Markdown supported" hints
- **Autosave** with a live status indicator (Unsaved, Saving, Saved). A new note is created on its first save
- Six note colors that tint the card and the editor

**Organizing**
- **Important notes**: star any note to pin it to the top and to its own view
- **Tags** with autocomplete from existing tags; filter by one or more tags from the sidebar
- Instant search across titles, content and tags
- Sort by last edited, date created, title or color. Switch between grid and list layouts
- **Recycle bin**: deleted notes can be restored or removed for good. Moving to the bin shows an **Undo** toast
- Drag a card onto the drop zone to bin it, or use the card's action menu (works on touch screens)

**Experience**
- Light, dark and **system** themes, each designed separately (not just inverted) and synced to your account
- Smooth Framer Motion animations: staggered cards, animated navigation, modals, menus and toasts
- Loading skeletons and illustrated empty states
- Fully responsive: collapsible sidebar on tablets, slide-in drawer and floating "+" button on phones
- Keyboard shortcuts (see below) and visible focus states

**Accounts**
- Sign up / sign in. By default the login ends when the tab closes; **Remember me** keeps it for 7 days
- Logging out in one tab signs out the others
- Session history shows each sign-in with device, browser and time

## Keyboard shortcuts

| Keys | Action |
|---|---|
| `N` | New note |
| `⌘ K` / `Ctrl K` or `/` | Search |
| `⌘ S` / `Ctrl S` | Save now (in the editor) |
| `⌘ E` / `Ctrl E` | Toggle Write / Preview |
| `Enter` in the title | Jump to the note body |
| `Esc` | Close the editor, menu or dialog |

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | React 19 (Create React App), Framer Motion, Lucide icons, react-markdown + remark-gfm + rehype-highlight, date-fns |
| Styling | Hand-built design system with CSS custom properties (tokens for 3 themes), no UI framework |
| Backend | PHP 8.1 REST API on Apache, in Docker ([notesphere-api](https://github.com/rehanhaider0345/notesphere-api)) |
| Database | MySQL-compatible TiDB Cloud (serverless, TLS) |
| Hosting | Vercel (frontend), Render (API) |

## Architecture

```
Browser (React SPA on Vercel)
        │  JSON over HTTPS (fetch)
        ▼
PHP REST API (Docker on Render)
        │  mysqli over TLS
        ▼
TiDB Cloud (MySQL-compatible)
```

## Project structure

```
src/
├── App.js                  # Dashboard: views, filters, sorting, shortcuts
├── Auth.jsx                # Sign in / sign up
├── Root.jsx                # Chooses Auth or App, keeps login state
├── components/
│   ├── Sidebar.jsx         # Navigation, tag filters, profile
│   ├── Topbar.jsx          # Search, theme toggle, sort + layout controls
│   ├── NoteCard.jsx        # Card with Markdown preview and action menu
│   ├── NoteEditor.jsx      # Editor with autosave, tags, colors, preview
│   ├── BinView.jsx         # Recycle bin
│   ├── SessionsModal.jsx   # Sign-in history
│   ├── DropZone.jsx        # Drag-to-bin target
│   ├── States.jsx          # Skeletons and empty states
│   └── ui/                 # Modal, Menu, ConfirmDialog
├── context/                # Notes, Theme and Toast providers
├── styles/                 # Design tokens and component styles
└── utils/                  # Date formatting, colors, login storage
```

## Running locally

Requirements: Node.js 18 or newer.

```bash
git clone https://github.com/rehanhaider0345/notesphere-frontend.git
cd notesphere-frontend
npm install
npm start          # http://localhost:3000
```

By default the app talks to the live API. To use your own backend, change the URL in [`src/config/api.js`](src/config/api.js) and follow the setup in the [API repo](https://github.com/rehanhaider0345/notesphere-api).

```bash
npm run build      # production build in build/
```

## Deployment

Pushing to `main` deploys to Vercel automatically. Other branches get their own preview URL.

> The API runs on Render's free plan, which sleeps when idle, so the first request after a break can take up to a minute.

## Roadmap

- [ ] Hash passwords and move every query to prepared statements
- [ ] Token-based auth so the API only serves the signed-in user's notes
- [ ] Note sharing and collaboration

## Author

**Syed Muhammad Rehan Haider**: [GitHub](https://github.com/rehanhaider0345) · [LinkedIn](https://linkedin.com/in/syedrehanhaider0345)
