# Files changed for Site Statistics / Why Choose Us automation

This update improves the existing Site Statistics system so that:

1. **Years of Excellence** increases automatically with the calendar year (based on a founding year, default 2015).
2. Admin can edit the **Founding Year** for the Years card.
3. Master automation control and per-card toggles remain (already present) and descriptions are updated.
4. Assets, Investors and Active Projects continue to auto-update from live project/user data when their automation is on.

## Changed files

| File | What changed |
|------|--------------|
| `backend/server.js` | Years live source now = `currentYear − foundingYear`. Added `foundingYear` to default stat, compute response, and PATCH handler. |
| `src/pages/admin/SiteStatistics/SiteStatistics.jsx` | Added Founding year input + save for the Years card. Updated live-source description and master panel text. Wired `onSaveFoundingYear`. |
| `SITE_STATISTICS.md` | Documentation updated to describe founding-year behaviour. |

## Unchanged (already working)

- Public homepage Why Choose Us section (`src/pages/public/home/Home.jsx`) – already reads from `/api/site-stats`.
- `src/services/siteStatsService.js` – already supports arbitrary PATCH body.
- Master “Automate all cards” switch and individual card toggles.
- Assets (sum of project valuations), Investors (approved users), Projects (active count).

## How to use after this update

1. Go to **Admin Dashboard → Site Statistics**.
2. For Years of Excellence, set **Founding year** (e.g. 2015) and Save.
3. Turn **Automatic updates** ON for Years (or use master switch).
4. The public site will show e.g. `11+` in 2026, `12+` in 2027, etc.
5. Add / approve investors or projects as usual – when their cards are automated the numbers rise automatically.

No database migration is required; existing `siteStats` data continues to work. The first time years automation runs it will use foundingYear 2015 if not set.
