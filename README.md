# SAMASYA SETU — Smart Community Issue Resolution Platform

> **Connecting Citizens with Authorities. Making Communities Smarter, Safer and Better.**

A full-stack Smart City Civic Technology platform built with **React + Vite + Tailwind CSS + Framer Motion + GSAP + Leaflet** on the frontend and **Node.js + Express + MongoDB + Mongoose + Nodemailer** on the backend.

---

## Project Structure

```text
final year project/
├── package.json
├── README.md
├── server/
│   ├── .env
│   ├── .env.example
│   ├── package.json
│   ├── uploads/
│   │   ├── avatars/
│   │   ├── complaints/
│   │   └── resolutions/
│   └── src/
│       ├── config/db.js
│       ├── controllers/
│       │   ├── adminController.js
│       │   ├── authController.js
│       │   ├── complaintController.js
│       │   ├── departmentController.js
│       │   ├── feedbackController.js
│       │   ├── notificationController.js
│       │   ├── publicController.js
│       │   └── wardController.js
│       ├── middleware/
│       │   ├── auth.js
│       │   └── upload.js
│       ├── models/
│       │   ├── ActivityLog.js
│       │   ├── Complaint.js
│       │   ├── ContactMessage.js
│       │   ├── Department.js
│       │   ├── Feedback.js
│       │   ├── Notification.js
│       │   ├── PlatformSettings.js
│       │   ├── User.js
│       │   └── Ward.js
│       ├── routes/
│       │   ├── adminRoutes.js
│       │   ├── authRoutes.js
│       │   ├── complaintRoutes.js
│       │   ├── departmentRoutes.js
│       │   ├── feedbackRoutes.js
│       │   ├── notificationRoutes.js
│       │   ├── publicRoutes.js
│       │   └── wardRoutes.js
│       ├── utils/
│       │   ├── activityLogger.js
│       │   ├── emailService.js
│       │   ├── geoHelper.js
│       │   └── seed.js
│       └── server.js
└── client/
    ├── index.html
    ├── package.json
    ├── postcss.config.js
    ├── tailwind.config.js
    ├── vite.config.js
    └── src/
        ├── App.jsx
        ├── index.css
        ├── main.jsx
        ├── components/
        │   ├── layout/
        │   │   ├── DashboardLayout.jsx
        │   │   ├── PublicFooter.jsx
        │   │   └── PublicNavbar.jsx
        │   ├── map/
        │   │   ├── LeafletSetup.js
        │   │   └── LocationPickerMap.jsx
        │   └── ui/
        │       ├── AnimatedCounter.jsx
        │       ├── ErrorBoundary.jsx
        │       ├── PageTransition.jsx
        │       ├── SkeletonCard.jsx
        │       ├── SmartCityBackground.jsx
        │       └── StatusBadge.jsx
        ├── context/
        │   ├── AuthContext.jsx
        │   ├── ThemeContext.jsx
        │   └── ToastContext.jsx
        ├── pages/
        │   ├── NotFoundPage.jsx
        │   ├── WelcomePage.jsx
        │   ├── admin/
        │   │   ├── AdminComplaintsPage.jsx
        │   │   ├── AdminDashboardPage.jsx
        │   │   ├── DepartmentsPage.jsx
        │   │   ├── ReportsPage.jsx
        │   │   └── WardsPage.jsx
        │   ├── auth/
        │   │   ├── AdminLoginPage.jsx
        │   │   ├── ForgotPasswordPage.jsx
        │   │   ├── LoginPage.jsx
        │   │   ├── OtpVerifyPage.jsx
        │   │   └── RegisterPage.jsx
        │   ├── citizen/
        │   │   ├── ChangePasswordPage.jsx
        │   │   ├── CitizenDashboardPage.jsx
        │   │   ├── ComplaintDetailsPage.jsx
        │   │   ├── FeedbackPage.jsx
        │   │   ├── MyComplaintsPage.jsx
        │   │   ├── NotificationsPage.jsx
        │   │   ├── ProfilePage.jsx
        │   │   ├── ReportComplaintPage.jsx
        │   │   ├── SettingsPage.jsx
        │   │   └── TrackComplaintPage.jsx
        │   ├── map/
        │   │   ├── AdminMapPage.jsx
        │   │   └── CitizenMapPage.jsx
        │   ├── public/
        │   │   ├── AboutPage.jsx
        │   │   ├── ContactPage.jsx
        │   │   └── HelpSupportPage.jsx
        │   └── superadmin/
        │       ├── PlatformSettingsPage.jsx
        │       ├── SuperAdminDashboardPage.jsx
        │       └── UsersManagementPage.jsx
        └── utils/
            ├── api.js
            └── constants.js
```

---

## Quick Start

1. **Ensure MongoDB is running** on `mongodb://127.0.0.1:27017/samasya_setu` (configured in `server/.env`).
2. **Start the Backend Server** (auto-seeds initial wards, departments, accounts & baseline complaints if DB is empty):
   ```powershell
   npm run dev:server
   ```
3. **Start the Frontend Dev Server**:
   ```powershell
   npm run dev:client
   ```
4. Open **`http://localhost:5173`** in your browser.

---

## Seeded Accounts (Development)

| Role | Email | Password |
| :--- | :--- | :--- |
| **Citizen** | `citizen@samasyasetu.in` | `Citizen@123` |
| **Admin** | `admin@samasyasetu.gov.in` | `Admin@123` |
| **Super Admin** | `superadmin@samasyasetu.gov.in` | `Admin@123` |
