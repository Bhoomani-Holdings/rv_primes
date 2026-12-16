# Homepage statistics: automation

The four numbers in the "Why Choose Us" section are managed from
**Admin Dashboard -> Site Statistics**.

## Cards
| Card | Automatic source | Example |
| --- | --- | --- |
| Years of Excellence | One year added on each anniversary of when automation was switched on | 11+ -> 12+ after one year |
| Assets Managed | Total current valuation of all projects, in crore rupees | ₹500Cr+ -> ₹500.8Cr+ after a ₹0.8 Cr rise |
| Satisfied Investors | Number of approved investor accounts | 2500+ -> 2501+ when one investor is approved |
| Active Projects | Number of projects with status Active | 25+ -> 26+ when one project is added |

## How the number moves
- Shown value = base value + (live source now - live source when automation was switched on).
- Manual base value: type a number and press Save. It is published at once.
- Switching a card off freezes the shown number as its base value.
- Switching automation on keeps the current number and follows its source from that point.
- The master switch "Automate all cards" turns all four cards on or off together.

## Recommended starting values
Each base value is the number the website shows when automation is on, plus the changes after
that point. To show the exact count of real investors or projects, set the base value to that count
before switching automation on.

## Where it lives
- backend/server.js: `SITE_STAT_DEFINITIONS`, `liveSiteStatSources`, `applyAutomation`,
  `GET /api/site-stats` (public), `GET/PATCH /api/admin/site-stats...` (admin only).
- src/services/siteStatsService.js
- src/pages/public/home/Home.jsx: reads the numbers and shows them in the Why Choose Us section.
- src/pages/admin/SiteStatistics/: the admin page (automation control panel and one card per number).
