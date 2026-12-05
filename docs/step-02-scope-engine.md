# Step 2: Scope engine (each role sees only its own records)

Step 1 answered "may your role do this action?". Step 2 answers the second question: **"is this record yours to see?"**

| Role | Sees these students | Sees these faculty |
| --- | --- | --- |
| Student | only themself | none |
| Internship Committee | students of the programs its committees cover | none |
| Internship Incharge | all (or only the departments in `User.departments`, if set) | all (same rule) |
| Program Incharge | students of their program | faculty of their program |
| HOD | students of their department | faculty of their department |
| Faculty Supervisor | students actively assigned to them | only their own profile |

## 1. What was built

| File | What it does |
| --- | --- |
| `server/src/models/Committee.js` | A committee: name, programs it covers, members |
| `server/src/models/SupervisorAssignment.js` | Student-to-faculty link with history (Step 3 adds the routes that create them) |
| `server/src/services/scopeService.js` | The scope engine: user -> MongoDB filter |
| `server/src/middleware/scope.js` | `attachScope`, `loadStudentInScope`, `loadFacultyInScope` and the four named guards |
| `server/src/services/studentService.js` | List, detail, academic edit (staff), own-profile edit (student) |
| `server/src/services/facultyService.js` | Faculty list and detail with assigned-student count |
| `server/src/services/committeeService.js` | Create and update committees |
| `server/src/routes/students.routes.js`, `faculty.routes.js`, `committees.routes.js` | The new URLs |
| `server/tests/unit/scopeFilters.test.js` | Checks every role's filter, including "missing link means nothing" |
| `server/tests/api/scope.test.js` | Acceptance tests 1, 3, 7, 9, 11, 12 against a real database |

No new packages are needed.

## 2. Key ideas, in plain words

### Scope is a database filter, not an `if` after loading

A weak design loads a student, then checks "is this mine?" in JavaScript. Forget that check once and data leaks.

InternBridge does it the other way round. Before any query, `attachScope` builds a filter from the logged-in user:

```js
// Program Incharge of BSCS
req.scope.studentFilter = { program: '<BSCS id>' }

// Faculty Supervisor with two assigned students
req.scope.studentFilter = { _id: { $in: ['<student A>', '<student B>'] } }
```

Every query on students includes that filter, so a record outside your scope is never loaded at all.

### Two steps: collect IDs, then build the filter

`resolveScopeContext(user)` talks to the database once: which programs do my committees cover? which students are assigned to me?
`studentFilterFor(scopeType, ctx)` is a **pure function**: same input, same output, no database. That makes it easy to unit test every role.

### Deny by default, again

If a link is missing, for example a Program Incharge with no program, the filter becomes `MATCH_NOTHING` (`{ _id: { $in: [] } }`). The user sees an empty list, never "everything".

### User filters can only narrow

When a Program Incharge sends `?program=<another program>`, the server combines both filters with `$and`:

```js
{ $and: [ { program: '<BSCS>' }, { program: '<BSEE>' } ] }   // matches nothing
```

So asking for another program's data returns an empty list, not that program's students.

### 404 instead of 403 for records

`GET /students/<id>` for a student outside your scope answers **404 Not Found**, the same as for an id that does not exist. A 403 would tell the caller "this student exists, you just can't see them", which already leaks information.

### One guard, four names

The original spec names four guards: `verifyStudentOwnership`, `verifyProgramScope`, `verifyDepartmentScope`, `verifyAssignedStudent`. Because the filter already depends on the role, one function (`loadStudentInScope`) does all four jobs. The four names are exported as aliases so route code still reads naturally.

### Academic fields are staff-only

`PATCH /me/profile` lets a student change phone, CNIC and skills. Its validator is `.strict()`, so sending `regNo` or `program` is refused with 400. Those fields change only through `PATCH /students/:id/academic`, which needs `profile:update_academic` (Internship Incharge) and a reason that goes into the audit log.

## 3. Try it with Postman

Log in as the Incharge (Step 1), then:

1. `POST /api/v1/committees` with `{ "name": "CS Committee", "programs": ["<BSCS id>"], "members": ["<committee user id>"] }`.
2. Create a Program Incharge for BSCS with `POST /api/v1/users/staff` (`"role": "program_incharge", "program": "<BSCS id>"`) and a few students in BSCS and BSSE.
3. Log in as the Program Incharge, change the temporary password, then:
   - `GET /api/v1/students`: only BSCS students.
   - `GET /api/v1/students?program=<BSSE id>`: empty list.
   - `GET /api/v1/students/<a BSSE student id>`: 404.
   - `GET /api/v1/faculty`: BSCS faculty, each with `assignedCount`.

### New endpoints

| Method and path | Permission | Scope |
| --- | --- | --- |
| `GET /api/v1/students` | `profile:read` or `profile:read_own` | filters: program, department, semester, section, internshipStatus, search, page, limit |
| `GET /api/v1/students/:studentId` | `profile:read` or `profile:read_own` | 404 outside scope |
| `PATCH /api/v1/students/:studentId/academic` | `profile:update_academic` | body: regNo, program, semester, section, **reason** |
| `PATCH /api/v1/me/profile` | `profile:update_own` | body: phone, cnic, skills |
| `GET /api/v1/faculty` | `assignments:read` | includes `assignedCount` |
| `GET /api/v1/faculty/:facultyId` | `assignments:read` | 404 outside scope |
| `GET /api/v1/committees`, `POST /api/v1/committees`, `PATCH /api/v1/committees/:committeeId` | `users:manage` | members must have the committee role |

## 4. Run the tests

```bash
npm run test:unit        # 76 tests, no database
npm run test:api:local   # API tests against your local MongoDB
```

**Honest status:** unit tests were run and pass. The API tests in `tests/api/scope.test.js` were written but not run in the build environment, which has no MongoDB.

## 5. Common errors

| Error | Cause | Fix |
| --- | --- | --- |
| Program Incharge sees an empty list | Their user has no `program`, or the students are in another program | Create the Program Incharge with `program`; check the students' program |
| Committee member sees nobody | They are not a member of an active committee | Add them with `PATCH /committees/:id` (`members`) |
| Faculty sees nobody | No active assignment yet | Step 3 adds assignment routes |
| `400 Change at least one field.` | Academic update with only a reason | Send at least one of regNo, program, semester, section |
| `Error: attachScope must run before loadStudentInScope` | Route order wrong in code | Put `attachScope` before the guard in the route |

## 6. Next

Step 3: Program Incharges assign one or many students to a Faculty Supervisor, reassign with history, and see unassigned students.
