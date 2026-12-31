# Wiring Trainer

A static web app for learning electrical wiring: lessons, a drag-to-wire practice board,
and quizzes. Plain HTML/CSS/JS, so no build step. Progress is saved in the browser (localStorage).

## Run locally

Serve the folder (offline mode only works on https or localhost):

```
python -m http.server 8000
```

Then visit http://localhost:8000. Run the logic tests with `node tests/evaluators.test.js`.

## Publish on GitHub Pages (free, no server)

```powershell
git init
git add .
git commit -m "Wiring Trainer"
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/wiring-trainer.git
git push -u origin main
```

Then on GitHub: **Settings → Pages → Build and deployment → Deploy from a branch → `main` / `(root)` → Save.**
After a minute or two the app is live at `https://YOUR-USERNAME.github.io/wiring-trainer/`.
GitHub hosts it, so it works on your phone even when your laptop is off or closed. The laptop is only needed to edit and push.

## Install it (PWA)

Open the live link once while online, then:

- **Android (Chrome):** menu ⋮ → *Install app* (or *Add to Home screen*).
- **iPhone (Safari):** Share → *Add to Home Screen*.
- **Laptop (Chrome/Edge):** click the install icon in the address bar.

After the first visit it works offline. Updates: push to GitHub, wait a minute or two, then open the app
(it refreshes itself in the background; fully close and reopen it to see the new version).

## Progress between devices

Progress is saved on each device separately. Use **Export progress** on one device and **Import progress**
on the other. Clearing browser data erases it, so export now and then as a backup.

## Project layout

| File | Purpose |
|---|---|
| `js/lessons.js` | All lesson content, circuit configs, feedback text and quizzes |
| `js/circuit-board.js` | Circuit logic (`analyse`) plus the drag-to-wire board |
| `js/app.js` | Router, lesson pages, quiz, Ohm calculator, progress |
| `css/style.css` | Styling (light and dark mode) |
| `sw.js` | Service worker: offline caching. Bump `VERSION` when you add or remove files |
| `manifest.json`, `icons/` | Install metadata and icons |
| `tests/evaluators.test.js` | Checks the wiring logic for every lesson |

## Add a lesson

1. Add an object to `LESSONS` in `js/lessons.js` (body, board config, quiz).
2. If it needs new wiring rules, add an evaluator in `js/circuit-board.js` under `Evaluators`
   and a test in `tests/evaluators.test.js`.
3. Convention: supply terminals are `L` and `N`; lamp terminals are `A` and `B`.

## Later: the AI tutor

Never put an API key in this static site; anyone could read it. When you add tutoring, create a
small separate backend (for example a Render web service) that holds the keys and exposes
`POST /tutor`, with a provider interface (Gemini first, others later) and a fallback to the fixed lessons.
The lessons here keep working even if the tutor is down.

## Roadmap

- Lesson 4: sockets (ring and radial) with MCB and earth
- Intermediate (3-place) switching
- Fault-finding boards (pre-wired circuits with a hidden fault)
- Accounts and cloud progress (needs a backend)
- AI tutor backend
