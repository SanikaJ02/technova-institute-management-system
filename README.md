# institution-management-system
Institution Management System using Spring Boot, MongoDB and React

## Roles and access

| Role | Gets in by | Can use |
|------|-----------|---------|
| ADMIN | created at start-up (`app.admin.*`) | everything under `/batches`, `/student`, `/faculty`, `/attendance`, `/payment`, `/admissions` |
| FACULTY | **created by the admin** (Faculty page -> "Create login") | `/faculty-portal/**` only: own batches, own students, mark/view attendance |
| STUDENT | public registration on `/register` | `/admissions/**` (apply, own applications), `/student-portal/summary` (own batch, fees, attendance) |

Faculty accounts are never self-registered. The login email is the faculty record's email and the
admin sets a temporary password. Faculty endpoints never take a faculty id: the server always uses
the logged-in faculty member, so a faculty member cannot reach another faculty member's batches.

## Batch details and sample data

A batch has optional `schedule`, `startDate`, `duration` and `syllabus` (one topic per line), edited in
Admin -> Batches. On start-up `DemoBatchSeeder` adds these details to existing Python / Java / PPA
batches that have no syllabus yet and creates a "Full Stack Web Development" batch if missing
(fees and faculty of existing batches are never changed). Set `app.seed.demo-batches=false` to disable it.

## Data safety rules

- Unique indexes (created at start-up): user email, student email, and one attendance session per batch and date.
  If your database already contains duplicates, remove them first or the app will not start.
- Attendance cannot be marked for a future date. Admin can correct a saved session (Attendance page -> Edit attendance).
- Admin can delete a wrongly recorded payment (Payments -> Payment Records); fee totals recalculate.
- Deleting a student keeps their login (unlinked) and marks their approved application `CANCELLED`, so they can apply again.

## Tests

`./mvnw test` runs unit tests for the ownership rules (faculty), attendance rules, student deletion and the admission flow.
`MarvellousFullstackPortalApplicationTests` needs a running MongoDB and the `ADMIN_*`/`JWT_SECRET` environment variables.
