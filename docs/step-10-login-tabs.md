# Step 10: Separate Student and Staff sign-in

## What changed

- **Student tab:** only student accounts can sign in here.
- **Staff tab:** only staff accounts can sign in here. You must first pick your role (Faculty Supervisor, Program Incharge, Head of Department, Internship Committee or Internship Incharge). Sign-in fails if the account does not hold that role.
- The **server** checks this, not just the page. The login page sends `portal` (`student` or `staff`) and, on the Staff tab, `role` to `POST /api/v1/auth/login`.

## How it works (server)

`server/src/services/authService.js`:

1. Check email and password first. A wrong password always gives the same "Email or password is incorrect." message, whatever tab was used, so a stranger cannot find out who is staff.
2. Only after a correct password, `portalProblem(user, portal, role)` checks the tab and role. On a mismatch the answer is `403 WRONG_PORTAL` with a clear message, no token is issued, and an `auth.login_failed` audit entry records why.

Requests without `portal` (Postman, the API tests) still work for any account. The tabs are a rule about which page people use; the password is still what protects an account.

## Messages you will see

| Situation | Message |
| --- | --- |
| Student account on the Staff tab | This is a student account. Please sign in on the Student tab. |
| Staff account on the Student tab | This is a staff account. Please sign in on the Staff tab. |
| Staff tab, wrong role picked | This account is not registered as Internship Incharge. Choose the role that matches your account. |
| Staff tab, no role picked | Choose your role. |

## How to test

```
cd server && npm test && npm run test:api:local
cd ../client && npm test
```

By hand (`npm run dev` in both folders, demo password `Demo@12345`):

1. Student tab, `fa24-bcs-001@isbstudent.comsats.edu.pk`: signs in.
2. Staff tab, same student email, any role: refused with "Please sign in on the Student tab".
3. Student tab, `hod.cs@comsats.edu.pk`: refused with "Please sign in on the Staff tab".
4. Staff tab, role Head of Department, `hod.cs@comsats.edu.pk`: signs in.
5. Staff tab, role Internship Incharge, `hod.cs@comsats.edu.pk`: refused.
6. As the Incharge, open **Audit log** and filter by `auth.login_failed`: the refused attempts are listed with the reason.

## Common errors

| Problem | Fix |
| --- | --- |
| "Too many login attempts" while testing | 10 tries per 15 minutes. Restart the server to reset it in development. |
| The Incharge can't sign in on the Staff tab | Pick **Internship Incharge** in the Role list, not Committee. |
