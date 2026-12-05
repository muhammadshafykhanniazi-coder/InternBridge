# Step 4: Documents, approvals and deadlines

Students now hand in their internship documents. Each document goes through an approval chain, and upload deadlines lock editing.

## 1. What was built

| File | What it does |
| --- | --- |
| `server/src/constants/documents.js` | The document types and the approval chain for each one |
| `server/src/models/Submission.js` | One document of one student: status, form, file, old files, reviews |
| `server/src/models/Deadline.js` | Due dates, their change history, and per-student extensions |
| `server/src/utils/storage.js` | Safe file uploads with multer (type and size limits, random file names) |
| `server/src/services/submissionService.js` | Save, submit, review, list |
| `server/src/services/deadlineService.js` | Which deadline applies, locking, extensions |
| `server/src/routes/submissions.routes.js`, `deadlines.routes.js` | The new URLs, plus `GET /me/deadlines` |
| `server/tests/api/submissions.test.js`, `server/tests/unit/documents.test.js` | Tests |

**New package:** `multer`, which reads file uploads. Run `npm install` after pulling.

## 2. Documents and who approves them

| Document | Form or file | Approval chain |
| --- | --- | --- |
| Internship intake form (`intake`) | form: company, job title, mode, dates, site supervisor | Faculty Supervisor, **then** Internship Incharge or Committee |
| Agreement (`agreement`) | file | Faculty Supervisor, then Internship Incharge or Committee |
| Proposal (`proposal`) | file | Faculty Supervisor |
| Weekly log (`weekly_log`, with `weekNo`) | file | Faculty Supervisor |
| Final report (`final_report`) | file | Faculty Supervisor |
| Reflective summary (`reflective_summary`) | file | Faculty Supervisor |

At the office stage, **either** the Internship Incharge **or** a Committee member covering the student's program can decide. You don't need both. To change a chain, edit `DOC_RULES` in `constants/documents.js`.

When the intake form is fully approved, the student's `internshipStatus` changes from `seeking` to `interning`. Step 8 uses this for the two dashboard panels.

## 3. The status flow

```
draft --submit--> submitted (faculty) --approve--> submitted (office) --approve--> approved
                       |                                 |
                       +---- request_changes ------------+--> changes_requested --edit + submit--> back to faculty
                       +---- reject -------------------------> rejected (final)
```

- A student can edit only a **draft** or a **changes requested** document.
- A reviewer can decide only at the stage waiting for their role. Otherwise they get `403 NOT_YOUR_STAGE`. A Committee member cannot approve before the Faculty Supervisor.
- A reviewer only sees students in their scope (Step 2). A Faculty Supervisor who isn't assigned to the student gets 404.
- "Request changes" and "reject" need a comment, so the student knows why.

## 4. Deadlines

- The Internship Incharge creates a deadline per document type. It can apply to all programs or one program. For weekly logs it can apply to all weeks or one week.
- The **most specific** deadline wins. A BSCS deadline beats a university-wide one, and a week 3 deadline beats the general weekly one.
- After the deadline the student can still **view** and download, but saving or submitting answers `403 DEADLINE_PASSED`.
- The Incharge can unlock in two ways:
  - **For everyone:** `PATCH /deadlines/:id` with a new `dueAt` and a `reason`. The old date goes into `history`.
  - **For one student:** `POST /deadlines/:id/extensions` with `studentId`, `until` and `reason`.
- With no deadline set, a document is open.
- `GET /me/deadlines` shows the student their own date (`yourDueAt`, including extensions) and `locked: true/false`. The dashboard will use this.

## 5. File upload safety

- Only PDF, DOCX, PNG and JPG files are accepted, up to 10 MB (`MAX_UPLOAD_MB` in `.env`).
- The server picks a random file name. The user's file name is only stored as text, so nobody can overwrite another file or use `../` tricks.
- The permission check runs **before** the upload. Files from people without permission are never saved.
- If a request fails, its uploaded file is deleted (see `errorHandler.js`).
- The `uploads/` folder is **not** public. Downloads go through `GET /submissions/:id/file`, which checks login, permission and scope like any other record.
- Uploading a new version keeps the old one in `previousFiles`.

## 6. Endpoints

| Method and path | Who | Notes |
| --- | --- | --- |
| `POST /api/v1/submissions` | Student | multipart: `docType`, `weekNo`, `form` (JSON text), `file`. Or plain JSON without a file |
| `PATCH /api/v1/submissions/:id` | Student | new `form` and/or new `file` |
| `POST /api/v1/submissions/:id/submit` | Student | sends it for review |
| `GET /api/v1/submissions` | Everyone with document read access, by scope | `?docType=&status=&studentId=&awaiting=me` |
| `GET /api/v1/submissions/:id` and `.../file` | Same | 404 outside scope |
| `POST /api/v1/submissions/:id/review` | Faculty, Incharge, Committee | `{ "decision": "approve" \| "request_changes" \| "reject", "comment" }` |
| `GET /api/v1/deadlines` | Incharge and staff with document read access | |
| `POST /api/v1/deadlines` | Incharge | `{ "docType", "program"?, "weekNo"?, "dueAt" }` |
| `PATCH /api/v1/deadlines/:id` | Incharge | `{ "dueAt", "reason" }` |
| `POST /api/v1/deadlines/:id/extensions` | Incharge | `{ "studentId", "until", "reason" }` |
| `GET /api/v1/me/deadlines` | Student | own dates and lock status |

## 7. Try it with Postman

1. As a student, `POST /api/v1/submissions` with raw JSON:
   ```json
   { "docType": "intake", "form": { "companyName": "Acme", "companyAddress": "12 Main Road, Lahore", "jobTitle": "Intern", "mode": "onsite", "startDate": "2027-01-10", "endDate": "2027-03-10", "siteSupervisorName": "Sara Khan", "siteSupervisorEmail": "sara@acme.example" } }
   ```
2. `POST /api/v1/submissions/<id>/submit`.
3. As the student's Faculty Supervisor, `GET /api/v1/submissions?awaiting=me`, then `POST .../review` with `{ "decision": "approve" }`.
4. As a Committee member or the Incharge, approve again. The status becomes `approved`.
5. File upload: in Postman choose **Body > form-data**, add `docType` = `proposal` (Text) and `file` (File) with a PDF.

## 8. Run the tests

```bash
cd server
npm install              # new package: multer
npm run test:unit        # 113 tests, no database
npm run test:api:local   # API tests against your local MongoDB
```

**Honest status:** the unit tests were run and pass. The new API tests (`tests/api/submissions.test.js`) were written but not run in the build environment, because it has no MongoDB.

## 9. Common errors

| Error | Cause | Fix |
| --- | --- | --- |
| `Cannot find module 'multer'` | New package not installed | `npm install` |
| `403 DEADLINE_PASSED` | The deadline is over | The Incharge moves the deadline or adds an extension |
| `403 NOT_YOUR_STAGE` | Waiting for another role (for example, Faculty must approve first) | Check `awaiting` on the submission |
| `409 ... can no longer be edited` | Already submitted or approved | Wait for "changes requested" |
| `409 You already started this document` | One document per type (per week for logs) | Use `PATCH /submissions/:id` |
| `400 Only PDF, DOCX, PNG or JPG files are allowed.` | Wrong file type | Convert to PDF |
| `400 form must be a JSON object.` | In form-data, `form` was not valid JSON text | Paste valid JSON into the `form` field |

## 10. Next

Step 5: marking. The Committee and Incharge share 20 marks under the marking policy, the Faculty Supervisor gives 40, and the Site Supervisor gives 40, for a total of 100.
