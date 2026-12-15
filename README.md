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
- Node.js 18+
- npm 9+

### Installation

```bash
# Navigate to project directory
cd anc-track

# Install dependencies
npm install

# Start development server
npm run dev
```

The app will be available at `http://localhost:5173`

### Demo Accounts

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@anc-track.gov.ph | password123 |
| Doctor | doctor@anc-track.gov.ph | password123 |
| Healthcare Worker | nurse@anc-track.gov.ph | password123 |
| Lab Staff | lab@anc-track.gov.ph | password123 |
| Patient | patient@anc-track.gov.ph | password123 |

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
│   └── api.ts        # Mock API layer (localStorage)
├── store/
│   └── authStore.ts  # Zustand auth state
├── hooks/            # Custom React hooks
├── lib/
│   ├── utils.ts      # Utility functions
│   └── queryClient.ts # TanStack Query config
├── types/
│   └── index.ts      # TypeScript type definitions
└── constants/
    └── index.ts      # Configuration & permission matrix
```

## 🔧 Tech Stack

- **Frontend**: React 18 + TypeScript + Vite
- **Routing**: React Router v6 (protected routes)
- **Styling**: Tailwind CSS + shadcn/ui components
- **Forms**: React Hook Form + Zod validation
- **State**: Zustand (auth) + TanStack Query (server state)
- **Charts**: Recharts
- **Mock Backend**: localStorage + service layer

## 📋 Test Checklist

### Authentication & RBAC
- [ ] Login with all 5 demo accounts
- [ ] Verify role-based redirects to correct dashboard
- [ ] Test ProtectedRoute blocks unauthorized access
- [ ] Verify component-level permission guards
- [ ] Test session timeout (30 min)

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

## 🔄 Backend Integration

The mock API layer in `src/services/api.ts` can be replaced with a real backend:

```typescript
// Replace localStorage calls with HTTP requests
// Example:
const API_BASE = '/api/v1';

export const patientService = {
  async getAll(params) {
    const response = await fetch(`${API_BASE}/patients?${new URLSearchParams(params)}`);
    return response.json();
  },
  // ...
};
```

### Required Backend Endpoints
- `POST /auth/login` - JWT authentication
- `GET /patients` - Paginated patient list
- `POST /patients` - Create patient
- `GET /patients/:id` - Patient detail
- `PUT /patients/:id` - Update patient
- `GET /patients/:id/visits` - Patient visits
- `POST /visits` - Create visit
- `PUT /visits/:id` - Update visit
- `GET /labs` - Lab results
- `POST /labs` - Create lab result
- `GET /audit-logs` - Audit logs
- `GET /screening-rules` - Screening rules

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