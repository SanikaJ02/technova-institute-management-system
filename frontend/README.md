# TechNova Institute – Frontend

React + Vite frontend for the Spring Boot / JWT / MongoDB backend.

## Run
1. Start MongoDB and the Spring Boot backend (port **8080**).
2. In this folder (delete `node_modules` first if it was installed on another OS):
   ```bash
   npm install
   npm run dev          # http://localhost:5173  (use "localhost", CORS allows only that origin)
   ```
`.env` → `VITE_API_BASE_URL=http://localhost:8080`. Production build: `npm run build`.

## Admission workflow
Student registers (`/register`: name, email, password) → logs in → browses open batches →
applies (`/student/apply/:batchId`) → admin reviews (**Admission Management**) → approve creates the
Student record and links the account → student sees the status on the dashboard.
Admins open/close admissions per batch on the **Batches** page (new batches are closed by default).

## Roles / routes
| Role | Routes |
|---|---|
| ADMIN | `/admin`, `/admin/students`, `/admin/faculty`, `/admin/batches`, `/admin/attendance`, `/admin/payments`, `/admin/admissions` |
| STUDENT | `/student`, `/student/batches`, `/student/apply/:batchId`, `/student/applications` |
| FACULTY | `/faculty` (attendance lookup only – backend limitation) |

## API used (`src/services/endpoints.js`)
Existing: auth, students, faculty, batches, attendance, payments.
New: `GET /admissions/batches`, `POST /admissions`, `GET /admissions/my` (STUDENT);
`GET /admissions`, `PUT /admissions/{id}/approve|reject`, `PUT /batches/id/{id}/admission` (ADMIN).
