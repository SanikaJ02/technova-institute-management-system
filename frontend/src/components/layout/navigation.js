// Sidebar navigation per role. Routes mirror what each role is allowed to
// call on the backend (see SecurityConfig):
//   ADMIN   -> students, faculty, batches, attendance, payments, admissions
//   FACULTY -> own batches, students and attendance (/faculty-portal)
//   STUDENT -> open batches, own admission applications
// "also" lists extra route prefixes that belong to the same menu item.
export const NAV_BY_ROLE = {
    ADMIN: [
        { to: "/admin", label: "Dashboard", icon: "grid", end: true },
        { to: "/admin/students", label: "Students", icon: "users" },
        { to: "/admin/faculty", label: "Faculty", icon: "user-check" },
        { to: "/admin/batches", label: "Batches", icon: "layers" },
        { to: "/admin/attendance", label: "Attendance", icon: "calendar" },
        { to: "/admin/payments", label: "Payments", icon: "credit-card" },
        { to: "/admin/admissions", label: "Admission Management", icon: "clipboard" }
    ],
    FACULTY: [
        { to: "/faculty", label: "My Batches", icon: "grid" }
    ],
    STUDENT: [
        { to: "/student", label: "Dashboard", icon: "grid", end: true },
        { to: "/student/batches", label: "Available Batches", icon: "book-open", also: ["/student/apply"] },
        { to: "/student/applications", label: "My Applications", icon: "clipboard" }
    ]
};

export const roleHome = (role) =>
    role === "ADMIN" ? "/admin" : role === "FACULTY" ? "/faculty" : role === "STUDENT" ? "/student" : "/login";
