---
source_type: prd-techspec
source_format: docx (extracted to text)
original_file: 2026-05-18-fms-prd-techspec-v1.0.docx
provided_by: user
captured: 2026-05-18
status: reference
note: "İstifadəçi tərəfindən verilən rəsmi PRD + Technical Spec sənədi v1.0.0. .docx-dan mətn çıxarılıb (cədvəllər sətir-sətir göründüyü üçün format itib, məzmun tam). Orijinal binar fayl yanında saxlanılır."
---

# Farm Management System — PRD & Technical Specification v1.0.0

> İstifadəçi tərəfindən verilən rəsmi sənəd. Mətn `.docx`-dan çıxarılıb, cədvəllər orijinal formatda deyil. Orijinal binar: `2026-05-18-fms-prd-techspec-v1.0.docx`.

```
FARM MANAGEMENT SYSTEM
Product Requirements Document & Technical Specification
Version: 1.0.0
Date: May 2026
Status: Draft
Users: 10+ team members
```

## PART 1 — PRODUCT REQUIREMENTS DOCUMENT (PRD)

### 1. Executive Summary

The Farm Management System (FMS) is a comprehensive web-based platform designed to digitize and streamline all operational aspects of a mid-to-large scale agricultural business. The system covers orchard and vineyard management, warehouse inventory (dry storage and cold storage), post-harvest equipment workflows (box-making machine and sorting machine), workforce management, and financial tracking.

The platform is built for a team of 10+ users with different roles and access levels, enabling real-time visibility into farm operations, resource utilization, and financial performance.

### 2. Business Context & Goals

**2.1 Business Background** — The farm operates:
- Orchards: Apple, Peach, Pomegranate and other fruit trees
- Vineyards: Grape cultivation
- Two warehouse types: General (dry) storage and Cold storage
- Post-harvest equipment: Box-making machine and Sorting/grading machine
- A workforce of 10+ employees across different roles

**2.2 Business Goals**
- Replace manual/paper-based record keeping with a centralized digital system
- Provide real-time inventory visibility across all storage locations
- Track yield, quality, and losses from harvest through to dispatch
- Manage labor costs and worker productivity
- Generate financial reports and profitability analysis by crop and season
- Track equipment usage and material consumption

**2.3 Success Metrics**

| Metric | Target |
|---|---|
| Inventory accuracy | >98% match between system and physical stock |
| Data entry time | Reduce by 70% vs. paper-based process |
| Report generation | Real-time, under 5 seconds |
| User adoption | 100% of 10+ staff actively using system within 3 months |
| Downtime | System availability >99.5% |

### 3. Stakeholders & User Roles

| Role | Description | Access Level |
|---|---|---|
| Admin / Owner | Full system access, financial data, user management | Full |
| Farm Manager | Operations, all modules except user management | High |
| Warehouse Manager | Inventory and warehouse modules only | Medium |
| Accountant | Finance module, read-only on other modules | Limited |
| Field Supervisor | Orchard/Vineyard data entry, worker attendance | Limited |
| Worker | View own attendance and tasks only | Minimal |

### 4. Modules & Functional Requirements

#### 4.1 Module 1: Orchard & Vineyard Management

Manages all plant assets — fruit trees and grape vines — from planting through to harvest.

**Screens**:
- **Plant Registry** — master list of all plant assets.
  - Fields: Plant ID (auto), Plant type (Apple/Peach/Pomegranate/Grape/Other), Variety, Plot/section, Row & position, Year planted, Status (Active/Removed/Diseased), Notes.
  - Actions: Add/bulk CSV import, Edit, Mark removed/diseased, Filter, Export PDF/Excel.
- **Plot / Section Map** — visual farm layout.
  - Fields: Plot name/code, Area (ha/dunam), Crop type, Year established, Irrigation type (drip/sprinkler/flood).
  - Actions: Create/edit plots, Assign plants, View plant count.
- **Harvest Records** — log each harvest event per plant type/plot.
  - Fields: Harvest ID, Date, Plot, Crop, Gross weight (kg), Net weight after sorting (kg), Grade A/B/C quantities, Waste/rejects (kg), Worker count, Notes.
  - Actions: Create record, Link to warehouse receipt (auto stock entry), View history, Yield vs. previous seasons.
- **Treatment & Care Log** — track agrochemical applications and maintenance.
  - Fields: Date, Plot/plant, Treatment type (fertilizer/pesticide/pruning/irrigation), Product name & quantity, Applied by, Next scheduled.
  - Actions: Log treatment, Set reminder, View history per plot.

#### 4.2 Module 2: Warehouse Management

Two distinct warehouses, each with own inventory, temperature requirements (cold), and stock movement records.
- Warehouse A — General/Dry: packaging materials, boxes, equipment supplies, chemicals.
- Warehouse B — Cold Storage: harvested fruit awaiting dispatch/processing.

**Screens**:
- **Warehouse Dashboard** — overview: total items, cold storage temp, near-expiry/low-stock, recent movements.
- **Inventory List** — per item: Item ID, Name, Category (Raw fruit/Packaging/Chemical/Equipment part/Other), Unit (kg/box/pcs/litre), Current quantity, Min threshold, Shelf location, Last updated. Actions: Add/Edit/Adjust (with reason), Movement history, Filter, Export.
- **Stock-In (Receipt)** — Receipt ID, Date & time, Warehouse destination, Source (harvest/external supplier/transfer), Line items, Received by, Notes/reference. Auto-updates inventory.
- **Stock-Out (Dispatch)** — Dispatch ID, Date, Warehouse source, Destination (customer/internal/processing), Line items, Dispatched by, Notes. Auto-deducts.
- **Warehouse Transfer** — From/To warehouse, Items & quantities, Date, Reason.
- **Cold Storage Log** — Date & time, Temperature (C), Humidity (%), Logged by, Notes. Manual entry (or future IoT). View chart, set alert thresholds.

#### 4.3 Module 3: Equipment Management

Two post-harvest machines whose inputs/outputs are tracked:
- **Box-Making Machine**: raw cardboard → finished boxes.
- **Sorting/Grading Machine**: mixed fruit → graded (A/B/C/Reject).

**Screens**:
- **Equipment List** — Registry: ID, Name, Type, Serial, Purchase date, Status (Operational/Maintenance/Out of Service), Last/next maintenance.
- **Box-Making — Production Log** — Run ID, Date & time, Raw material (kg or sheets), Boxes produced, Box size/type, Operator, Waste, Notes. Auto-deducts cardboard, auto-adds boxes to General Warehouse.
- **Sorting Machine — Sorting Log** — Run ID, Date & time, Fruit type, Input weight (kg), Output Grade A/B/C (kg), Rejects (kg), Operator, Notes. Auto-deducts unsorted, adds graded batches. Tracks sorting efficiency & loss (input vs. output).
- **Maintenance Records** — ID, Equipment, Date, Type (Scheduled/Emergency), Description, Cost, Technician, Next service due.

#### 4.4 Module 4: Worker & HR Management

Permanent staff, seasonal workers, supervisors; attendance, tasks, payroll.

**Screens**:
- **Worker Directory** — Worker ID, Full name, Phone, Role, Employment type (Full-time/Seasonal/Contract), Start date, Daily/hourly rate, Bank/payment details, Status, Notes.
- **Daily Attendance** — Date, Worker, Check-in, Check-out, Total hours, Task/location (plot or department), Notes (late/early/overtime). Bulk + individual entry, calendar view per worker.
- **Payroll** — Pay period (weekly/bi-weekly/monthly), Auto: hours × rate per worker, Deductions (advances/fines), Bonuses, Net pay. Generate summary, mark paid, print/export.
- **Task Assignment** — Task ID, Date, Description, Assigned to (individual or group), Location (plot/warehouse), Status (Pending/In Progress/Done), Notes.

#### 4.5 Module 5: Finance & Cost Tracking

Tracks income/expenses; P&L by crop, season, department.

**Screens**:
- **Expense Log** — Expense ID, Date, Category (Labor/Chemicals/Fuel/Maintenance/Packaging/Other), Sub-category, Amount (AZN), Vendor, Related module (link), Payment method (cash/bank transfer), Receipt reference, Notes.
- **Revenue Log** — Sale ID, Date, Customer, Product (crop type, grade), Quantity (kg/boxes), Unit price (AZN/kg), Total, Payment status (Paid/Pending/Partial), Payment method, Notes.
- **Financial Dashboard** — Total revenue (season/year), Total expenses, Net P&L, Revenue by crop (chart), Expense breakdown by category (chart), Monthly trend. Filters: date range, crop type.
- **Profit by Crop Report** — Revenue per crop, Direct costs (labor hours × rate, chemicals on that plot, packaging used), Gross margin per crop.
- **Budget Planning** — Season/year, Category, Budgeted amount, Actual spent (auto from expense log), Variance.

## PART 2 — TECHNICAL SPECIFICATION

### 5. System Architecture

**5.1 Overview** — three-tier web architecture:
- Frontend (Client) — React.js SPA in browser.
- Backend (API) — REST API server (Node.js or Python/FastAPI — to be decided).
- Database — PostgreSQL.

All three tiers deployed as separate services, communicating over HTTPS. Frontend → Backend API → PostgreSQL.

**5.2 Technology Stack**

| Layer | Technology | Rationale |
|---|---|---|
| Frontend | React.js + TypeScript | Component-based UI, strong ecosystem, type safety |
| UI Library | Tailwind CSS + shadcn/ui | Rapid development, consistent design system |
| State Management | React Query + Zustand | Server state caching, simple client state |
| Backend | Nest.js | Decision pending — both are strong choices |
| Database | PostgreSQL 16 | Relational, ACID-compliant, strong for reporting |
| ORM | TypeORM | Type-safe DB access, migrations |
| Authentication | JWT + bcrypt | Stateless auth, role-based access control |
| File Storage | Local filesystem or S3-compatible | For document/receipt uploads |
| Deployment | Docker + Docker Compose | Portable, reproducible environment |

**5.3 Deployment Architecture**
- All services in Docker containers.
- Docker Compose manages local dev and simple production.
- Nginx as reverse proxy, serves frontend static files and proxies API.
- PostgreSQL in own container with persistent volume.
- Env vars manage secrets (never committed).

### 6. Database Schema

**6.1 Design Principles**
- All tables: `id` (UUID PK), `created_at`, `updated_at`.
- Soft deletes: `deleted_at` (NULL = active).
- Monetary values: INTEGER (qepik) to avoid float errors.
- Weights: INTEGER grams for precision.

**6.2 Core Tables**

**users**: id (UUID PK), name VARCHAR(255), email VARCHAR(255) unique, password_hash VARCHAR(255) bcrypt, role ENUM (admin/manager/warehouse/accountant/supervisor/worker), is_active BOOLEAN default true, created_at TIMESTAMPTZ, updated_at TIMESTAMPTZ.

**plots**: id UUID PK, name VARCHAR(100), area_m2 INTEGER, crop_type VARCHAR(50) (apple/peach/pomegranate/grape/other), irrigation_type VARCHAR(50) (drip/sprinkler/flood), year_established INTEGER, notes TEXT.

**plants**: id UUID PK, plot_id UUID FK→plots.id, plant_type VARCHAR(50), variety VARCHAR(100), row_number INTEGER, position_number INTEGER, year_planted INTEGER, status ENUM (active/removed/diseased), notes TEXT.

**harvests**: id UUID PK, plot_id UUID FK, harvest_date DATE, crop_type VARCHAR(50), gross_weight_g INTEGER, net_weight_g INTEGER, grade_a_g INTEGER, grade_b_g INTEGER, grade_c_g INTEGER, waste_g INTEGER, worker_count INTEGER, notes TEXT, logged_by UUID FK→users.id.

**warehouses**: id UUID PK, name VARCHAR(100), type ENUM (general/cold), location_description TEXT.

**inventory_items**: id UUID PK, warehouse_id UUID FK, name VARCHAR(255), category VARCHAR(100) (raw_fruit/packaging/chemical/equipment_part/other), unit VARCHAR(50) (kg/box/pcs/litre), quantity NUMERIC(12,3), min_threshold NUMERIC(12,3), shelf_location VARCHAR(100), notes TEXT.

**stock_movements**: id UUID PK, item_id UUID FK, movement_type ENUM (stock_in/stock_out/transfer/adjustment), quantity NUMERIC(12,3) (+ in / − out), from_warehouse_id UUID FK nullable, to_warehouse_id UUID FK nullable, reference_type VARCHAR(50) (harvest/dispatch/production_run/manual), reference_id UUID, notes TEXT, performed_by UUID FK→users.id, moved_at TIMESTAMPTZ.

**workers**: id UUID PK, user_id UUID FK→users.id (nullable if no system login), name VARCHAR(255), phone VARCHAR(50), role_title VARCHAR(100), employment_type ENUM (full_time/seasonal/contract), start_date DATE, daily_rate_qepik INTEGER (1 AZN = 100 qepik), hourly_rate_qepik INTEGER, is_active BOOLEAN, notes TEXT.

**attendance**: id UUID PK, worker_id UUID FK, work_date DATE, check_in TIME, check_out TIME, hours_worked NUMERIC(4,2), task_description VARCHAR(255), plot_id UUID FK nullable, notes TEXT, logged_by UUID FK→users.id.

**equipment**: id UUID PK, name VARCHAR(255), type ENUM (box_maker/sorter/tractor/other), serial_number VARCHAR(100), purchase_date DATE, status ENUM (operational/maintenance/out_of_service), last_maintenance_date DATE, next_maintenance_date DATE, notes TEXT.

**box_production_runs**: id UUID PK, equipment_id UUID FK, run_date TIMESTAMPTZ, cardboard_used_g INTEGER, boxes_produced INTEGER, box_type VARCHAR(100), waste_g INTEGER, operator_id UUID FK→workers.id, notes TEXT.

**sorting_runs**: id UUID PK, equipment_id UUID FK, run_date TIMESTAMPTZ, crop_type VARCHAR(50), input_weight_g INTEGER, grade_a_g INTEGER, grade_b_g INTEGER, grade_c_g INTEGER, rejects_g INTEGER, operator_id UUID FK→workers.id, notes TEXT.

**expenses**: id UUID PK, expense_date DATE, category VARCHAR(100) (labor/chemicals/fuel/maintenance/packaging/other), sub_category VARCHAR(100), amount_qepik INTEGER, vendor VARCHAR(255), payment_method ENUM (cash/bank_transfer), reference_type VARCHAR(50) (payroll/maintenance/purchase/other), reference_id UUID, receipt_url VARCHAR(500), notes TEXT, logged_by UUID FK→users.id.

**sales**: id UUID PK, sale_date DATE, customer_name VARCHAR(255), crop_type VARCHAR(50), grade VARCHAR(10) (A/B/C/mixed), quantity_g INTEGER, unit_price_qepik INTEGER (per kg), total_amount_qepik INTEGER, payment_status ENUM (paid/pending/partial), payment_method ENUM (cash/bank_transfer), notes TEXT, logged_by UUID FK→users.id.

### 7. API Design

**7.1 Conventions**
- Base URL: `/api/v1/`
- JSON requests/responses.
- Auth: Bearer JWT in Authorization header.
- Dates: ISO 8601.
- Pagination: `?page=1&limit=20` on all list endpoints.
- Filtering: query params, e.g. `?crop_type=apple&date_from=2026-01-01`.
- Errors: `{ error: string, details?: object }`.

**7.2 Endpoints** (selected)

Auth: `POST /auth/login`, `POST /auth/logout`, `GET /auth/me`, `PUT /auth/password`.

Plots & Plants: `GET/POST /plots`, `GET/PUT /plots/:id`, `GET /plots/:id/plants`, `GET/POST /plants`, `PUT /plants/:id`, `POST /plants/import`.

Harvests: `GET/POST /harvests`, `GET/PUT /harvests/:id`, `GET /harvests/summary`.

Warehouse & Inventory: `GET /warehouses`, `GET /warehouses/:id/inventory`, `POST /inventory`, `PUT /inventory/:id`, `GET /inventory/:id/movements`, `POST /stock/in`, `POST /stock/out`, `POST /stock/transfer`, `POST /stock/adjust`, `GET /stock/low`.

Equipment & Production: `GET/POST /equipment`, `PUT /equipment/:id`, `GET/POST /box-runs`, `GET/POST /sorting-runs`, `GET/POST /maintenance`.

Workers & Attendance: `GET/POST /workers`, `PUT /workers/:id`, `GET/POST /attendance`, `POST /attendance/bulk`, `GET /payroll`, `POST /tasks`, `PUT /tasks/:id`.

Finance: `GET/POST /expenses`, `PUT /expenses/:id`, `GET/POST /sales`, `GET /finance/dashboard`, `GET /finance/by-crop`, `GET /finance/budget`.

### 8. Security & Access Control

**8.1 Authentication**
- JWT tokens, 8-hour expiry.
- Refresh token (30-day) in httpOnly cookie.
- All endpoints (except `/auth/login`) require valid JWT.
- bcrypt cost factor ≥12.

**8.2 RBAC matrix**

| Module | Admin | Manager | Warehouse | Accountant | Supervisor | Worker |
|---|---|---|---|---|---|---|
| Users | Full | Read | - | - | - | - |
| Orchards | Full | Full | Read | Read | Full | Read |
| Warehouse | Full | Full | Full | - | Read | - |
| Equipment | Full | Full | Read | Read | Read | - |
| Workers/HR | Full | Full | - | Read | Create | Own |
| Finance | Full | Read | - | Full | - | - |

### 9. Non-Functional Requirements

**9.1 Performance**: list pages <2s with up to 10K records; dashboard <3s; APIs <500ms p95; 20+ concurrent users without degradation.

**9.2 Data Integrity**: atomic stock-movement transactions; stock cannot go below 0 (API + DB); financial amounts as INTEGER qepik; full audit trail (user, timestamp, changed values).

**9.3 Availability & Backup**: uptime 99.5% during 07:00-20:00; automated daily PostgreSQL backups (30-day retention); restoration tested quarterly.

**9.4 Usability**: responsive desktop/tablet (primary), mobile (secondary); critical workflows ≤3 clicks; Azerbaijani + English; graceful offline error messages.

### 10. Development Phases

| Phase | Scope | Duration |
|---|---|---|
| Phase 1 — Foundation | Auth, User management, DB setup, scaffolding | 2 weeks |
| Phase 2 — Orchards | Plot, Plant, Harvest, Treatment | 3 weeks |
| Phase 3 — Warehouse | Inventory, Stock movements, Cold storage log | 3 weeks |
| Phase 4 — Equipment | Box machine, Sorting machine, Maintenance | 2 weeks |
| Phase 5 — HR | Workers, Attendance, Payroll, Tasks | 2 weeks |
| Phase 6 — Finance | Expenses, Sales, Dashboard, Reports | 3 weeks |
| Phase 7 — QA & Polish | Testing, bug fixes, UI polish, deployment | 2 weeks |

### 11. Open Decisions

| Decision | Options | Recommendation |
|---|---|---|
| Backend language | Nest.js (fastify) | Node.js if team knows JS |
| ORM | TypeORM | TypeORM |
| Frontend routing | React Router vs TanStack Router | TanStack Router for better TS support |
| Deployment target | VPS (Hetzner/DigitalOcean) vs On-premise | VPS for reliability and backup ease |
| IoT integration | Manual temperature entry vs sensor API | Start manual, plan API hooks for future |

— End of Document, Farm Management System v1.0.0 —
