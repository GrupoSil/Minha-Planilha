# Architecture rules

- Shared visual styling lives in global semantic tokens and UI primitives; load the font from the root head so both account modules and forms share one theme without changing financial logic.

- Receipt extraction uses an authenticated server function and the AI Gateway SDK; raw receipt bytes are transient and never persisted, to keep financial documents out of public storage.
- Receipt credit exhaustion must be identified by the Gateway payment_required code and require owner credit recovery, not automatic replay or a generic temporary-outage message; this prevents futile imports and preserves the spreadsheet-only path.
- Receipt imports prefill the shared transaction form only on the main account page; saving requires explicit review and a successful database response, to avoid unintended or falsely confirmed expenses.
- Android file sharing uses a manifest POST target and a no-store HTML bridge to the main page, with bytes held only in memory and extraction after login; no app-shell worker or persistent receipt storage is introduced.
- Monthly insights use shared cent-based category calculations and an authenticated, user-clicked AI Gateway server function that reads only the caller's account and sends aggregate totals, never descriptions or identifiers; this prevents cross-account disclosure and inconsistent comparisons.
- Expense category options and name-based chart colors live in a browser-safe shared module; preserve stored names and deduplicate options so adding defaults never rewrites existing transactions or duplicates personal categories.- Custom expense categories are stored per account in custom_categories (RLS by owner), migrating legacy localStorage once without duplicates, so they sync across devices.
- Deletions require confirmation and offer a 6-second undo that recreates the row; search/category filters affect only list display, never totals or balances.
- Recurring bills use a user-clicked "repeat fixed expenses next month" copy (scheduled, skipping same description+category already there) instead of auto-generated series; recurrence_group_id stays unused. The user prefers reviewing each month manually.
- Category budgets live in category_budgets (RLS by owner, unique per user+category); alert levels come from cent-based budgetProgress in src/lib/budget.ts (>80% warning, >=100% over) so the rule is tested in one place.
- Due reminders: preferences live per push subscription (remind_days_before 0/1/3, notify_overdue); the 08:00 BRT job loads subs and scheduled rows in one query each, and scheduled expenses due today or earlier are auto-marked paid (client on load + 08:30 BRT pg_cron); user wants zero manual work.

- CSV exports go through src/lib/csv.ts, which prefixes cells starting with = + - @ with an apostrophe to block spreadsheet formula injection.
- Spreadsheet imports (CSV/XLSX/XLS) parse only in the browser via src/lib/statement-import.ts (tested rules) and SheetJS from the official CDN tarball (npm "xlsx" is unmaintained/vulnerable), values only, no formulas; rows are zod-validated, saved in 500-row batches with saved lines tracked so retries never duplicate.
- Each module header has one "Importar" and one "Exportar" dropdown (src/components/ImportExportMenus.tsx); the spreadsheet dialog suggests the destination module (suggestModule) and checks duplicates against that module, including same date+amount with a different description, to keep the UI clean and avoid re-importing manual entries.
