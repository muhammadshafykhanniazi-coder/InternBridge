# Step 3: Supervisor assignments

Step 2 made the Faculty Supervisor's view depend on **assignments**: a faculty member sees only the students assigned to them. Step 3 adds the screens' backend for creating those assignments.

The Program Incharge can:

- assign one or many students to a Faculty Supervisor,
- add a co-supervisor,
- move students to another supervisor (reassign) with a reason, keeping the history,
- end an assignment,
- see which students still have no supervisor, and each supervisor's workload.

## 1. What was built

| File | What it does |
| --- | --- |
| `server/src/services/assignmentService.js` | All the rules: scope checks, one primary per student, history, audit |
| `server/src/validators/assignment.validators.js` | Checks request bodies (ids, no duplicates, reason required) |
| `server/src/routes/assignments.routes.js` | The `/api/v1/assignments` URLs |
| `server/src/routes/students.routes.js` | Adds `GET /students/:studentId/assignments` (history) |
| `server/src/models/SupervisorAssignment.js` | Adds `endedBy` and `endReason` |
| `server/tests/helpers/scopeWorld.js` | The Step 2 test university, now shared by Step 2 and Step 3 tests |
| `server/tests/api/assignments.test.js` | API tests for every rule below |
| `server/tests/unit/assignmentValidators.test.js` | Validator unit tests |

No new packages are needed.

## 2. The rules, in plain words

1. **Only the Program Incharge writes.** Writing needs `assignments:manage`, and only the Program Incharge has it. The Internship Incharge and HOD can read (`assignments:read`). Everyone else gets 403.
2. **Both sides must be in your scope.** The students and the faculty member must belong to your program. If not, the answer is 404. That is the same answer as for an id that does not exist, so you can't find out that the record exists.
3. **All or nothing.** In a bulk request, if even one student is outside your scope, nobody is assigned.
4. **One primary supervisor per student.** Assigning a second primary gets a 409 that names the students, and tells you to use reassign. A database index (`one_active_primary_per_student`) enforces this too, even if two people click at the same moment.
5. **Co-supervisors are allowed.** Send `"type": "co"`. The same faculty member can't be assigned to the same student twice.
6. **History is never deleted.** Reassigning or ending sets `isActive: false`, `effectiveTo`, `endedBy` and `endReason` on the old row. A new row is created for the new supervisor.
7. **Scope updates instantly.** The faculty scope is rebuilt on every request (Step 2), so after a reassignment:
   - the old supervisor's next request answers 404 for that student,
   - the new supervisor's next request answers 200.
8. **Everything is audited.** The actions are `assignment.created`, `assignment.reassigned` and `assignment.ended`, each with the reason.

### Why end the old row *before* creating the new one?

The unique index allows only one **active** primary per student. If we created the new row first, there would be two active primaries for a moment and MongoDB would refuse the insert. So reassign:
1. ends the old row,
2. ends a co-supervisor row if the new supervisor was co,
3. then creates the new row.

### Why `facultyId` is the faculty *profile* id

`GET /faculty` returns faculty profiles, so the frontend has those ids at hand. The server looks up the profile through your scope and stores the faculty member's **user** id in the assignment, because login and scope work with user ids.

## 3. Endpoints

| Method and path | Permission | Body or query |
| --- | --- | --- |
| `POST /api/v1/assignments` | `assignments:manage` | `{ "facultyId", "studentIds": [..], "type": "primary" or "co", "reason"? }` |
| `POST /api/v1/assignments/reassign` | `assignments:manage` | `{ "toFacultyId", "studentIds": [..], "reason" }` |
| `PATCH /api/v1/assignments/:assignmentId/end` | `assignments:manage` | `{ "reason" }` |
| `GET /api/v1/assignments` | `assignments:read` | `?facultyId=&studentId=&active=true` (`false` lists ended ones) |
| `GET /api/v1/assignments/unassigned` | `assignments:read` | `?program=&semester=&page=&limit=` |
| `GET /api/v1/students/:studentId/assignments` | `assignments:read` | full history, newest first |
| `GET /api/v1/faculty` (from Step 2) | `assignments:read` | `assignedCount` is the workload |

### Status codes

| Code | When |
| --- | --- |
| 201 | Assigned |
| 400 | Bad ids, the same student twice, missing reason, inactive faculty account, reassigning a student with no supervisor, reassigning to the current supervisor, ending an already ended assignment |
| 403 | Your role can't do this (for example HOD or Faculty) |
| 404 | A student, faculty member or assignment outside your scope (or not existing) |
| 409 | The student already has a primary supervisor, or already has this supervisor |

## 4. Try it with Postman

Log in as the Program Incharge of BSCS (create one in Step 1 if needed), then:

1. `GET /api/v1/faculty`: copy a faculty `_id`.
2. `GET /api/v1/assignments/unassigned`: copy one or two student `_id`s.
3. `POST /api/v1/assignments` with `{ "facultyId": "<faculty _id>", "studentIds": ["<student _id>"] }`. You should get 201.
4. Log in as that Faculty Supervisor: `GET /api/v1/students` now lists the student.
5. As the Program Incharge, `POST /api/v1/assignments/reassign` with another faculty id and `"reason": "On leave"`.
6. `GET /api/v1/students/<student _id>/assignments`: two rows, the old one with `isActive: false` and your reason.

## 5. Run the tests

```bash
cd server
npm run test:unit        # 87 tests, no database
npm run test:api:local   # API tests against your local MongoDB
```

**Honest status:** the unit tests were run and pass. The new API tests (`tests/api/assignments.test.js`) were written but not run in the build environment, because it has no MongoDB.

## 6. Common errors

| Error | Cause | Fix |
| --- | --- | --- |
| `404 One or more students were not found.` | A student is in another program, or the id is wrong | Use ids from `/assignments/unassigned` or `/students` |
| `404 Faculty member not found.` | You sent a **user** id, or faculty from another program | Use the `_id` from `GET /faculty` (the profile id) |
| `409 ... already have a primary supervisor (use reassign instead)` | The student already has a supervisor | Use `POST /assignments/reassign` |
| `400 ... have no primary supervisor yet (use assign instead)` | Reassigning a student who has none | Use `POST /assignments` |
| `403` as Internship Incharge | Only the Program Incharge has `assignments:manage` | Log in as the Program Incharge |

## 7. Next

Step 4: document uploads and approvals. The rules are:
- Faculty approves intake information first, then the Internship Incharge and Committee approve it.
- Upload deadlines lock student edits, and the Incharge can extend them.
