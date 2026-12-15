# Authentication and Permission Model

## Roles

| Resource | Admin | Doctor | Healthcare worker | Lab staff | Patient |
|---|---|---|---|---|---|
| User management and facilities | Manage | — | — | — | — |
| System settings | View, edit | — | — | — | — |
| Audit logs | View, export | — | — | — | — |
| Patient records | Create, view, edit, deactivate | View | Create, view, edit, deactivate | Limited lab identity | Own record |
| ANC visits | View | View, create, edit | View, create, edit | Limited visit identity | Own visits |
| Sections A, B | View | View | Create, view, edit | — | Own read access where configured |
| Section C | View | Create, view, edit | View | — | Own read access |
| Sections D, E | View | Create, view, edit, endorse | View | — | Own read access |
| Annex A | View | View, edit | View, edit | — | Own read access |
| Annex B | View | View | View | Create, view, edit | Own read access |
| Annex C | View | View | Create, view, edit | — | Own read and edit |
| Reports | View, export, print | View, export, print | View, print | — | — |

Server endpoints apply the shared policy in `shared/permissions.ts`; React route checks are only a user-experience layer and are not an authorization boundary. Patient accounts are additionally restricted to the patient record linked to that account.

## Session controls

- Passwords are stored as bcrypt hashes and never returned by API responses.
- Access tokens are short-lived and held in memory; rotating refresh tokens are stored as hashes in the database and delivered using an HttpOnly, SameSite=Lax cookie.
- Login attempts are rate limited. New accounts and seeded role accounts must change their password before using other protected API routes.
- Server sessions expire after 15 minutes without authenticated activity. The client warns after 14 minutes and signs out after one additional minute without confirmation.
- Administrative user changes, facility/settings changes, sign-in/out, and audit-log reads/exports create server-side audit records.

## Phase 1 endpoint coverage

Authentication, user/facility management, settings, audit-log access, and patient record reads are connected to the Express API. Patient and visit creation/editing, lab workflows, notifications, and the remaining clinical data services are planned for later gated phases; the legacy browser storage services are not a production data store.
