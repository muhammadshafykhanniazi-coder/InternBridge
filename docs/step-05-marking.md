# Step 5: Marking

Every student who has an approved internship gets marks out of 100:

| Evaluator | Marks | How |
| --- | --- | --- |
| Internship Committee | part of 20 | depends on the marking policy |
| Internship Incharge | the rest of 20 | depends on the marking policy |
| Faculty Supervisor | 40 | the assigned supervisor only |
| Site Supervisor | 40 | through a secure link (Step 6) |

## 1. What was built

| File | What it does |
| --- | --- |
| `server/src/constants/marking.js` | The 20/40/40 numbers, policy modes, the four evaluator slots |
| `server/src/models/MarkingPolicy.js` | The active split. The schema refuses totals that don't add up |
| `server/src/models/Evaluation.js` | One evaluator's marks for one student, with correction history |
| `server/src/models/Result.js` | The computed total, whether it is complete, and whether it is released |
| `server/src/services/markingService.js` | All marking rules |
| `server/src/routes/marking.routes.js` | `/marking-policy`, `/evaluations/...`, `/marks` |
| `server/src/routes/students.routes.js` | `/students/:id/evaluations` and `/students/:id/marks/release` |
| `server/tests/api/marking.test.js`, `server/tests/unit/marking.test.js` | Tests |

No new packages are needed.

## 2. The marking policy

| Mode | Committee | Incharge | Faculty | Site |
| --- | --- | --- | --- | --- |
| `committee_only` | 20 | 0 | 40 | 40 |
| `incharge_only` | 0 | 20 | 40 | 40 |
| `shared` (default 10/10) | `committeeMax` | 20 minus `committeeMax` | 40 | 40 |

- Only the Internship Incharge changes it: `PUT /marking-policy` with `{ "mode": "shared", "committeeMax": 12 }`.
- The check happens in three places: the validator, the service, and the Mongoose schema. A policy that doesn't add up to 100 can never be saved.
- **The policy locks when the first mark is entered.** After that, changing it answers 409, so marks already given are never re-scaled silently.
- A role whose maximum is 0 (for example the Incharge under `committee_only`) gets `403 ROLE_NOT_IN_POLICY`.

## 3. How marks are entered

1. The evaluator opens the student and sends `POST /students/:studentId/evaluations` with `{ "marks": 35, "remarks": "..." }`. This saves a **draft**, which they can send again to edit.
   - **The server decides the slot** (committee, incharge or faculty) from the user's role. The request body can't choose it.
   - Marks must be between 0 and the slot's maximum. Whole or half marks are allowed (35 or 35.5).
   - The Faculty Supervisor must be assigned to the student. Otherwise the answer is 404 (scope, Step 2).
   - The student needs an approved intake form (`internshipStatus: interning`, Step 4). Otherwise the answer is 409.
   - There is only one row per slot. If another Committee member already started marking this student, the answer is 409.
2. `POST /evaluations/:id/finalize` makes the row read-only. Only the evaluator who wrote it can finalize it.
3. After every finalize, the server **recomputes** the Result. The total is the sum of finalized marks, and `complete` becomes true when every slot the policy needs (max > 0) is finalized. The total is never typed in.
4. The Incharge sends `POST /students/:studentId/marks/release`. This only works when the result is complete (otherwise 409). Then the student can see their marks.

## 4. Corrections

A finalized mark changes only through `POST /evaluations/:id/corrections` with `{ "marks": 37, "reason": "..." }`:
- Only the Internship Incharge (`marks:correct`) can do it.
- The old value is kept in `history` (`from`, `to`, `by`, `reason`, `at`).
- The total is recomputed and an audit entry is written.

## 5. Who sees what

| Who | `GET /students/:id/evaluations` shows |
| --- | --- |
| The student | `{ "released": false }` until release, then the total and the finalized rows |
| Staff evaluators | finalized rows, their **own** draft, the policy, total, complete and released |
| Committee looking at a Faculty draft | nothing. Drafts are private to their author |

`GET /marks?complete=true&released=false` lists results in your scope. The release screen and Step 8 dashboards will use it.

## 6. Status codes

| Code | When |
| --- | --- |
| 400 | Marks above the maximum, quarter marks, correction without a reason, `shared` without `committeeMax` |
| 403 | Your role gives no marks, `ROLE_NOT_IN_POLICY`, finalizing someone else's marks, correcting without `marks:correct` |
| 404 | Student or evaluation outside your scope |
| 409 | Policy locked, marks already finalized, another member already marking, no approved internship, release before complete |

## 7. Try it with Postman

1. As the Incharge, `GET /api/v1/marking-policy` (shared 10/10/40/40 by default).
2. Approve a student's intake form (Step 4), so they are `interning`.
3. As the assigned Faculty Supervisor, `POST /api/v1/students/<id>/evaluations` with `{ "marks": 35 }`, then `POST /api/v1/evaluations/<evaluation id>/finalize`.
4. Do the same as a Committee member (max 10) and the Incharge (max 10).
5. Site marks come in Step 6. Until then `release` answers 409, because the result is not complete.

## 8. Run the tests

```bash
cd server
npm run test:unit        # 134 tests, no database
npm run test:api:local   # API tests against your local MongoDB
```

**Honest status:** the unit tests were run and pass. The new API tests (`tests/api/marking.test.js`) were written but not run in the build environment, because it has no MongoDB. Until Step 6, the API tests write the Site Supervisor's row directly in the database.

## 9. Common errors

| Error | Cause | Fix |
| --- | --- | --- |
| `409 This student has no approved internship yet` | Intake form not approved | Approve it (Step 4) |
| `403 ROLE_NOT_IN_POLICY` | Your slot has 0 marks under the current mode | The Incharge picks another mode before any marks exist |
| `409 The marking policy is locked` | Marks already entered | Decide the policy before marking starts |
| `409 Not every evaluator has finalized marks yet` | A slot is missing (often Site) | Wait for all evaluators |

## 10. Next

Step 6: the Site Supervisor link. It is a secure one-time token sent by email. The Site Supervisor opens it without an account and enters 40 marks.
