# DESIGN_SYSTEM.md — Inventra Design System

## Implemented refinement — 12 December 2026
The implementation in `frontend/src/index.css` takes precedence over the initial reference targets below. The desktop sidebar is fixed at 240px with a 64px top bar and thin mint scrollbar. The shell uses forest #092e27 (#07211d dark), primary #087f46 (#10b981 dark) and mobile active mint #6ee7b7. Compact 16–22px GHS KPIs expose full values by title and accessible label. Full names wrap in the category legend; the donut stacks within narrow cards. Charts stack below 741px. At 900px and below, a 58px header and five-slot bottom bar replace the sidebar, with safe-area padding and More for secondary routes. The product table becomes cards on phones. See [rendered evidence](docs/evidence/ui/final-review/).

Password recovery uses a persistent `role="status"` informational banner with a subtle green surface, readable muted body text and an emerald info icon; it remains visible across OTP resend and uses identical conditional language for all addresses. Styling is in `frontend/src/recovery.css`.

## Brand
- **Name:** Inventra
- **Tagline:** Inventory. Simplified.
- **Logo:** Original geometric 3D cube/box (three faces): mint top `#6EE7B7`, emerald left `#059669`, pale/white right `#ECFDF5` with subtle outline; no MongoDB leaf. SVG used in sidebar/login/favicon.
- **Tone:** premium, calm, trustworthy, modern enterprise SaaS.

## Color Tokens
### Light
- `--bg`: #F8FAFC (app background)
- `--surface`: #FFFFFF (cards/panels)
- `--surface-2`: #F1F5F9
- `--sidebar`: #064E3B (deep forest)
- `--sidebar-hover`: #065F46
- `--sidebar-active`: #059669
- `--primary`: #059669 (emerald)
- `--primary-hover`: #047857
- `--accent`: #10B981
- `--mint`: #6EE7B7
- `--text`: #0F172A
- `--text-muted`: #64748B
- `--border`: #E2E8F0
- `--danger`: #DC2626
- `--warning`: #D97706
- `--info`: #0284C7
- `--success`: #059669

### Dark
- `--bg`: #0B1220
- `--surface`: #111827
- `--surface-2`: #1F2937
- `--sidebar`: #052E2B
- `--text`: #F1F5F9
- `--text-muted`: #94A3B8
- `--border`: #243041
- Primary/accents remain emerald/mint with adjusted contrast.

## Typography
- Font: Inter (fallback: system-ui, -apple-system, sans-serif).
- Scale: page title 28-32/700, section 18-20/600, card title 14-16/600, KPI value 28-32/700, body 14/400-500, small/meta 12/400, table header 12/600 uppercase tracking.
- Line-height 1.4-1.6; consistent numeric tabular figures where helpful.

## Spacing / Radius / Shadow
- Spacing base 4px scale (4/8/12/16/24/32/40).
- Radius: cards 12px, inputs/buttons 8px, pills 999px.
- Shadows: subtle (`0 1px 2px rgba(15,23,42,.06)`, `0 4px 12px rgba(15,23,42,.06)`); no heavy/glassmorphism.

## Layout
- Desktop: fixed/collapsible sidebar 240px + topbar + content max-width fluid with padding 24-32px.
- Tablet: sidebar collapses to drawer.
- Mobile: compact top bar + bottom nav (Dashboard/Products/Inventory/Sales/More) + stacked content/cards; no horizontal scroll.

## Components (shared)
- AppShell, Sidebar, MobileNav, Topbar (search, Ctrl+K hint, notifications, profile/role), PageHeader (title/subtitle/actions).
- KPI card (icon badge, label, value, delta/support text).
- DataTable (sortable headers, row actions menu, selection optional, pagination footer).
- ProductCard (mobile), StatusBadge (In Stock/Low Stock/Out of Stock/Inactive), Tag chips.
- Forms: labeled inputs, select, textarea, toggle, currency/number input, image upload dropzone.
- Charts: Recharts line/area/bar/donut with emerald palette.
- Dialog/ConfirmDialog, DropdownMenu, Toasts, Skeletons, EmptyState, ErrorState.

## Key Screens (per master spec)
- **Login:** split screen (forest gradient + branding + SVG illustration left; form right), mobile stacks.
- **Dashboard:** welcome, date-range, 4 KPIs, sales trend, category donut, insights, low-stock alerts, recent activity, recent products table. Real data only.
- **Products:** KPI row, filters toolbar, table/cards, pagination, row actions (view/edit/restock/deactivate/delete).
- **Add/Edit Product:** 2-col (form cards left: basic/pricing-stock/supplier/settings; live preview + image upload right). Bottom actions Cancel/Save.
- **Sales/Transactions:** KPIs, charts, filters, transactions table, Record New Sale panel/drawer with dynamic totals & stock guard.
- **Analytics:** KPI cards, revenue trend, category bar/donut, top-selling table, inventory analysis. Real data only.
- **Inventory/Customers/Reports/Activity Logs/Users/Settings:** consistent shell/components; functional only.

## Interaction & Accessibility
- Visible focus rings (emerald), keyboard navigable, semantic landmarks/headings/labels.
- Color not sole indicator (text badges + icons). Contrast WCAG 2.2 AA minded.
- Subtle transitions (150-200ms), respect reduced-motion.
- Destructive actions require confirmation. Toast feedback for mutations.
- Loading skeletons; helpful empty/error states.

## Responsive Breakpoints
- Test: 320, 375, 390, 768, 1024, 1280, 1440, 1920. No unintended horizontal scroll.
