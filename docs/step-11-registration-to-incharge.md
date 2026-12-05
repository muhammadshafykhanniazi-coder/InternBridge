# Step 11: Internship registration goes straight to the Internship Incharge

## The new order

1. The student finds an internship with a company.
2. The student fills in the **Internship registration form** (the old "intake form") on *My documents*. They can also attach the signed registration form as a PDF or image, but that part is optional. **No supervisor is needed** for this step.
3. The form goes straight to the **Internship Incharge's** review queue. Nobody else can decide it: not the Committee and not a Faculty Supervisor.
4. The Incharge approves it. The student moves to "Doing an internship".
5. A **Faculty Supervisor** is assigned on *Supervisor assignments*. Approved students show up there under "Approved, ready for a supervisor". The Internship Incharge (any program) or the Program Incharge (their own program) can assign.
6. Every later document (proposal, weekly logs, final report, reflective summary) goes to that supervisor. The agreement still goes Faculty Supervisor, then the office.

This only covers the first registration of the internship course. The other documents keep their old routes.

## What changed in the code

| File | Change |
| --- | --- |
| `server/src/constants/documents.js` | The intake chain is now `['incharge']`, a new stage only the Internship Incharge decides. `allowsFile: true` lets the student attach the signed form. |
| `server/src/models/Submission.js` | Reviews accept the `incharge` stage. |
| `server/src/services/assignmentService.js` | `POST /assignments` returns `409 INTAKE_NOT_APPROVED` unless every student has an approved registration. `GET /assignments/unassigned` lists only approved students without a supervisor. |
| `server/src/constants/rolePermissions.js` | The Internship Incharge gets `assignments:manage`. |
| `server/src/seed/demoActivity.js` | Demo stories follow the new order (see below). |
| Client | Labels, the optional file picker on the registration form, the "with Internship Incharge" badge, and wording on the dashboard, review queue and assignments page. |

## Demo data after `npm run db:reset && npm run seed:demo`

| Student | State |
| --- | --- |
| FA24-BCS-005 | Registration waiting in the Internship Incharge's queue, no supervisor |
| FA24-BDS-001 | Registration waiting in the Internship Incharge's queue, no supervisor |
| FA24-BSE-003 | Registration approved, waiting for a supervisor (in "ready for a supervisor") |
| FA24-BSE-001 | Registration still a draft |
| FA24-BCS-003 | Nothing yet: use it for the walk-through |

Please run `db:reset` first. Your old database has registrations that were waiting at the old second stage, and supervisors assigned before approval.

## How to test

```
git fetch && git checkout step-11-registration-to-incharge
cd server && npm run db:reset && npm run seed:demo
npm test && npm run test:api:local
cd ../client && npm test
```

By hand (`npm run dev` in both folders, password `Demo@12345`):

1. Student tab: `fa24-bcs-003@isbstudent.comsats.edu.pk`. Open *My documents* and then *Internship registration form*. Fill it in, optionally attach a PDF, and press **Submit for review**. The badge says "with Internship Incharge".
2. Staff tab, role Program Incharge: `imran.ali@comsats.edu.pk`. On *Supervisor assignments*, FA24-BCS-003 is **not** listed yet.
3. Staff tab, role Internship Incharge: `kamran.javed@comsats.edu.pk`. In the *Review queue*, approve FA24-BCS-003.
4. Still as the Incharge (or as the Program Incharge): *Supervisor assignments* now lists FA24-BCS-003. Pick it, choose Ms Hira Shah, and assign.
5. Back as the student: the dashboard shows Panel 2, and the proposal can now be submitted to the supervisor.

## Common errors

| Message | Meaning |
| --- | --- |
| `INTAKE_NOT_APPROVED` when assigning | The Incharge has not approved that student's registration yet. |
| "This document was sent under an older approval route" | A registration was submitted before this change. Run `npm run db:reset` and `npm run seed:demo`, or have the student submit it again. |
| Student can't submit the proposal: `NO_SUPERVISOR` | Expected until a supervisor is assigned (step 4). |
