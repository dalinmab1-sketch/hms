# Hospital Management System (HMS) — Full-Stack Clinical & Customer Portal

Built according to **HMS Requirements Specification v1.0** and **HMS REST API Documentation v1** (Group 4).

## What's Included
- **Public Hospital Website & Customer Portal (`/`)**: Specialist directory, transparent laboratory & inpatient ward tariffs, online patient registration/login (`PAT`), live outpatient queue tracker, verified lab report viewer, and itemized insurance-split invoices.
- **Role-Isolated Staff Workspaces (`/staff`)**: Dedicated operational views with full create/edit workflows for all 9 staff roles (`ADM`, `MGR`, `DOC`, `NUR`, `REC`, `PHA`, `LAB`, `CSH`, `ACC`).
- **End-to-End Clinical & Auto-Billing Ledger**:
  - Reception check-in issues live queue numbers.
  - Doctor OPD consultations record vitals, diagnoses, allergy-checked e-prescriptions, and lab orders, and auto-post consultation fees on close.
  - Lab verification auto-flags abnormal values and posts lab charges.
  - Pharmacy dispenses via **FEFO** (First-Expired, First-Out), blocks expired batches, and auto-bills medicines.
  - **Virtual Ward & Bed Digital Twin**: Interactive floor-by-floor bed telemetry for admissions and discharges with automatic room-charge billing.
  - Cashier POS supports idempotent payments (Cash, KHQR, Card, Bank Transfer) with automatic 70/30 insurance splitting.
- **Bilingual & Dual-Currency**: Instant **English / Khmer (ខ្មែរ)** and **USD ($) / KHR (៛)** switching.

## Deploying Updates to Existing AWS Server
1. Push this repository to GitHub (`git add . && git commit -m "Upgrade HMS" && git push origin main`).
2. On your AWS EC2 server, pull the changes, apply the non-destructive database migration, and rebuild:
   ```bash
   git pull origin main
   docker compose exec -T db psql -U ${POSTGRES_USER:-hms_user} -d ${POSTGRES_DB:-hms_db} < backend/db/migration_all.sql
   docker compose up -d --build backend frontend
   ```

## Demo Credentials (Password for all staff accounts: `Hms@2026`)
| Username | Role Code | Role Name |
| --- | --- | --- |
| `manager` | `MGR` | Hospital Owner / Manager |
| `admin` | `ADM` | System Administrator |
| `dr.sophea` | `DOC` | Doctor / Specialist |
| `nurse.lina` | `NUR` | Nurse |
| `reception` | `REC` | Receptionist |
| `pharmacist` | `PHA` | Pharmacist |
| `labtech` | `LAB` | Lab Technician |
| `cashier` | `CSH` | Cashier |
| `accountant` | `ACC` | Accountant |
