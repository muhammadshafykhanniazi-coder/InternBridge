# Step 6: Site Supervisor link

The Site Supervisor works at the company, not the university, so they get **no account**. Instead they get a secure link by email, open it, see the student, and enter their 40 marks.

## 1. What was built

| File | What it does |
| --- | --- |
| `server/src/models/SiteLink.js` | One link: hash of the token, student, supervisor, expiry, revoked, used |
| `server/src/services/siteLinkService.js` | Generate, email, list, revoke, check a token |
| `server/src/middleware/siteToken.js` | `verifySiteSupervisorToken`, the "login" for token routes |
| `server/src/services/markingService.js` | Adds `saveSiteDraft` and `finalizeSite` |
| `server/src/routes/siteEval.routes.js` | The public pages: `/site-eval/:token` |
| `server/src/routes/siteLinks.routes.js` | `DELETE /site-links/:id` (revoke) |
| `server/src/routes/students.routes.js` | `POST` and `GET /students/:id/site-links` |
| `server/tests/api/siteLinks.test.js`, `server/tests/unit/siteLinks.test.js` | Tests |

No new packages are needed. `.env.example` has a new `SITE_LINK_DAYS` setting (default 14).

## 2. The flow

1. The student's **intake form** and **final report** are approved (Step 4).
2. The Internship Incharge or the student's Faculty Supervisor clicks "Send link": `POST /students/:studentId/site-links`.
3. The server emails the link to the site supervisor named on the approved intake form. In development, the email is printed in the terminal. The link is also returned once, so staff can copy it if the email bounces.
4. The Site Supervisor opens `/evaluate/<token>` in the React app (Step 7). That page calls:
   - `GET /api/v1/site-eval/<token>`: student name, registration number, company, dates, max marks, saved draft.
   - `GET /api/v1/site-eval/<token>/final-report`: download the approved final report.
   - `POST /api/v1/site-eval/<token>` with `{ "marks": 34, "remarks": "..." }`: save a draft, which they can change.
   - `POST /api/v1/site-eval/<token>/finalize`: submit for good.
5. After finalize, the link stops working (410) and the marks count toward the total (Step 5).

## 3. Why it is secure

| Rule | Why |
| --- | --- |
| The token is 32 random bytes (64 hex characters) from `crypto.randomBytes` | Impossible to guess |
| Only `sha256(token)` is stored | A database leak doesn't give anyone working links |
| One link = one student | The token decides which student, never the request |
| Expires after 14 days | Old emails stop working |
| A new link revokes the old ones | Only the newest email works |
| Staff can revoke with `DELETE /site-links/:id` | For example, sent to the wrong address |
| Finalize sets `usedAt` | The link can't change marks after submitting |
| Rate limit on `/site-eval` | Slows down any guessing |
| The guard is tagged like other guards | The deny-by-default route test still covers these routes |

### 404 or 410?

- **404**: the token was never valid (wrong format or unknown).
- **410 Gone**: the token was real but is expired, revoked or already used. The message tells the supervisor what to do.

## 4. Endpoints

| Method and path | Who | Notes |
| --- | --- | --- |
| `POST /api/v1/students/:id/site-links` | Incharge, assigned Faculty (`sitelinks:manage`) | 409 until intake and final report are approved, or if site marks are already final |
| `GET /api/v1/students/:id/site-links` | Same, plus `marks:read` | `state`: active, expired, revoked, used. The hash is never sent |
| `DELETE /api/v1/site-links/:linkId` | `sitelinks:manage` | 409 if not active |
| `GET /api/v1/site-eval/:token` | Site Supervisor (token) | page data |
| `GET /api/v1/site-eval/:token/final-report` | token | file download |
| `POST /api/v1/site-eval/:token` | token | `{ marks (0 to 40), remarks }` |
| `POST /api/v1/site-eval/:token/finalize` | token | marks become final, link used |

Audit entries for site actions record `actorRole: site_supervisor` and `actorLabel: site:<email>`, because there is no user id.

## 5. Try it with Postman

1. Make sure a student has an approved intake form and final report (Step 4).
2. As the Incharge, `POST /api/v1/students/<id>/site-links`. Copy `url` from the response (it is also in the server terminal as an "EMAIL (dev)").
3. Take the 64-character token at the end of the URL. **With no Authorization header**, call `GET /api/v1/site-eval/<token>`.
4. `POST /api/v1/site-eval/<token>` with `{ "marks": 34 }`, then `POST /api/v1/site-eval/<token>/finalize`.
5. Call the GET again. It now answers 410.
6. If all other evaluators have finalized, the Incharge can release the marks (Step 5).

## 6. Run the tests

```bash
cd server
npm run test:unit        # 148 tests, no database
npm run test:api:local   # API tests against your local MongoDB
```

**Honest status:** the unit tests were run and pass. The new API tests (`tests/api/siteLinks.test.js`) were written but not run in the build environment, because it has no MongoDB.

## 7. Common errors

| Error | Cause | Fix |
| --- | --- | --- |
| `409 These documents must be approved first: final_report` | Final report not approved yet | Approve it (Step 4) |
| `410 This link was cancelled` | A newer link was generated | Use the newest email |
| `410 This link has expired` | More than `SITE_LINK_DAYS` days old | Generate a new link |
| `404 This evaluation link is not valid` | Token copied wrong (must be 64 characters) | Copy the whole link |
| No email arrives | The dev mailer only prints to the terminal | Copy `url` from the response. Real email comes later with Nodemailer |

## 8. Next

Step 7: the React frontend shell. It covers login, forced password change, role-based menus from `/me` permissions, and the public `/evaluate/:token` page.
