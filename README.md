# ANC-Track: Antenatal Health Examination System

A comprehensive digital health record system that digitizes the Philippine **Antenatal Health Examination Form (v.1.2024)** as a role-based electronic health record (EHR).

## 🏥 Features

### Core Modules
- **Patient Registration** - Complete demographic data (Page 1 of form)
- **Section A: OB-Gyne History** - Pregnancy test, blood typing, menstrual/gynecologic/obstetric history, immunization, sexual/contraceptive history
- **Ancillary History** - Personal/social, family history, past medical history with sensitive field protection
- **ANC Visit Engine** - 8 scheduled visits with AOG tracking, auto-computed EDD, timeline view
- **Section B.1-4** - Vitals, Anthropometrics, OB Warning Signs, Review of Systems
- **Section C** - Abdominal Exam & Physical Exam (Doctor only)
- **Section D & E** - Diagnosis/Risk Classification & Plans/Referrals (Doctor only)
- **Annex A** - Recommended Plans & Targeted Screening Rules Engine
- **Annex B** - Lab Flow Sheet with 8-visit grid
- **Annex C** - Birth Plan with Conforme

### Role-Based Access Control (RBAC)
| Role | Permissions |
|------|-------------|
| **Admin** | Full system access, user management, audit logs, settings |
| **Doctor** | Clinical sections (C, D, E), endorsements, high-risk alerts |
| **Healthcare Worker** | Patient registration, Sections A & B, visit creation |
| **Lab Staff** | Annex B Lab Flow Sheet only |
| **Patient** | Self-service portal (own data only) |

### Key Features
- ✅ Audit logging for all actions (create, read, update, delete, print)
- ✅ Email-based password recovery with expiring, single-use reset links
- ✅ Digital signatures for HCW "Seen by" and Doctor "Endorsed by"
- ✅ Auto-save drafts with optimistic locking
- ✅ Risk factor flagging and targeted screening suggestions
- ✅ Vital signs validation with color-coded abnormal values
- ✅ Fundic height tracking with reference bands
- ✅ Responsive design for tablets/phones
- ✅ WCAG AA accessible
- ✅ Philippine Data Privacy Act (RA 10173) compliant

## 🚀 Quick Start

### Prerequisites
- Node.js 20+
- npm 9+

### Installation

1. Install Node.js 20+ and npm.
2. From `anc-track`, run `npm ci`.
3. Copy `.env.example` to `.env`. Set a unique `JWT_ACCESS_SECRET` with at least 32 characters and replace all five `SEED_*_PASSWORD` placeholders with distinct passwords (at least 12 characters, including uppercase, lowercase, a number, and a symbol). The variable names are not the passwords.
4. To enable password recovery, configure `PUBLIC_APP_URL` and the SMTP settings (`SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_FROM`, and, when required by your provider, `SMTP_USER` and `SMTP_PASSWORD`). Never commit real mail credentials.
5. Apply the checked-in SQLite migration and seed the development database:

   ```powershell
   npm run db:migrate
   npm run seed
   ```

5. Start the Vite client and Express API with `npm run dev`. The client runs at `http://localhost:5173`; the API listens on `http://127.0.0.1:3001`.

The default database URL is `file:./dev.db` (stored under `prisma/`). Keep `.env` and database files out of source control. Use distinct secrets and secure cookies for any non-local deployment.

### Development Role Accounts

| Role | Seeded email | Password setting in `.env` |
|------|--------------|------------------|
| Admin | admin@anc-track.local | `SEED_ADMIN_PASSWORD` |
| Doctor | doctor@anc-track.local | `SEED_DOCTOR_PASSWORD` |
| Healthcare Worker | healthworker@anc-track.local | `SEED_HCW_PASSWORD` |
| Lab Staff | lab@anc-track.local | `SEED_LAB_PASSWORD` |
| Patient | patient@anc-track.local | `SEED_PATIENT_PASSWORD` |

Use the actual value assigned to the listed setting when signing in; for example, the Admin password is the value to the right of `SEED_ADMIN_PASSWORD=` in `.env`, not the text `SEED_ADMIN_PASSWORD`. The example values in `.env.example` are intentionally rejected until replaced. The seed command hashes the configured passwords and marks each account for a password change at first sign-in. Seed users and three sample patient records are created only by `npm run seed`; no browser-side demo accounts are created.

## 📁 Project Structure

```
src/
├── components/
│   ├── ui/           # Reusable UI components (shadcn/ui style)
│   ├── forms/        # Form-specific components
│   ├── layout/       # Header, Layout, ProtectedRoute
│   └── charts/       # Chart components (Recharts)
├── pages/
│   ├── auth/         # Login page
│   ├── dashboard/    # Role-specific dashboards
│   ├── patients/     # Patient management
│   ├── visits/       # ANC visits & clinical sections
│   └── settings/     # Admin settings
├── services/
│   ├── api.ts        # Clinical services (migration in progress)
│   └── serverApi.ts  # Authenticated HTTP client
├── store/
│   └── authStore.ts  # In-memory authenticated user state
├── hooks/            # Custom React hooks
├── lib/
│   ├── utils.ts      # Utility functions
│   └── queryClient.ts # TanStack Query config
├── types/
│   └── index.ts      # TypeScript type definitions
└── constants/
    └── index.ts      # UI configuration
server/
└── src/              # Express API, authentication, RBAC, routes
shared/
└── permissions.ts    # Shared frontend/server permission policy
prisma/               # SQLite schema, migrations, and seed script
```

## 🔧 Tech Stack

- **Frontend**: React + TypeScript + Vite
- **API**: Express + TypeScript
- **Database**: Prisma + SQLite
- **Routing**: React Router (protected routes)
- **Styling**: Tailwind CSS + shadcn/ui components
- **Forms**: React Hook Form + Zod validation
- **State**: Zustand (auth) + TanStack Query (server state)
- **Charts**: Recharts
- **Authentication**: bcrypt, short-lived JWT access tokens, rotating HttpOnly refresh sessions

## 📋 Test Checklist

### Authentication & RBAC
- [ ] Sign in with each seeded role account and change its initial password
- [ ] Verify role-based redirects to correct dashboard
- [ ] Request a password reset and confirm the email link expires and can only be used once
- [ ] Test ProtectedRoute blocks unauthorized access
- [ ] Verify component-level permission guards
- [ ] Test server-side authorization and patient ownership checks
- [ ] Test idle warning at 14 minutes and sign-out at 15 minutes

### Patient Registration
- [ ] Create new patient with all required fields
- [ ] Verify PhilHealth ID format validation
- [ ] Test spouse/partner/guardian section
- [ ] Verify consent checkbox required
- [ ] Edit existing patient

### ANC Visit Engine
- [ ] Create Visit 1-8 for a patient
- [ ] Verify AOG auto-computed from LMP
- [ ] Verify EDD computed via Naegele's rule
- [ ] Test visit timeline (done/upcoming/overdue)
- [ ] Verify visit status flags (early/on-time/late)

### Section B (Vitals & Anthropometrics)
- [ ] Enter vital signs - verify abnormal highlighting
- [ ] Test BMI calculation and category
- [ ] Verify gestational weight gain tracking
- [ ] Check recommended weight gain by BMI
- [ ] Test OB Warning Signs - verify alert on ANY positive
- [ ] Complete Review of Systems

### Section C (Doctor Only)
- [ ] Verify only Doctor/Admin can edit
- [ ] Enter fundic height - check reference band
- [ ] Enter FHT - validate 110-160 range
- [ ] Complete Leopold's maneuvers
- [ ] Other Physical Exam sections

### Section D & E (Doctor Only)
- [ ] Test High Risk auto-suggestion
- [ ] Verify Doctor can override risk
- [ ] Add plans/referrals
- [ ] Capture HCW "Seen by" signature
- [ ] Capture Doctor "Endorsed by" signature with license/PTR

### Annex A - Screening Rules
- [ ] View suggested screenings for patient
- [ ] Accept/dismiss suggestions
- [ ] Admin: Create/edit screening rules (JSON)
- [ ] Verify rule triggers (risk factor, ROS, PE, etc.)

### Annex B - Lab Flow Sheet
- [ ] Verify 8-visit grid with required/shaded cells
- [ ] Enter lab results for multiple visits
- [ ] Test abnormal value flagging
- [ ] Attach PDF/image files

### Annex C - Birth Plan
- [ ] Patient: Complete all acknowledgments
- [ ] Enter birth details & support system
- [ ] Add blood donors
- [ ] Capture Conforme signature

### Audit & Security
- [ ] Verify audit log entries for all actions
- [ ] Export audit logs to CSV
- [ ] Test data privacy - sensitive fields masked for patient
- [ ] Verify no PHI in URLs/logs

### Responsive & Accessibility
- [ ] Test on mobile (375px), tablet (768px), desktop (1920px)
- [ ] Keyboard navigation
- [ ] Screen reader labels
- [ ] Color contrast ratios

## API and permissions

The Express API currently provides login/refresh/logout, password recovery, forced password changes, user and facility administration, settings, audit-log queries/exports, and patient record reads. Clinical data CRUD is being moved from browser storage in subsequent gated phases. See [PERMISSIONS.md](./PERMISSIONS.md) for role boundaries and current coverage.

Useful commands: `npm run typecheck`, `npm run lint`, `npm test`, `npm run build`, `npm run db:migrate`, and `npm run seed`.

## 📦 Build for Production

```bash
npm run build
```

Output in `dist/` folder - deploy to any static hosting.

## 📄 License

Proprietary - Philippine Department of Health ANC-Track System

## 🤝 Contributing

1. Follow existing code patterns
2. Maintain TypeScript strict mode
3. Add tests for new features
4. Update documentation

## 📞 Support

For technical issues: anc-track-support@doh.gov.ph
For clinical questions: anc-clinical@doh.gov.ph