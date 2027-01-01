# Lecture Desk

A lecture scheduler for Ideamagix Technical Institute. Admins create courses and schedule batches. Instructors see only their own dates, courses and batch names.

[Live application](https://lecture-desk-assignment-anish-tupe.netlify.app/) · [API health](https://lecture-desk-api.onrender.com/api/health) · [Source code](https://github.com/anishtupe/Lecture-desk-assignment-Anish-tupe)

## Run locally

Use Node.js 22.12 or later, npm and a running MongoDB server. From the repository root in PowerShell, prepare the server.

```powershell
cd server
npm ci
Copy-Item .env.example .env
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Set JWT_SECRET in server/.env to the generated value. Set DEMO_PASSWORD to a separate demo-only password of at least 10 characters and at most 72 bytes. The default database is lecture_desk on localhost. For Atlas, set MONGODB_URI to a connection string including the database name.

```powershell
npm run seed
npm start
```

In a second terminal from the repository root, start the React client.

```powershell
cd client
npm ci
npm run dev
```

Open [Lecture Desk](http://localhost:5173). The client defaults to http://localhost:4000/api. For a different API, copy client/.env.example to client/.env and set VITE_API_URL including /api.

## Demo logins

| Role | Email |
| --- | --- |
| Admin | admin@lecturedesk.test |
| Asha Rao | asha@lecturedesk.test |
| Rahul Shah | rahul@lecturedesk.test |
| Neha Singh | neha@lecturedesk.test |
| Arjun Patel | arjun@lecturedesk.test |

New accounts use the DEMO_PASSWORD supplied at seed time. Seeding again preserves existing passwords. For the live demo, use the password shared with the submission.

## Try the scheduling rule

The demo includes Python for Data Analysis and Full-Stack Web Development. On 18 January 2027, Asha Rao and Rahul Shah each teach a different Python batch. Asha also teaches the web development batch on 23 January. Neha Singh and Arjun Patel have empty schedules.

Sign in as the admin, open Courses and choose View batches. Assign two batches to the same instructor on the same date. The second request should return a conflict and keep the form filled in. Change the date and submit again. Sign in as that instructor to verify both dates, then switch to another instructor to check that the assignments remain private.

## API

Send JSON and use the returned token in the Authorization header as `Bearer <token>`. Tokens expire after two hours.

| Method and path | Access | Purpose |
| --- | --- | --- |
| GET /api/health | Public | Database connectivity |
| POST /api/auth/login | Public | Email and password login |
| GET /api/instructors | Admin | Faculty and lecture counts |
| GET /api/courses | Admin | Course list and batch counts |
| POST /api/courses | Admin | Name, level, description and image data URL |
| GET /api/courses/:id | Admin | Course and scheduled batches |
| GET /api/courses/:id/image | Admin | Stored cover image |
| POST /api/courses/:id/lectures | Admin | Instructor ID, date and optional batch name |
| GET /api/lectures/me | Instructor | Signed-in instructor's lectures by date |

MongoDB stores JPEG, PNG or WebP images up to 2 MiB. A unique index on instructor and date prevents double bookings across all courses. Dates use YYYY-MM-DD strings. Duplicate assignments return HTTP 409 even if requests arrive together.

## Verification and export

- In server, run `npm test`. The first run downloads MongoDB for an isolated test database.
- In client, run `npm run build` to generate dist.
- In server, run `npm run export` to write newline-delimited MongoDB Extended JSON under exports in a timestamped folder. The files include user emails, course image bytes and lecture references. Password hashes are excluded, so this export alone cannot restore login access. Keep exports private.

## Deployment

1. In [Atlas](https://cloud.mongodb.com/), create a dedicated database user with read/write access to lecture_desk. Allow the outbound addresses of the Render service.
2. In [Netlify](https://app.netlify.com/), connect this repository and reserve the site URL. The root netlify.toml builds the client and publishes dist.
3. In [Render](https://dashboard.render.com/), use the repository's render.yaml Blueprint. Enter MONGODB_URI, a fresh DEMO_PASSWORD and the exact HTTPS Netlify origin without a trailing slash as CLIENT_ORIGIN. Render generates JWT_SECRET. Startup seeds missing accounts and preserves existing passwords. Keep all secrets on the server.
4. Set VITE_API_URL in Netlify to the Render HTTPS URL followed by /api. Rebuild the client. Check /api/health on Render, sign in with both roles and confirm that booking a duplicate returns a clash. Redeploy the API and verify that the cover still loads.
