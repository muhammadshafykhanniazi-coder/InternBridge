# Step 1: Identity, roles and permissions

Step 1 builds the security foundation that every later step relies on. After this step:

- The Internship Incharge can log in, create departments and programs, and create accounts for students and staff.
- New users get a temporary password and must change it at first login.
- Every API route checks **who you are** (authentication) and **whether your role may do this** (permission). Anything not granted is refused.
- Important actions go into an audit log that nobody can edit.

Data scope ("is this student mine?") comes in Step 2.

## 1. What was built

| File | What it does |
| --- | --- |
| `server/src/config/env.js` | Reads `.env` and stops with a clear message if a setting is missing |
| `server/src/config/db.js` | Connects to MongoDB |
| `server/src/constants/roles.js` | The 7 role codes, their display names and scope types |
| `server/src/constants/permissions.js` | Every permission, as `resource:action` |
| `server/src/constants/rolePermissions.js` | The role-permission matrix from the design proposal |
| `server/src/models/*.js` | Role, Permission, Department, Program, User, StudentProfile, FacultyProfile, AuditLog |
| `server/src/middleware/authenticateUser.js` | Checks the login token and loads the user |
| `server/src/middleware/authorize.js` | `authorizePermission`, `authorizeRole`, `anyAuthenticated`, `publicRoute` |
| `server/src/middleware/validate.js` | Checks request data with Zod |
| `server/src/middleware/errorHandler.js` | Turns every error into `{ error: { code, message } }` |
| `server/src/services/*.js` | The real work: login, change password, create users, audit |
| `server/src/routes/*.js` | URLs and the guards in front of them |
| `server/src/seed/seed.js` | Fills the database with roles, permissions, demo programs and the first Incharge |
| `server/tests/unit/*` | Tests that need no database |
| `server/tests/api/*` | Tests that start an in-memory MongoDB |

## 2. Install and run

You need **Node.js 20 or newer** and **MongoDB** (install MongoDB Community Server locally, or create a free MongoDB Atlas cluster).

```bash
cd server
npm install
cp .env.example .env        # on Windows: copy .env.example .env
```

Open `.env` and set at least:

- `MONGODB_URI`: `mongodb://127.0.0.1:27017/internbridge` for a local install, or your Atlas connection string.
- `JWT_SECRET`: a long random string. Generate one with
  `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`.
- `STUDENT_EMAIL_DOMAINS`: your university's email domain, for example `university.edu.pk`.
- `BOOTSTRAP_INCHARGE_EMAIL` and `BOOTSTRAP_INCHARGE_PASSWORD`: the first Incharge login.

Then:

```bash
npm run seed    # creates roles, permissions, demo CS department with BSCS and BSSE, and the first Incharge
npm run dev     # starts the API on http://localhost:5000 and restarts on file changes
```

Open http://localhost:5000/api/health in a browser. You should see `{"status":"ok"}`.

## 3. Key ideas, in plain words

### Authentication vs authorization

- **Authentication** answers "who are you?". You log in with email and password and get a **token**.
- **Authorization** answers "may you do this?". The server checks your role's permissions on every request.

### JWT (JSON Web Token)

After login the server gives you a token like `eyJhbGciOi...`. It is signed with `JWT_SECRET`, so nobody can change it without the server noticing. The browser sends it on every request in the header `Authorization: Bearer <token>`.

Our token only holds your user id and a `tokenVersion` number. Your role and permissions are read fresh from the database on each request, so if the Incharge deactivates you, it takes effect immediately.

**Signing out everywhere:** when you change your password or log out, `tokenVersion` goes up by one. Old tokens still carry the old number, so the server rejects them.

### Permissions instead of role names

Routes ask for a permission, not a role:

```js
router.post('/students', authorizePermission(P.USERS_MANAGE), ...)
```

The database says which roles hold `users:manage` (only the Internship Incharge). If the university later wants Program Incharges to create students too, that is a data change, not a code change.

### Deny by default

- A role only has the permissions listed in `rolePermissions.js`. Everything else is refused with **403**.
- A unit test walks through every route in the app and fails if any route has no guard. So a forgotten check fails the tests instead of becoming a security hole.
- Another test fails if the HOD role ever gets a permission that changes data.

### Middleware chain

A request passes through small functions in order. Each one either calls `next()` or stops the request:

```
authenticateUser  ->  authorizePermission  ->  validate  ->  your route code
     401                   403                  400
```

Express 5 catches errors thrown inside `async` functions automatically, so the code just writes `throw ApiError.forbidden()`.

### Hashing passwords

Passwords are never stored. `bcrypt` turns `Kp7#x2Qm9rTa` into a hash like `$2b$12$...`. At login, bcrypt hashes what you typed and compares. Even someone who steals the database cannot read the passwords.

### Temporary passwords

When the Incharge creates a student, the server makes a random 12-character password, saves only its hash, sets `mustChangePassword: true`, and "emails" it (in development the email is printed in the terminal). Until the student changes it, every route except `GET /me`, `POST /auth/change-password` and `POST /auth/logout` answers **403** with code `PASSWORD_CHANGE_REQUIRED`. The React app will use that code to open the change-password screen.

### Validation with Zod

Each route describes the data it accepts. `.strict()` refuses unknown fields, so a user cannot add `"role": "hod"` to a request and hope the server saves it.

### Append-only audit log

`AuditLog` has Mongoose hooks that throw on any update or delete. No route edits it. Each entry stores who, which role, what action, which record, before and after values, reason and IP.

## 4. Try it with Postman or Thunder Client

1. **Log in as the Incharge.** `POST http://localhost:5000/api/v1/auth/login`, body (JSON):
   ```json
   { "email": "incharge@university.edu.pk", "password": "ChangeMe@12345" }
   ```
   Copy `token` from the response. `mustChangePassword` is `true`.
2. **Change the password.** `POST /api/v1/auth/change-password` with header `Authorization: Bearer <token>`:
   ```json
   { "currentPassword": "ChangeMe@12345", "newPassword": "MyNew@Pass2026" }
   ```
   Use the **new** token from the response from now on. The old one no longer works.
3. **See your permissions.** `GET /api/v1/me`.
4. **List programs.** `GET /api/v1/academics/programs`. Copy the `_id` of BSCS.
5. **Create a student.** `POST /api/v1/users/students`:
   ```json
   { "name": "Ayesha Khan", "email": "fa22-bcs-050@university.edu.pk", "regNo": "FA22-BCS-050",
     "program": "<BSCS id>", "semester": 5, "section": "B" }
   ```
   The response includes `tempPassword`, and the terminal shows the welcome email.
6. **Log in as the student** with that temporary password, then try `GET /api/v1/academics/programs`. You get 403 `PASSWORD_CHANGE_REQUIRED`. Change the password, then try `POST /api/v1/users/students` with the student's token: you get **403**, because students do not have `users:manage`.

### All Step 1 endpoints

| Method and path | Who may call it |
| --- | --- |
| `POST /api/v1/auth/login` | anyone |
| `POST /api/v1/auth/change-password` | any logged-in user, even with a temporary password |
| `POST /api/v1/auth/logout` | any logged-in user |
| `GET /api/v1/me` | any logged-in user |
| `GET /api/v1/users` | `users:manage` (filters: role, program, department, status, search, page, limit) |
| `POST /api/v1/users/students` | `users:manage` |
| `POST /api/v1/users/students/bulk` | `users:manage` (body `{ "students": [ ... ] }`, up to 500) |
| `POST /api/v1/users/staff` | `users:manage` (role: committee, internship_incharge, program_incharge, hod, faculty_supervisor) |
| `PATCH /api/v1/users/:id/status` | `users:manage` (body `{ "status": "inactive", "reason": "..." }`) |
| `POST /api/v1/users/:id/reset-password` | `users:manage` |
| `GET /api/v1/academics/departments`, `GET /api/v1/academics/programs` | `academics:read` |
| `POST /api/v1/academics/departments`, `POST /api/v1/academics/programs` | `academics:manage` |

## 5. Run the automated tests

```bash
npm run test:unit        # 51 tests, no database needed
npm run test:api:local   # API tests against the MongoDB already running on your computer
```

`test:api:local` creates a throwaway database for each test file (named `internbridge_test_<random>`) and deletes it afterwards. Your real `internbridge` database is never touched.

On Windows Command Prompt, the `VAR=value command` syntax does not work, so run instead:

```
set MONGODB_TEST_URI=mongodb://127.0.0.1:27017
npm run test:api
```

`npm run test:api` without `MONGODB_TEST_URI` uses `mongodb-memory-server`, which downloads a temporary MongoDB (version pinned to 8.0.4 in `package.json`). Use it on a computer without MongoDB installed.

## 6. Common errors and fixes

| Error | Cause | Fix |
| --- | --- | --- |
| `Missing environment variable MONGODB_URI` | No `.env` file | Copy `.env.example` to `.env` inside `server/` |
| `JWT_SECRET must be at least 32 characters long` | Short secret | Generate one with the command in section 2 |
| `connect ECONNREFUSED 127.0.0.1:27017` | MongoDB is not running | Start the MongoDB service, or use an Atlas URI |
| `Role "student" is missing. Run "npm run seed" first.` | Empty database | Run `npm run seed` |
| `401 UNAUTHENTICATED` on every request | Missing or old token | Send `Authorization: Bearer <token>`; after a password change use the new token |
| `403 PASSWORD_CHANGE_REQUIRED` | Still on the temporary password | Call `POST /auth/change-password` first |
| `409 That email is already in use` | Duplicate account | Use another email or look the user up with `GET /users?search=` |
| `400 Student email must end with @...` | Wrong domain | Set `STUDENT_EMAIL_DOMAINS` in `.env` to your university domain |
| API tests hang on first run | Downloading MongoDB for tests | Wait a minute, or use `npm run test:api:local` |
| `Missing required sub-document 'driver' in the client metadata document` (only in tests) | Jest blocks the dynamic `import('os')` the MongoDB driver v7 uses, so the driver sent an empty handshake | Fixed in `src/config/db.js`: always connect through `connectDB()`, which hands the driver `os` directly |
| `connect ECONNREFUSED 127.0.0.1:27017` during tests | Local MongoDB is not running | `sudo systemctl start mongod` (Linux) or start the MongoDB service (Windows) |

## 7. What comes next

Step 2 adds the **scope engine**: a Program Incharge only sees their program, an HOD only their department, a faculty member only assigned students. It uses `User.program`, `User.department` and `Role.scopeType` from this step.
