# Store storage dashboard

Open the admin dashboard and choose **Storage**. The overview also shows a compact storage meter.

## What is measured

- Uploaded photos: sums real object sizes in the store's upload bucket, following pagination. Scans are limited to 50 pages; a partial scan is explicitly labelled and does not show an exact remaining amount.
- Saved record contents: byte totals and counts for orders, product overrides and settings. This excludes database indexes, page overhead, free pages and provider backups.
- Bundled website files, initial product photos committed to the site, hosting cache and backups are not included. This is not a provider billing dashboard.

The app has no provider quota or billing API connection. Until the owner enters a **photo budget in MB**, it shows the measured usage and **remaining space unknown**. The configured budget is a planning threshold, not a provider-confirmed quota and not an enforced upload limit. It does not buy storage or change the hosting plan. Confirm the real allowance with the hosting provider/developer. Warnings begin at 75%, urgent upgrade planning at 90%, and the budget is full at 100%.

## Cleanup

Unused uploaded photos older than 24 hours appear with previews and sizes. Select photos and confirm deletion. The server rechecks references and upload age. Photos used by live, draft and archived products are protected. Recent uploads are excluded to give product editors time to save them. Save or discard edits in all tabs/devices before cleanup. At most 100 selected photos are handled per request; refresh for the next batch.

No cleanup runs automatically. Deleted uploads cannot be restored through this dashboard. Deleting old order records is a separate action in Order requests; it generally saves less space than photos and may leave database pages available for reuse rather than reduce allocated storage immediately.

## Cache

Clear temporary app cache removes only Cache Storage entries whose names start with `looks-hut-` on the current origin/device. It does not clear the shopping bag, saved products, cookies, normal browser HTTP cache, server photos, provider caches or backups. If no matching app cache exists, the dashboard says so and points to the browser's cached images and files setting.

## Verification

`scripts/verify-store.mjs` checks owner access, same-origin writes, pagination, byte totals, unknown allowance handling, saved budgets, validation, and protection for referenced/recent uploads. Tests use isolated in-memory data and never delete production records.
