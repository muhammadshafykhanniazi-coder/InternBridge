# Step 8a: Student screens

## Purpose

Everything a **student** does in the portal now has a real screen:

| Screen | What the student does |
|---|---|
| Dashboard | Sees **two panels**: *Looking for an internship* and *Doing an internship*. The panel for their current stage is highlighted ("You are here"). |
| My profile | Fills in phone, CNIC and skills, uploads a CV (PDF) and a photo, and watches the **striped completeness bar** fill up. |
| My documents | Fills in the intake form, uploads files, submits them for review, reads reviewer comments, adds weekly logs. Documents lock (view only) after the deadline. |
| Opportunities | Browses company posts from the Internship Incharge. Clicking a post opens the company's job page in a new tab. |

The backend got two new pieces for this: the **opportunities board** and **profile completeness / CV / photo upload**.

> Staff screens (review queue, assignments, marks, deadlines, users, policy, posting opportunities) are Step 8b.

## How the two panels work

`StudentProfile.internshipStatus` is `seeking` when the account is created. When the **intake form is approved by the Faculty Supervisor and then the internship office** (Step 4), the server changes it to `interning`. The dashboard reads it from `GET /me`:

- `seeking`: Panel 1 is active. It shows the completeness bar, three next steps (profile, opportunities, intake form status) and the latest posts.
- `interning`: Panel 2 is active. It shows the company, job title and dates from the approved intake form, documents approved (x/6), weekly logs approved, and the next deadlines.

## Profile completeness

`server/src/utils/profileCompleteness.js` checks 5 items, each worth 20%:

| Item | Done when |
|---|---|
| Phone number | filled in |
| CNIC | filled in |
| Skills | at least 3 |
| CV | a PDF is uploaded |
| Photo | a PNG/JPG is uploaded |

The server works it out (not the browser), so every screen shows the same number. `GET /me` and `PATCH /me/profile` both return `completeness: { percent, items: [{ key, label, done }] }`. Staff get `completeness: null`.

To change the rules, edit the `ITEMS` list in that one file.

## New API endpoints

| Method and path | Who | What |
|---|---|---|
| `GET /api/v1/opportunities` | student, Incharge | Students: active, not closed, for their program (or for all programs). Incharge: add `?includeClosed=true` to see everything. |
| `GET /api/v1/opportunities/:id/poster` | same | The poster image. A student only gets posters of posts they can see. |
| `POST /api/v1/opportunities` | Internship Incharge (`opportunities:manage`) | Multipart: `title`, `company`, `link`, optional `description`, `programs` (JSON list of ids), `closesAt`, and a PNG/JPG in `file`. |
| `PATCH /api/v1/opportunities/:id` | Internship Incharge | Change any field, `isActive=false` hides the post, a new `file` replaces the poster. |
| `POST /api/v1/me/files/cv` | student | Upload CV (PDF only) in `file`. Replaces and deletes the old one. |
| `POST /api/v1/me/files/photo` | student | Upload photo (PNG/JPG) in `file`. |
| `GET /api/v1/me/files/cv` and `/photo` | student | Download your own file. |

Safety points worth mentioning in the viva:

- **Links must start with `http://` or `https://`.** A link like `javascript:alert(1)` is refused by the server (Zod `refine`) *and* the React page will not make it clickable (`safeLink`). This blocks a stored XSS attack through a poster link.
- External links open with `rel="noopener noreferrer"`, so the company page cannot control our tab.
- Posters and CVs are **not** in a public folder. The browser downloads them through the API with the login token (`useBlobUrl` hook), so a logged-out person cannot open them by guessing a URL.
- Creating and editing posts is written to the audit log (`opportunity.created`, `opportunity.updated`), and so are CV/photo uploads (`student.file_uploaded`).

## Files

**Server**

| File | What it is |
|---|---|
| `src/models/Opportunity.js` | title, company, description, link, poster, programs, closesAt, isActive, createdBy |
| `src/validators/opportunity.validators.js` | Zod schemas; reads `programs` from JSON or comma text (multipart sends text) |
| `src/services/opportunityService.js` | list (student vs manager filter), create, update, visibility check for posters |
| `src/routes/opportunities.routes.js` | the routes above, each with an authorization guard |
| `src/utils/profileCompleteness.js` | the completeness rules |
| `src/routes/me.routes.js` | adds `completeness` to `/me`, CV/photo upload and download |
| `src/seed/seedDemo.js` | now also creates 2 sample posts (example.com links) |

**Client**

| File | What it is |
|---|---|
| `src/pages/student/StudentDashboard.jsx` | the two panels and the deadlines table |
| `src/pages/student/ProfilePage.jsx` | profile form, skills chips, CV and photo upload |
| `src/pages/student/DocumentsPage.jsx` | one row per document, opens into the intake form or file upload |
| `src/pages/student/OpportunitiesPage.jsx` | poster cards with search |
| `src/components/CompletenessBar.jsx` | the striped progress bar (accessible `role="progressbar"`) |
| `src/hooks/useBlobUrl.js` | downloads protected images/files with the token |
| `src/config/documents.js` | labels, status colours and approval chain for each document type |

## Run it

Nothing new to install. Two terminals, same as Step 7:

```bash
# terminal 1
cd ~/InternBridge && git pull
cd server
npm run seed:demo      # adds the 2 sample opportunities (safe to run again)
npm run dev

# terminal 2
cd ~/InternBridge/client
npm run dev            # open http://localhost:5173
```

Log in as `fa24-bcs-001@<your student domain>` with `Demo@12345` (the seed prints the exact emails).

## How to test

```bash
cd server
npm run test:unit         # includes the new completeness and validator tests
npm run test:api:local    # includes tests/api/opportunities.test.js (needs local MongoDB)

cd ../client
npm test                  # includes src/test/studentScreens.test.jsx
npm run build
```

Manual checks:

1. **Completeness:** on My profile, add a phone, CNIC and 3 skills, save. The bar goes to 60%. Upload a PDF CV (80%) and a photo (100%). Try a PNG as CV: you get "Your CV must be a PDF."
2. **Opportunities:** as the student, open Opportunities. You see the 2 demo posts. "Apply on company site" opens example.com in a new tab.
3. **Program filter:** log in as `fa24-bse-001@...` (BSSE). The "Data Analyst Intern" post is BSCS only, so this student sees only 1 post.
4. **Documents:** open *Internship intake form*, fill it in, press *Submit for review*. Status becomes "Waiting for review, with Faculty Supervisor".
5. **Two panels:** log in as `usman.tariq@comsats.edu.pk`, approve the intake (API for now, screen in 8b), then as the Incharge approve it again. Log back in as the student: Panel 2 is now active and shows the company.

Until Step 8b, the Incharge can post an opportunity with curl:

```bash
TOKEN=...   # from POST /api/v1/auth/login as the Incharge
curl -X POST http://localhost:5000/api/v1/opportunities \
  -H "Authorization: Bearer $TOKEN" \
  -F title="Frontend Intern" -F company="Example Co" -F link="https://example.com/jobs/1" \
  -F file=@poster.png
```

## Common errors

| What you see | Why | Fix |
|---|---|---|
| "Enter a full web address starting with https://" | The link is missing `https://` | Paste the full address |
| "A poster must be a PNG or JPG image." | You attached a PDF as the poster | Export the poster as PNG/JPG |
| Photo does not show after upload | Old browser cache or the server is not running | Refresh; check terminal 1 is running |
| "Deadline passed, view only" on a document | The deadline for that document is over | The Incharge extends it for you (Step 4 extension API, screen in 8b) |
| "You already started this document" | A draft exists already | Open the existing row and use *Save draft* instead |
| Opportunities page is empty for one student | The post is limited to another program, closed, or hidden | Check `programs`, `closesAt` and `isActive` on the post |
