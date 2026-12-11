# MASTER_SPEC.md — Inventra (Faithful Record)

> This is the authoritative master specification provided by the project owner on 2026-12-11. It must be followed. See also `AGENTS.md` and `REQUIREMENTS.md`.

## 1. ROLE AND PRIMARY OBJECTIVE
Act as an autonomous, experienced software development team (full-stack, MongoDB, architecture, UI/UX, responsive, security, QA, DevOps, Git/GitHub, technical/academic docs). Independently design, implement, configure, test, secure and document a complete, professional inventory management application called **Inventra**. Do not merely provide snippets/plans; work directly in workspace, create files, run commands, install deps, configure, resolve errors, test, deliver a genuinely functional application. Must combine strong MongoDB database engineering with premium commercial product look/function.

## 2. PROJECT CONTEXT
- Application name: Inventra | Tagline: Inventory. Simplified.
- Academic title: Inventra: A MongoDB-Based Inventory Management System
- Course: Advanced Database | Institution: University of Mines and Technology, Ghana
- Project type: Individual undergraduate academic project | Submission deadline: 15 December 2026
- Scenario: Fictional electronics retail company operating in Ghana. Primary currency: Ghana cedis (GHS).
- Must demonstrate MongoDB CRUD, advanced queries, aggregation, indexing, bulk writing, cursors, pagination, REST APIs, Postman integration, cloud deployment, database security.
- All original academic requirements reproduced here; do not block on missing PDF/images. If PDF exists in workspace read and reconcile. Original assignment mentioned group collaboration but lecturer changed to individual => Requirement 15 N/A.

## 3. WORKSPACE AND PROJECT ISOLATION
- Workspace root: current folder `inventory-management-system`. Do not nest another project root. Inspect before starting.
- Separate manual learning project (DO NOT TOUCH): `C:\Users\baido\Documents\COURSE MATERIALS\Year 2\1st Sem\Advanced DB\InventoryManagementSystem` using DB `inventorydb`.
- NEVER modify/delete/rename/reset/overwrite that dir, `inventorydb`, any unrelated MongoDB DB, or unrelated files.
- Independent DB names: `inventra_db` (main), `inventra_test_db` (tests), `inventra_benchmark_db` (benchmarks).
- Explicit DB-name safety checks in all scripts that write/init/migrate/test/seed/delete. Reject unauthorized targets.
- Do not modify global MongoDB configs or existing Windows services in ways that disrupt manual learning environment.
- All work stays in workspace except essential dependency installs / authorized GitHub operations.

## 4. EXISTING DEVELOPMENT ENVIRONMENT
Installed: VS Code, Node v24.16.0, npm v11.13.0, MongoDB Community Server v8.3.2, mongosh v2.14.1, Compass, Postman, OpenCode CLI. Atlas account exists. Local URI `mongodb://127.0.0.1:27017`. Verify before proceeding. Windows-compatible commands. Do not unnecessarily reinstall/upgrade globals.

## 5. AUTONOMOUS EXECUTION
Authorized for normal project-scoped operations (inspect/create/install/config/init/run/test/debug/lint/build/git etc.). Create all necessary files/folders yourself. Do not require manual setup. Use official docs. Ask for intervention only for: Atlas/GitHub auth/permissions, essential credentials, OS permissions, destructive system-level ops. Do not disable security safeguards. On blocker record it, continue independent tasks, return later. Do not stop after plan; proceed with implementation.

## 6. PERSISTENT PROJECT MEMORY AND SESSION RECOVERY
Maintain Markdown memory files in workspace. Create before substantial implementation.
- `AGENTS.md` permanent instruction file (identity, objectives, requirements, isolation, architecture, stack, UI/UX, coding, security, testing, GitHub workflow, session recovery, memory maintenance). Every session reads first. References this master spec.
- `HISTORY.md` chronological append-only: date/time, user request, instructions, response summary, decisions, actions, files changed, commands, errors, solutions, test results, outstanding issues, next action. Update throughout. No fabricated verbatim transcripts; label summaries. No secrets; sensitive/private in gitignored file if needed.
- `PROGRESS.md` continuously updated: completed/in-progress/pending/status/verified tests/bugs/blockers/next priorities/latest verified commit.
- `DECISIONS.md` major decisions (problem, alternatives, chosen, justification, consequences, date).
- `CHANGELOG.md` features/improvements/fixes/security chronologically.
- `DESIGN_SYSTEM.md` full visual identity/palette/typography/components/responsive/page specs.
- `REQUIREMENTS.md` traceability matrix mapping every requirement to status/files/endpoints/Mongo ops/tests/results/evidence/outstanding.
- `README.md` complete install/config/start/test/usage.
- Session recovery protocol: read AGENTS,HISTORY,PROGRESS,DECISIONS,REQUIREMENTS,DESIGN_SYSTEM; inspect git status/commits; inspect structure; verify actual state; resume last incomplete task. Do not unnecessarily recreate completed components. Coordinate via git/progress files; don't overwrite other session changes. Before ending any session update memory files and record exact continuation point.

## 7. GITHUB INTEGRATION
Repo: https://github.com/Algorithm-alt/mongodb-project.git. Inspect before changes. Use current workspace as local project dir. Preserve history if remote has commits; do not force-push/rewrite/overwrite. Meaningful commits. Push verified milestones when auth permits. Before every push: verify remote, inspect status/changes, run relevant tests, check secrets, update memory, commit, push, verify remote. Comprehensive .gitignore. Never commit .env secrets/credentials/tokens/keys/private transcripts/sensitive exports/node_modules/unneeded build artifacts. Provide .env.example with safe placeholders. If auth unavailable request one-time action. Do not claim push succeeded unless it did.

## 8. TECHNOLOGY STACK
Frontend: React, TypeScript, Vite, Tailwind CSS, shadcn/ui, Lucide React, Recharts, TanStack Query, React Router, React Hook Form, Zod (compatible versions). Backend: Node.js, Express.js, TypeScript or well-structured JS, official MongoDB Node.js driver, dotenv, auth libs, secure validation middleware. Use native MongoDB driver (NOT Mongoose). Node native watch mode (no nodemon). DB: MongoDB Community Server local, Atlas cloud. Testing: unit/integration/API/DB/E2E/responsive; prefer Playwright for browser automation. npm; check docs; `npm audit` regularly; no `npm audit fix --force`.

## 9. INVENTRA BRAND IDENTITY
Name Inventra, tagline "Inventory. Simplified." Original identity (not MongoDB branding). Original geometric 3D cube/box logo: light mint upper `#6EE7B7`, emerald left `#059669`, white/pale right. Simplified SVG for sidebar/login/favicon/mobile. Create assets yourself. No MongoDB leaf as main logo.
Palette: deep forest #064E3B, primary emerald #059669, accent #10B981, mint #6EE7B7, bg #F8FAFC, surface #FFFFFF, text #0F172A, borders #E2E8F0, secondary #64748B; accessible warning/error/info; dark mode charcoal+deep-green with accessible contrast. Typography Inter. Premium modern enterprise SaaS; clean surfaces, dark forest nav, emerald actions, generous spacing, subtle shadows, rounded cards, soft borders, modern line icons, clear hierarchy, professional viz, purposeful micro-interactions. Avoid generic/default styling, excessive gradients/glassmorphism, oversized headings, random colors, clutter, non-functional buttons, fake stats.

## 10. DETAILED VISUAL DESIGN REFERENCES (authoritative; no external images required)
### REF 01 MAIN DASHBOARD
Dark forest-green sidebar (~230-260px desktop) with Inventra logo+wordmark+subtitle. Nav: Dashboard, Products, Inventory, Sales, Analytics, Customers, Reports, Activity Logs, User Management, Settings (Lucide icons), active item highlighted rounded. Bottom branded "Powered by MongoDB" panel with tasteful abstract graphic. Off-white main area. Topbar: global search + icon + Ctrl+K hint, notifications, avatar+name+role+dropdown. Header: personalized welcome (real user name) + subtitle; right: date-range selector + prominent New Product. 4 KPI cards (Total Products, Inventory Value, Sales Revenue, Low Stock Items) with icon badge, label, big value, supporting comparison only where real historical data exists; low-stock subtle red/amber. Analytical grid: Sales Trend card (Revenue/Units segmented controls, smooth emerald line/area, mint fill, readable axes, tooltips) + Category Distribution donut (harmonious greens, total center, legend) + compact Business Insights panel where width permits. Below: Low Stock Alerts (thumb/name/SKU/remaining), Recent Activity timeline (real events/timestamps/icons), Recent Products table (thumb, SKU, name, category, brand, GHS price, stock, status, last update, context menu). Subtle status indicators. All stats from real DB.

### REF 02 AUTHENTICATION PAGE
Elegant split-screen login. Left: deep emerald gradient/forest bg, Inventra branding, headline "Manage Your Inventory Efficiently", supporting paragraph, attractive original inventory-themed SVG/CSS illustration (laptop analytics, product boxes, floating icons, geometric shapes). Right: white/off-white, centered login card (soft border/shadow), logo, "Welcome Back" + subtitle, email+icon, password+icon+show/hide, Remember Me if secure, full-width emerald Sign In, clear validation. Only forgot-password/account creation/Google if actually work. Mobile: simplify/hide illustration, keep branding, centered touch-friendly form.

### REF 03 PRODUCTS PAGE
Shared shell. Header: Products + description + Export + prominent Add Product. 4 KPI cards: Total Products, In Stock, Low Stock, Out of Stock. Filter toolbar: search name/SKU/brand, category/brand/stock status dropdowns, price range, Clear Filters. Show matching count/current range/sorting/table-card view switch. Desktop table: optional checkbox, thumbnail, SKU, name+short desc, category, brand, price GHS, stock qty, status, last updated, contextual action menu. Subtle green category indicators. Status distinguished by text+color (In Stock/Low Stock/Out of Stock/Inactive). Row actions: View/Edit/Restock/Deactivate/Delete where authorized. Pagination footer: rows per page, current/total pages, prev/next, total matching. Mobile: well-designed product cards or deliberately responsive layout.

### REF 04 ADD AND EDIT PRODUCT PAGE
Sophisticated two-column desktop (main ~2/3 left, live preview+images right). Cards: (1) Basic Info SKU/name/category/brand/description/helper text; (2) Pricing & Stock price GHS/stock qty/reorder threshold/validation; (3) Supplier name/location; (4) Additional Settings tags removable chips, active/inactive toggle, meaningful settings. Right live preview: image/fallback, name, brand, category, desc preview, price, stock, active status. Below preview image upload if implemented (dashed drop zone, upload icon, drag/browse, type/size guidance, thumbnails, remove). Validate uploads securely. Bottom actions: Cancel, Save Product. Save Draft only if real. Mobile: stack vertically, primary save easily accessible.

### REF 05 SALES AND TRANSACTIONS PAGE
Header: Sales/Transactions + description + Export + Record New Sale. KPIs: Total Revenue, Orders Today, Average Order Value, Units Sold. Charts: sales trend line/area + sales by category donut/bar. Filters: date range, category, status, customer, search tx id. Table: invoice/tx ID, product, customer, qty, unit price, total, payment/tx status, date, actions. Pagination. Wide desktop: right-side Record New Sale panel or attractive drawer (product selector, available stock info, qty, unit price, payment method, optional customer, authorized discount where supported, subtotal, final total, Record Sale). Dynamic totals. Prevent qty > stock. Backend independently validates. Mobile: full-width page or full-screen drawer.

### REF 06 ANALYTICS AND REPORTING PAGE
Header: Analytics + description + date-range + Export. KPIs: Monthly Revenue, Gross Sales (accurately defined), Best-Selling Category, Average Product Price. Grid: Revenue Trend line/area, Sales by Category horizontal bar, Category Share donut, Inventory/low-stock analysis, Top-Selling Products table (rank, thumb, name, SKU, category, units sold, revenue, % contribution where meaningful). Real DB stats. No invented previous-period growth %. Historical low-stock trends only if supported by records; informative empty states otherwise. Consistent spacing/colors/typography.

### REF 07 MOBILE EXPERIENCE
Intentionally designed mobile app feel (not compressed desktop). Compact dark-green top bar: menu icon, Inventra logo+name, notification, profile. Bottom nav where appropriate: Dashboard, Products, Inventory, Sales, More (active subtle green highlight). Mobile dashboard: compact welcome, date-range, 2-col KPI grid where width permits, stacked charts, vertical alerts/activity. Mobile products: heading, New Product, search, filter button, compact sorting, product cards (thumb, name, SKU, category, price, stock, status, action menu). Mobile product form: back nav, image preview, labeled inputs, vertical sections, touch-friendly selectors, full-width Save, clear Cancel. Accessible/usable on narrow screens. Responsive web app (no native).

## 11. SHARED UI COMPONENTS AND INTERACTIONS
Reusable: app shell, sidebar, mobile nav, top nav, page headers, KPI cards, data tables, product cards, charts, search inputs, filter controls, pagination, form inputs, status indicators, confirmation dialogs, dropdown menus, notifications, loading skeletons, empty states, error states, toast feedback. Light+dark modes, persisted. Smooth subtle transitions. Consistent icons/spacing. Destructive actions require explicit confirmation. Every visible interactive element must have meaningful functionality. No frontend-only mock data as substitute for backend integration.

## 12. RESPONSIVE DESIGN AND ACCESSIBILITY
Test 320/375/390/768/1024/1280/1440/1920. No unintended horizontal scroll. Responsive nav, appropriate card stacking, accessible tables or mobile alternatives, responsive charts, touch-friendly controls, accessible dialogs, usable forms, clear hierarchy. WCAG 2.2 AA principles. Keyboard nav, visible focus, semantic HTML, accessible labels, adequate contrast, reduced-motion support. Inspect actual rendered screenshots after major pages and resolve visual problems. Create all design assets yourself (original/licensed). No manual reference-image prep required.

## 13. ADDITIONAL APPLICATION MODULES
- Product Details: full info, supplier, images, stock history, sales performance, relevant activity.
- Inventory Management: current stock, restocking, adjustments, adjustment reasons, reorder levels, low/out-of-stock monitoring, valuation, movement history. Prevent negative stock.
- Customers: lightweight management, fictional demo records, purchase history.
- Reports: inventory/sales/stock movement/low-stock/category performance; date filtering; CSV export; printable/PDF where feasible.
- Activity Logs: record significant ops (product CRUD/deactivate, stock adjustments, sales, auth events, admin actions) with actor, timestamps, affected records. Never log passwords/tokens.
- User Management: roles Admin, Inventory Manager, Sales Officer, Viewer; defined and enforced on backend.
- Settings: functional profile, password changes, theme, low-stock thresholds, relevant business prefs. No non-functional fillers.

## 14. BUSINESS SCENARIO AND DEMONSTRATION DATA
Fictional electronics retailer in Ghana, GHS. Categories: Laptops, Smartphones, Desktops, Accessories, Monitors, Storage devices, Audio equipment, Networking equipment. Realistic fictional products (HP EliteBook 840, Dell Latitude 5420, Lenovo ThinkPad T480, Samsung Galaxy A55, Apple iPhone 15, Logitech Wireless Mouse, HP USB Keyboard, Samsung Monitor, SanDisk Flash Drive, JBL Bluetooth Speaker etc.). 50-100 products and several hundred internally consistent historical sales. Varied prices/categories/suppliers/brands/stock; include low/out-of-stock/inactive; historical transactions. Clearly fictional demo data. Reproducible seed; repeatable without duplicating or silently overwriting meaningful data. Original category illustrations or licensed images; attractive local fallback if no reliable photos (no broken links). Separate benchmark dataset for index-performance demos.

## 15. DATABASE ARCHITECTURE
Collections as needed: products, sales, users, customers, stockMovements, activityLogs, sessions, settings. Avoid unnecessary collections.
Products: _id, sku, name, category, brand, description, price, stock, reorderLevel, supplier (embedded), tags (array), images, isActive, createdAt, updatedAt. Unique SKU.
Sales: unique tx id, product refs, SKU snapshots, product name snapshots, category snapshots where appropriate, quantity, transaction unit price, transaction total, customer info where applicable, payment method, transaction status, responsible user, transaction timestamp. Preserve historical transaction prices.
Demonstrate BSON types, ObjectId, embedded docs, arrays, references, schema validation, unique constraints, appropriate relationships, historical data preservation. Money as integer pesewas with explicit naming OR Decimal128 consistently (no floats). Document choice.

## 16. ORIGINAL ASSIGNMENT REQUIREMENTS
(Implement every applicable requirement.)
- R1 Insertion/Updating/Deleting: insertOne/Many, updateOne/Many, replaceOne, deleteOne/Many, $set,$inc,$unset,$mul,$push,$pull,$addToSet. Support permanent + soft deletion. Use isolated disposable records for destructive demos.
- R2 Finding: find, findOne, basic queries, filtering, projection, embedded doc queries, array queries, aggregation-based retrieval.
- R3 Operators/Complex: $eq,$ne,$gt,$gte,$lt,$lte,$in,$nin,$and,$or,$nor,$not,$regex,$all. Practical combos (price ranges, brands, categories, attributes, stock). Safe case-insensitive search.
- R4 Aggregation: total sales revenue, avg product price, top-selling products, total inventory value, product counts by category, sales by category, monthly sales, low-stock stats. Stages/operators: $match,$group,$project,$sort,$limit,$lookup,$unwind,$sum,$avg,$min,$max,$multiply,relevant date operators. Distinguish inventory valuation vs sales revenue.
- R5 Sorting/Limiting: price, popularity, alphabetical, stock qty, created/updated; asc/desc; sort() and limit(); integrated with pagination.
- R6 Bulk Writing: bulkWrite(), multiple inserts/updates/safe bulk deletes, bulk product import, repeatable seeding. Ordered and unordered demos.
- R7 Collections/Documents: organize data; explain collection design, fields, BSON types, embedded docs, refs, validation, decisions.
- R8 Indexing: indexes on frequently queried fields (unique SKU, category, price, relevant compound, sales-related). explain("executionStats"). Compare indexed vs non-indexed on isolated benchmark collection with sufficient data. Record actual docs examined, keys examined, docs returned, plans, execution times. No fabricated stats. Explain storage/write trade-offs.
- R9 Cursor/Fetching: cursors, hasNext(), next(), iteration, batchSize(), toArray(), efficient fetching, memory considerations.
- R10 Connecting MongoDB: official Node driver, env-based config, connection reuse, error handling, health checks, timeouts, graceful shutdown.
- R11 Postman: importable collection, organized folders, example bodies, auth, env vars, successful requests, invalid input tests, response assertions. Safe local env + Atlas-backed env where appropriate. No committed active credentials/tokens.
- R12 POST/DELETE/PATCH: proper REST handlers for GET/POST/PATCH/DELETE; correct status codes, validation, consistent response formats.
- R13 Pagination: page/pageSize/total/totalPages/prev/next/stable sorting/max page-size limits. skip/limit pagination; explain limitations; cursor-based pagination where useful.
- R14 Atlas Deployment: configure/deploy DB on Atlas (cluster, dedicated db user, least privilege, restricted network, secure connection strings, TLS, init, env config, connection verification). If auth needs user, provide necessary instructions only. No exposed credentials. Do not claim success until verified.
- R15 Group Assignment: N/A (individual).
- R16 Security: auth, authorization, encryption-related safeguards (per security spec).
- R17 Documentation: document DB and features; clear explanations/justifications; traceability matrix and actual evidence.

## 17. REST API ARCHITECTURE
Structured versioned API `/api/v1`. Endpoint groups: /auth,/products,/inventory,/sales,/analytics,/customers,/reports,/users,/activity-logs,/settings,/health. Modules: routes/controllers/services/repositories/db config/middleware/validators/utils. No unnecessary abstraction; MongoDB ops visible/understandable. Input validation, centralized error handling, consistent responses, HTTP status codes, auth, authorization, filtering, sorting, pagination, API docs. Frontend connected to real backend; no localStorage for business records.

## 18. SECURITY AND DATA INTEGRITY
Secure auth, appropriate password hashing, RBAC, least-privilege DB access, env var mgmt, NoSQL injection prevention, input validation, safe regex construction, rate limiting, request-size limits, secure HTTP headers, appropriate CORS, secure session/token mgmt, CSRF protection where applicable, safe error handling, protected admin routes, audit logging, secure file handling, dependency auditing, TLS for cloud. No arbitrary Mongo operators/update expressions/aggregation pipelines from untrusted requests. Allowlist permitted fields/ops. Sensible limits on search/uploads/pagination.
Stock consistency: atomic conditional stock updates and appropriate transaction strategy. Prevent negative stock, overselling, duplicate tx processing, inconsistent inventory/sales, unauthorized adjustments. Multi-doc transactions require supported topology; inspect actual local topology. If replica set required use isolated project-specific infra without disrupting existing manual-learning db server. Do not silently replace required consistency with unsafe independent writes. Test concurrent sales requests.
Encryption: explain/verify encryption in transit, encryption at rest where supported, password hashing, secure secret storage. Distinguish app-level/local Mongo/Atlas security. Do not describe password hashing as encryption.

## 19. TESTING AND QUALITY ASSURANCE
Test actual implementation comprehensively.
- DB: connection, collection creation, schema validation, unique index enforcement, duplicate SKU rejection, CRUD, query operators, aggregation, bulk writing, cursor behavior, sorting, pagination, index execution plans.
- API: success/invalid/missing/duplicate/unauthorized/forbidden, correct status codes, consistent formats.
- Business logic: sale totals, stock deductions, adjustments, prevent negative stock/overselling, historical price preservation, dashboard/report calculations.
- Frontend: login/logout, navigation, product CRUD flows, search/filter/sort/pagination, sales recording, analytics, loading/error/empty states, light/dark, keyboard nav, mobile/tablet responsiveness.
Browser automation where possible. Capture actual screenshots of rendered app. Test frontend against real backend. Run lint/type checks/production builds/automated tests. Do not claim pass unless executed. No fabricated screenshots/output/reports/benchmarks/deployment evidence. Maintain test results doc.

## 20. PROJECT STRUCTURE
Use current working dir as root. Clean structure (frontend/src components/pages/layouts/hooks/services/lib/types/styles; backend/src config/controllers/routes/services/repositories/middleware/validators/database/utils + tests; scripts database/seed/queries/benchmarks; postman; docs database/api/design/security/testing/deployment/evidence; memory files; .env.example; .gitignore; package.json). Adapt when justified. No extra nested root. Avoid excessive complexity; understandable/defensible by undergrad.

## 21. DEVELOPER EXPERIENCE
npm scripts for setup/dev/frontend/backend/db init/seed/reset/query demos/benchmarks/tests/lint/typecheck/build. Single command to start full local app after config where feasible. npm workspaces or straightforward monorepo. Document commands. Windows compatible. Safe env config auto where possible. No complicated repetitive manual setup.

## 22. ACADEMIC MONGODB QUERY DEMONSTRATIONS
Dedicated dir with executable MongoDB query demo scripts by topic: db/collection creation, insertion, retrieval, projection, comparison operators, logical operators, regex, embedded docs, arrays, updates, deletion, aggregation, sorting/limiting, bulk writing, indexing, cursors, pagination, security. Each explains purpose, syntax, expected behavior, business application, actual result where tested. Target authorized Inventra DBs only. Disposable test records/isolated collections for modifications.

## 23. TECHNICAL DOCUMENTATION AND EVIDENCE
Comprehensive docs covering intro/problem/objectives/requirements analysis/architecture/stack/db design/collections/data modeling/Mongo ops/aggregation/API/frontend/UIUX/indexing/bulk/cursors/pagination/security/Postman/testing/actual results/Atlas/install-usage/limitations/conclusion/references. Actual evidence for DB creation/structures/CRUD/projection/complex queries/updates/deletion/aggregation/index creation/duplicate rejection/explain plans/bulk/cursors/API req-res/auth/authorization/Postman tests/Atlas connectivity/desktop/tablet/mobile UI/successful tests. Descriptive filenames/captions. No misrepresented evidence from manual-learning DB. Screenshots must be actual running app.

## 24. PART TWO: SECURITY IN NOSQL MONGODB
Separate academic research component covering: intro to NoSQL DBs; security in NoSQL DBs; forms of security attacks in MongoDB; authors and proposed solutions; open challenges/possible solutions. Keep separate from software implementation. Prepare research outline and relate Inventra's actual security mechanisms. Prioritize practical app. Do not invent authors/titles/DOIs/findings/references. Use only verifiable academic/official sources.

## 25. IMPLEMENTATION ROADMAP
Phase 1 discovery/init; Phase 2 DB engineering; Phase 3 backend; Phase 4 frontend design/dev; Phase 5 integration; Phase 6 testing/refinement; Phase 7 Atlas deployment; Phase 8 docs/final verification. Maintain git commits and docs continuously.

## 26. PRIORITIZATION
1 protect manual-learning project/db; 2 every applicable academic requirement; 3 genuinely functional full-stack app; 4 correct consistent DB records; 5 secure backend ops; 6 professional responsive UI/UX; 7 persistent project history; 8 test actual functionality; 9 document real results; 10 push verified source to GitHub. Optional features must not block essentials. Document limitations rather than fake/non-functional UI.

## 27. FINAL ACCEPTANCE CRITERIA
App starts; frontend talks to real backend; backend to independent MongoDB; every applicable requirement implemented/demoed; CRUD works; sales/inventory consistent; aggregation accurate; search/sort/filter/pagination work; auth/RBAC enforced; UI attractive/professional/consistent; desktop/tablet/mobile verified; Postman functional; Atlas verified or blockers documented; relevant automated tests pass; production builds succeed; limitations documented; memory files current; docs complete; verified source pushed; inventorydb untouched; InventoryManagementSystem untouched. Provide startup commands, URLs, secure demo-account setup instructions, DB config summary, test commands, actual results, GitHub repo, verified commit details, requirement completion summary, known limitations, outstanding manual actions.

## 28. START WORK IMMEDIATELY
Inspect workspace/tools/repo; create memory files; record spec; create traceability; plan; create architecture; install/config deps; proceed with actual implementation. Work autonomously. Deliver Inventra as complete, attractive, professional, responsive, secure, academically defensible inventory management system.
