# Step 9: HOD analytics and audit log

## Purpose

The last two menu items now work:

| Screen | Who | What it shows |
|---|---|---|
| Analytics | HOD (their department), Program Incharge (their program), Internship Incharge (everything) | 5 stat tiles (students, doing an internship, without a supervisor, average marks, open opportunities) and 4 charts: students by program, final marks distribution, documents by status, supervisor workload. Every chart has a **Show as table** link with the same numbers. |
| Audit log | Internship Incharge (everything), HOD (their department) | Every important action, newest first: when, who, what, which record, reason. Click a row to see the before/after values. Filter by action, person and date range. 25 per page. |

Every number goes through the **scope engine from Step 2**, so a HOD of CS never counts EE students. That is the key point for the viva: the same endpoint gives different answers to different roles, and the filtering happens on the server.

## New API endpoints

| Method and path | Permission | Notes |
|---|---|---|
| `GET /api/v1/analytics/overview` | `analytics:read` | Returns `students`, `byProgram`, `documents`, `marks` (average and distribution use **complete** results only), `workload`, `openOpportunities` |
| `GET /api/v1/audit` | `audit:read` | Query: `action` (prefix, so `submission` matches every `submission.*`), `actor` (name or email), `from`, `to`, `entityType`, `page`, `limit` (max 100) |
| `GET /api/v1/audit/actions` | `audit:read` | The action names you can filter by |

There is **no** route that edits or deletes audit entries, and the model itself refuses updates and deletes (Step 1). The API test checks both.

**What a HOD sees in the audit log:** entries made by anyone in their department (staff and students), plus entries about students of their department.

## Files

**Server**

| File | What it is |
|---|---|
| `src/services/analyticsService.js` | all the counting, through `scope.studentFilter` and `scope.facultyFilter`; `bucketize` for the marks histogram |
| `src/services/auditQueryService.js` | the audit filter per scope, search and paging |
| `src/validators/analytics.validators.js` | the audit query schema |
| `src/routes/analytics.routes.js` | two routers, `/analytics` and `/audit` |

**Client**

| File | What it is |
|---|---|
| `src/pages/staff/AnalyticsPage.jsx` | tiles and Recharts bar charts, each with a table view |
| `src/pages/staff/AuditLogPage.jsx` | filters, expandable rows, paging |
| `src/config/chartColors.js` | the 4 chart colours, axis and tooltip styles |

**Chart colours:** the four series colours are a fixed order, checked with a palette validator against the dark background: they stay apart for colour-blind readers and have at least 3:1 contrast. The legend text stays white; only the dot shows the colour.

The charts library (Recharts) is large, so the Analytics page is **lazy-loaded**: its code is only downloaded when someone opens the page (`React.lazy` in `App.jsx`).

## Demo data now has activity

`npm run seed:demo` now also creates 4 more students and gives most of them a story, so the charts, queues and marks screens have something to show:

| Student | Supervisor | What is already there |
|---|---|---|
| FA24-BCS-001 Ali Raza | faculty1 | Interning. Intake and proposal approved, weeks 1-2 approved, **week 3 waiting for faculty1**. Marks complete and released. |
| FA24-BCS-002 Hina Tariq | faculty1 | Interning. Proposal sent back with a comment, **week 1 waiting for faculty1**. |
| FA24-BCS-003 Bilal Ahmed | none | Nothing. **Use this student for the walk-through** (assign, submit, approve). |
| FA24-BCS-004 Usama Khalid | faculty2 | Interning. Marks complete, **ready to release** (Incharge → Marks). |
| FA24-BCS-005 Maryam Iqbal | faculty2 | Intake approved by faculty2, **waiting in the Incharge / Committee queue**. |
| FA24-BSE-001 Zara Noor | none | Draft intake (cannot submit until a supervisor is assigned). |
| FA24-BSE-002 Hamza Rauf | faculty3 | Interning. Marks complete and released. |
| FA24-BSE-003 Ayesha Siddiqui | faculty3 | **Intake waiting for faculty3**. |

**More programs:** the demo now has BSCS, BSSE, **BAI** (BS Artificial Intelligence), **BDS** (BS Data Science) and **BCT** (BS Cyber Technology; the name is a guess). Each new program has a Program Incharge (`pi.bai@`, `pi.bds@`, `pi.bct@`), a Faculty Supervisor (`faculty.bai@`, `faculty.bds@`, `faculty.bct@`) and two students (`fa24-bai-001@` …). The first student of each has a story (BAI-001 interning with released marks, BDS-001 intake waiting for faculty.bds, BCT-001 interning); the second has nothing yet. The Incharge can add more programs on **Users → Programs**.

A student who already has documents or marks is never changed by running the seed again. Because demo marks exist, the marking policy shows as Locked.

## Install and run

Recharts is a new client package, so install once:

```bash
cd ~/InternBridge && git pull
cd client && npm install
npm run dev
```

(Server: nothing new to install. Restart it so the new routes load.)

Log in as `sana.malik@comsats.edu.pk` (Demo@12345) and open **Analytics** and **Audit log**. Then log in as the Incharge and compare: the Incharge sees all programs.

## How to test

```bash
cd server
npm run test:unit          # includes tests/unit/analytics.test.js
npm run test:api:local     # includes tests/api/analytics.test.js

cd ../client
npm test                   # includes src/test/analyticsAudit.test.jsx
npm run build
```

Manual checks:

1. As `sana.malik` (HOD CS), Analytics shows only BSCS and BSSE (the CS department).
2. As `imran.ali` (Program Incharge BSCS), Analytics shows only BSCS.
3. Do something as a student (save the profile). As the Incharge, Audit log → Action `student.profile_updated` shows it with before/after values.
4. As `faculty1`, the Analytics and Audit log menu items are not there, and opening `/analytics` directly shows the "no permission" page.

## Common errors

| What you see | Why | Fix |
|---|---|---|
| `Failed to resolve import "recharts"` | The new package is not installed | `cd client && npm install` |
| Charts are empty but tiles show numbers | No documents or complete results yet | Normal on fresh demo data; submit and mark something first |
| Average marks shows "–" | No student has all four evaluations finalized | Finish one student's marks (Step 8b walk-through) |
| Audit log empty for the HOD | Nothing has happened in their department yet | Log in as a CS student and save the profile, then refresh |
| 404 on `/api/v1/analytics/overview` | The API server is still running the old code | Restart `npm run dev` in `server` |

## Email format (update)

- Students: `fa24-bcs-080@isbstudent.comsats.edu.pk`, registration number `FA24-BCS-080`. Set by `STUDENT_EMAIL_DOMAINS` in `server/.env`. Student accounts with any other domain are refused.
- Staff: `firstname.lastname@comsats.edu.pk`, for example `kamran.javed@comsats.edu.pk`. Set by `STAFF_EMAIL_DOMAIN`. New staff accounts in any other format are refused. See `docs/demo-accounts.md`.
- Demo students are now FA24-BCS-001, FA24-BSE-001, FA24-BAI-001 and so on.
- To clear old demo accounts (for example the old `@university.edu.pk` ones): `npm run db:reset`, then `npm run seed:demo`. This deletes everything in the database, so use it only on your development database. It refuses to run when `NODE_ENV=production`.

## Login cover photo

The login page shows a campus photo from `client/public/campus.jpg` behind the "Islamabad / Internship Portal" headline, with a dark overlay so the text stays readable. The current photo was cut from a screenshot, so it is low resolution. To use a better one, save a wide JPG (about 1600 px or more) with the same name in `client/public/`. No code change is needed.
