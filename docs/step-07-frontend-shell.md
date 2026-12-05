# Step 7: React frontend shell

The backend (Steps 1 to 6) now has a face. This step builds the React app's frame:

- the sign-in page,
- the forced password change,
- a layout whose menu is built from the user's permissions,
- the student list (scope in action),
- the public page the Site Supervisor opens from their email.

## 1. How to run it (two terminals)

You need the API running and the React app running at the same time.

**Terminal 1, the API:**
```bash
cd server
npm run dev            # http://localhost:5000  (MongoDB must be running; seed once with: npm run seed)
```

**Terminal 2, the React app:**
```bash
cd client
npm install            # first time only
npm run dev            # http://localhost:5173
```

### Demo accounts for every role

`npm run seed` creates only the Internship Incharge. To try the other roles, run this once (after `npm run seed`):

```bash
cd server
npm run seed:demo
```

It prints the logins. The password for all of them is `Demo@12345` (or `DEMO_PASSWORD` from `.env`), and none of them has to change it:

| Role | Email |
| --- | --- |
| Internship Committee | ayesha.khan@comsats.edu.pk |
| Program Incharge (BSCS) | imran.ali@comsats.edu.pk |
| HOD (CS) | sana.malik@comsats.edu.pk |
| Faculty Supervisor 1 (supervises FA24-BCS-001 and 002) | usman.tariq@comsats.edu.pk |
| Faculty Supervisor 2 (no students yet) | hira.shah@comsats.edu.pk |
| Students | fa24-bcs-001@, fa24-bcs-002@, fa24-bcs-003@, fa24-bse-001@isbstudent.comsats.edu.pk |

Student emails follow `STUDENT_EMAIL_DOMAINS` and staff emails follow `STAFF_EMAIL_DOMAIN` in `.env`. Never run `seed:demo` on a real database.

Open http://localhost:5173 and sign in with the bootstrap Incharge from `server/.env` (`BOOTSTRAP_INCHARGE_EMAIL` / `BOOTSTRAP_INCHARGE_PASSWORD`). You will be asked to choose a new password first.

On Windows use the same commands in two Command Prompt or PowerShell windows, starting from `C:\Users\mark 1\InternBridge`.

### Why no CORS errors?

`client/vite.config.js` has a **proxy**. The browser calls `http://localhost:5173/api/...`, and Vite forwards it to `http://localhost:5000/api/...`. The browser sees one address, so CORS never comes up during development.

## 2. What was built

| File | What it does |
| --- | --- |
| `client/vite.config.js` | Vite with React, Tailwind CSS 4, the `/api` proxy and the Vitest setup |
| `client/src/index.css` | Tailwind plus the design tokens (brand colours, font) |
| `client/src/api/client.js` | axios with the token header, auto-logout on 401, and `errorMessage()` |
| `client/src/auth/AuthContext.jsx` | Who is logged in: `login`, `logout`, `changePassword`, `can(...)` |
| `client/src/auth/ProtectedRoute.jsx` | Login check, the temporary-password check, the permission check |
| `client/src/config/navigation.js` | **One list** that builds both the menu and the routes |
| `client/src/layouts/AppShell.jsx` | Sidebar, mobile drawer, top bar with user and logout |
| `client/src/pages/LoginPage.jsx` | Split-screen sign in |
| `client/src/pages/ChangePasswordPage.jsx` | Live password-rule checklist (the same rule as the server) |
| `client/src/pages/DashboardPage.jsx` | Role badge, live counts, deadlines for students, shortcuts |
| `client/src/pages/StudentsPage.jsx` | Search and paginated list, filtered by the server's scope |
| `client/src/pages/site/SiteEvaluationPage.jsx` | Public `/evaluate/:token` page: draft, confirm, submit, thank-you |
| `client/src/pages/ComingSoonPage.jsx` | Shown for menu items whose screens arrive in Steps 8 and 9 |
| `client/src/components/ui/*` | Button, Input, Card, Alert, Badge, Spinner |
| `client/src/test/*` | Vitest and Testing Library tests |

## 3. Key ideas

### The frontend hides, the backend protects

The menu only shows what your permissions allow (`can('users:manage')`). That is **convenience, not security**. If someone types `/users` in the address bar, the route shows "No access". Even if they skip the React app entirely, the API still answers 403. The real protection is the server, built in Steps 1 and 2.

### One list for menu and routes

`navigation.js` lists every page with the permissions it needs. `AppShell` filters it for the menu, and `App.jsx` turns the same list into routes, each wrapped in `<ProtectedRoute permissions={...}>`. A page can't be in the menu but unprotected, or the other way round.

### Where the token lives

After login, the JWT is kept in `localStorage`, and axios adds it to every request. If the server ever answers 401 (expired, signed out elsewhere, password changed), the app clears it and goes back to the sign-in page. `GET /me` gives the role, the permissions and whether the password must change. The app asks for it on every page load, so a role change applies straight away.

### Temporary passwords

If `/me` says `mustChangePassword: true`, every page sends you to `/change-password`, the same rule the server enforces. After the change, the server returns a fresh token and the app saves it.

### The Site Supervisor page

`/evaluate/<token>` needs no login. It calls the Step 6 API, lets the supervisor save a draft, asks for confirmation inside the page (no browser pop-up), then submits and shows a thank-you. An expired, cancelled or used link shows a clear message (from the server's 410).

## 4. Pages in this step

| Page | Who sees it |
| --- | --- |
| Sign in, Change password | Everyone |
| Dashboard | Everyone (content depends on the role) |
| Students | Roles with `profile:read` (Committee, Incharge, Program Incharge, HOD, Faculty), filtered by scope |
| My profile, My documents, Opportunities | Students (Step 8) |
| Review queue, Assignments, Marks, Deadlines, Users, Marking policy | Staff, by permission (Step 8) |
| Analytics, Audit log | Incharge, Program Incharge, HOD (Step 9) |
| `/evaluate/:token` | Site Supervisor, no account |

## 5. Tests

```bash
cd client
npm test          # 15 tests: menu by role, route guards, login errors, password rules, site page flow
npm run build     # checks that the app compiles for production
```

**Honest status:** `npm test` (15 tests) and `npm run build` were run and pass. I also opened the built pages in a headless browser with a fake API to check the layout. The app has **not** been run against your real server and database, so please try the steps in section 1 and tell me if anything looks wrong.

## 6. Common errors

| Error | Cause | Fix |
| --- | --- | --- |
| "Cannot reach the server. Is it running?" | API not started | Run `npm run dev` in `server` |
| Sign in works, then you land on Change password | The account has a temporary password | Choose a new password (expected) |
| Blank page and `Failed to resolve import` | Packages not installed | `cd client && npm install` |
| Port 5173 in use | Another Vite app is running | Close it, or run `npm run dev -- --port 5174` |
| API on another port | You changed `PORT` in `server/.env` | Create `client/.env` with `VITE_API_PROXY=http://localhost:<port>` |
| A menu item says "arrives in Step 8" | That screen is not built yet | Expected. The API behind it already works |

## 7. Look and feel

The design follows the university's SIS portal style:
- **Dark navy theme.** The colours are in `client/src/index.css` under `@theme` (`ink-*` for backgrounds, `line` for borders, `accent` for the highlight colour).
- **Login:** a split screen. A big "Internship Portal" headline on the left, and on the right a navy sign-in panel with Student and Staff tabs, a Show/Hide password button and a Theme button.
- **Logged-in pages:** a header card with the logo, a "Welcome : name / role" line and colour dots. Below it is a row of pill-shaped menu buttons with small coloured icons, ending with a red Logout pill.
- **Colour dots:** pick the accent colour (periwinkle, teal, sky, rose, green, gold). The choice is saved in the browser (`client/src/theme/accent.js`).
- **Pages:** start with a title card (a small uppercase label, the title, and a count chip), followed by dense dark tables.

## 8. Portal name and logo

- The name shown everywhere is **COMSATS University Islamabad Internship Portal**. It is set in one place: `client/src/config/brand.js`.
- **Logo:** `client/public/logo.jpg`. It appears in the header, on the login page and on the Site Supervisor page. To change it, replace that file. If the file is missing, a simple placeholder mark is shown.

## 9. Next

Step 8: the real screens.
- **Students:** the two dashboard panels (seeking vs interning), profile with a completeness bar, documents with deadlines and lock status, and opportunities.
- **Staff:** the review queue, supervisor assignments, marks entry and release, deadlines, users, and the marking policy.
