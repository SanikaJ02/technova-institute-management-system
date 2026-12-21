# TechNova Institute – Institution Management System

A full-stack web application that runs a training institute's day-to-day work: admissions, batches, faculty, attendance and fees. It has separate portals for **Admin**, **Faculty** and **Student**, protected by JWT authentication and role-based access control.

**Tech stack:** Java 21 · Spring Boot · Spring Security (JWT) · MongoDB · React · Vite · REST APIs · Docker

---

## Screenshots

| Login | Admin Dashboard |
|---|---|
| ![Login](screenshots/login.png) | ![Admin Dashboard](screenshots/admin-dashboard.png) |

| Student Dashboard | Faculty Dashboard |
|---|---|
| ![Student Dashboard](screenshots/student-dashboard.png) | ![Faculty Dashboard](screenshots/faculty-dashboard.png) |

---

## What It Does

| Role | Highlights |
|---|---|
| **Admin** | Dashboard, batches (schedule, syllabus, fees, open/close admissions), faculty and faculty logins, approve or reject admissions, attendance (including corrections), payments |
| **Faculty** | Sees only their own batches and students; marks and reviews attendance |
| **Student** | Registers, browses batches with syllabus and fees, applies, tracks the application, then sees batch, fee summary and attendance percentage |

**Admission flow:** student registers → applies to an open batch → admin approves → the student record is created and linked to the login.

---

## Engineering Highlights

- **Role-based security:** JWT authentication, BCrypt password hashing and endpoint authorization for three roles.
- **Ownership rules:** faculty endpoints never accept a faculty ID. The server uses the logged-in user, so faculty cannot reach another faculty member's data. Students can only read their own records.
- **Admin-created faculty accounts:** faculty cannot self-register, which prevents anyone from signing up with elevated access.
- **Data integrity:** unique indexes for emails and for one attendance session per batch and date, no future-dated attendance, and duplicate admission applications blocked.
- **Safe deletion:** removing a student keeps the login and cancels the approved application, so the person can apply again.
- **Tested business rules:** unit tests for ownership, attendance, student deletion and the admission workflow.
- **Deployment ready:** configuration through environment variables, a Dockerfile and a deployment guide.

---

## Quick Start

**Requirements:** Java 21, Node.js, MongoDB (local or Atlas).

**1. Backend** (from the repository root)

```bash
export ADMIN_NAME="Administrator"
export ADMIN_EMAIL="admin@example.com"
export ADMIN_PASSWORD="ChangeMe123!"
export JWT_SECRET="a-long-random-string-of-at-least-32-characters"
./mvnw spring-boot:run
```

On Windows PowerShell, set the variables with `$env:NAME="value"` and run `.\mvnw.cmd spring-boot:run`.

**2. Frontend**

```bash
cd frontend
npm install
echo "VITE_API_BASE_URL=http://localhost:8080" > .env
npm run dev
```

Open `http://localhost:5173` and sign in with the admin account above. 

Run the unit tests with `./mvnw test`.

---

## Future Work

Online payments, change-password and forgot-password flows, email verification and notifications, pagination, and reporting.

---

## Author

**Sanika Satish Jagtap** · IT Engineering (AI & ML Honours)
