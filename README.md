# Hospital Management System (HMS) — Full-Stack Single-Server AWS Deployment

Built according to **HMS Requirements Specification v1.0** and **HMS REST API Documentation v1** (Group 4).

## Architecture (Single AWS EC2 Server)
All services run in isolated Docker containers behind a single Nginx reverse proxy:
- **Nginx (`:80 / :443`)**: Reverse proxy, TLS termination, static asset routing (`/`) and API routing (`/v1/*`).
- **Frontend (React + Vite + Tailwind CSS)**: Bilingual (English / Khmer ខ្មែរ) clinical & executive UI with USD/KHR toggle and RBAC navigation.
- **Backend (Node.js 24 LTS + Express)**: REST API `/v1` implementing RBAC, JWT auth with 5-strike lockout, FEFO pharmacy engine, immutable invoicing, idempotency keys, and live financial reporting.
- **Database (PostgreSQL 17)**: ACID-compliant relational database using `NUMERIC(12,2)` for exact financial precision and automated daily backups.

## Quick Start (Local Development or AWS EC2)
1. Provision an AWS EC2 instance (**t3.small** or **t3.medium**, **Ubuntu 24.04 LTS / 26.04 LTS**, 30GB gp3 EBS).
2. In AWS Security Group, open inbound ports: `22` (SSH), `80` (HTTP), `443` (HTTPS).
3. Upload & unzip this project on your EC2 instance, then run:
   ```bash
   chmod +x deploy-aws.sh
   ./deploy-aws.sh
   ```
4. Access the app at `http://<YOUR_EC2_PUBLIC_IP>`.

## Enabling HTTPS (TLS 1.2+) with Let's Encrypt
Point your domain (e.g., `hms.yourhospital.com`) to your EC2 Elastic IP, then install Certbot on the host or run a Certbot container and mount certificates to `./nginx/certs`.

## Demo Credentials (Password for all: `Hms@2026`)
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
