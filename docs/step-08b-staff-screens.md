# Step 8b: Staff screens

## Purpose

Every staff action from Steps 1 to 6 now has a screen, so nothing needs curl any more. Each menu item only appears for roles with the right permission, and the server checks again on every call.

| Screen | Who sees it | What it does |
|---|---|---|
| Users | Internship Incharge | List, search and filter users. Create a student (university email + temporary password), create staff (role, plus program or department when the role needs one), bulk-create students from a CSV, reset a password, deactivate or activate an account. |
| Review queue | Faculty Supervisor, Committee, Incharge | Documents waiting for **your** stage. Open one, read the form or the file, then Approve, Request changes or Reject. A comment is required for the last two. |
| Supervisor assignments | Program Incharge (changes), Incharge and HOD (read only) | Tick students without a supervisor, pick a Faculty Supervisor (with their current number of students), assign. Reassign or end an assignment with a reason. |
| Deadlines | Internship Incharge | Add a deadline per document (and per week for weekly logs, per program or for all). Move it for everyone, or extend it for one student. |
| Marks | Committee, Incharge, Faculty Supervisor, Program Incharge, HOD | Table of students with totals. Open a student to see each evaluator's marks. Enter your own marks (draft, then Finalize). The Incharge can Correct finalized marks with a reason, Release the result, and send the Site Supervisor link. |
| Marking policy | Internship Incharge | Shows the 100-mark split as a striped bar. Change who gives the 20 office marks (shared, committee only, incharge only). Locked after the first mark. |
| Opportunities | Internship Incharge | Post a company link with an optional poster, choose programs and a closing date. Hide or show old posts. Below that is the same view students get. |

## The temporary password

When the Incharge creates an account or resets a password, the server sends back `tempPassword` **once**. The screen shows it in a gold box with a Copy button. After bulk upload you can download all of them as `new-student-passwords.csv`. The user must change it at first login (Step 1).

## Bulk upload format

**Excel or CSV.** On **Users → Bulk upload**, choose an Excel workbook (`.xlsx`) or a `.csv` file. **Download Excel template** gives you a ready file with the right headers. A filled example with 10 students (one per program) is in `docs/samples/students-sample.xlsx`; use it in the demo.

- With a header row, columns are matched **by name**, so their order does not matter (`Reg No`, `regNo` and `regno` all work).
- Problems found in the file (unknown program, missing field, semester not a number) are listed by **Excel row number** before anything is sent.
- After sending, failed rows (for example "email is already in use") are listed by row number, and **Download error report** saves them as a CSV. **Download temporary passwords** saves the new accounts.
- Emails must use your student email domain (`STUDENT_EMAIL_DOMAINS` in `server/.env`; the sample uses `isbstudent.comsats.edu.pk`). If yours is different, change the emails in the sample first.
- The Excel reader (`read-excel-file`) is only downloaded when you pick an `.xlsx` file. `npm run excel:templates` (in `client`) rebuilds the template and the sample.

CSV example:

```
name,email,regNo,program,semester,section
Ali Raza,fa24-bcs-010@cuiatd.edu.pk,FA24-BCS-010,BSCS,7,A
"Khan, Sara",fa24-bse-011@cuiatd.edu.pk,FA24-BSE-011,BSSE,7,
```

- `program` is the program **code**. The browser turns it into the program id.
- A header row is skipped. Quotes allow a comma inside a name.
- Lines with an unknown program or a missing field are listed **before** anything is sent.
- The server creates the good rows and reports the failed ones (for example, "email is already in use").

## Files (all in `client/src`)

| File | What it is |
|---|---|
| `pages/staff/UsersPage.jsx` | tabs: All users, Add student, Add staff, Bulk upload. `parseStudentCsv` is exported for tests |
| `pages/staff/ReviewQueuePage.jsx` | queue table and the decision panel |
| `pages/staff/AssignmentsPage.jsx` | unassigned list, assign bar, current assignments, reassign or end |
| `pages/staff/DeadlinesPage.jsx` | create, move, extend for one student |
| `pages/staff/MarksPage.jsx` | marks table, per-student panel, my marks, corrections, release, site link |
| `pages/staff/MarkingPolicyPage.jsx` | split bar and policy form |
| `pages/staff/ManageOpportunities.jsx` | post form and list (shown on the Opportunities page for the Incharge) |
| `hooks/useFetch.js` | load one API path, gives `{ data, error, loading, reload }` |
| `components/DataTable.jsx` | the dense dark table used on every staff page |
| `components/ui/Select.jsx` | labelled dropdown in the same style as Input |
| `components/TempPasswordNotice.jsx` | the gold one-time password box |
| `config/marking.js` | evaluator labels, policy modes, `checkMarks` (same half-mark rule as the server) |

No server code changed in this step.

## Run it

```bash
cd ~/InternBridge && git fetch && git checkout step-8b-staff-screens
cd server && npm run dev          # terminal 1
cd ~/InternBridge/client && npm run dev   # terminal 2, open http://localhost:5173
```

Demo accounts all use `Demo@12345`. Run `npm run seed:demo` again to get the demo Internship Incharge, `kamran.javed@comsats.edu.pk` (see docs/demo-accounts.md).

## How to test

```bash
cd client
npm test        # includes src/test/staffScreens.test.jsx
npm run build
```

A full walk-through for the demo/viva:

1. **Incharge → Users → Add student.** Create a student. Copy the temporary password. Log in as that student in a private window: you are asked to change the password.
2. **imran.ali (Program Incharge) → Supervisor assignments.** Assign the new student (if BSCS) to Mr Usman Tariq. For a BSSE student use `nadia.aslam` and Mr Faisal Iqbal. Without a supervisor the student cannot submit.
3. **Incharge → Deadlines.** Add an intake form deadline for next week.
4. **Student → My documents.** Fill in and submit the intake form.
5. **The supervisor (faculty1, or faculty3 for BSSE) → Review queue.** Approve it. It disappears from your queue.
6. **Incharge (or committee) → Review queue.** It now shows "Approved by the Faculty Supervisor, now with the office". Approve. The student's dashboard switches to Panel 2.
7. **faculty1 → Marks.** Open the student, enter 35, Finalize.
8. **Incharge → Marks.** Enter office marks and finalize. Use "Send site supervisor link" (the link is printed in the server terminal in development). Once all four evaluators have finalized, press "Release to student".
9. **Incharge → Marking policy.** It now says Locked.

## Common errors

| What you see | Why | Fix |
|---|---|---|
| "This role needs a program." | Faculty Supervisor and Program Incharge belong to a program | Pick one in the Program box |
| Bulk upload: `unknown program "MBA"` | The code is not in the Programs list | Use an existing code such as BSCS |
| "This document is waiting for the Internship Incharge or Committee." | You are the Faculty Supervisor but the document already passed your stage | Nothing to do; it is in the office's queue |
| Marks box missing for you | The marking policy gives your role 0 marks, or the intake form is not approved yet | Check Marking policy, or approve the intake first |
| "The marking policy is locked…" | Marks were already entered | By design: marks already given must not change meaning |
| Release button does not appear | Not every evaluator has finalized (site supervisor included) | Wait for the remaining evaluators |
| Student gets "You do not have a Faculty Supervisor yet" when submitting | Every document goes to the Faculty Supervisor first; with no supervisor it would wait in nobody's queue | Log in as `imran.ali@comsats.edu.pk`, assign a supervisor on Supervisor assignments, then submit again |
| Assignments page has no checkboxes | Only the Program Incharge can assign | Log in as `imran.ali@comsats.edu.pk` |
