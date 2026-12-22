# Homepage statistics: automation

The four numbers in the "Why Choose Us" section are managed from
**Admin Dashboard → Home Configurations → Site Statistics** (dropdown panel).

## Cards
| Card | Automatic source | Example |
| --- | --- | --- |
| Years of Excellence | Calendar years since the **Founding Year** (default **2026**). Increases automatically every new year when automation is on. Base is typically `1` so the site shows `1+` in the founding year, `2+` the next year, etc. | 1+ (2026) → 2+ on 1 Jan 2027 |
| Assets Managed | Total current valuation of all projects, in crore rupees (default base 17.85) | ₹17.85Cr+ → updates when project valuations change |
| Satisfied Investors | Number of approved investor accounts | 13+ → 14+ when one investor is approved |
| Active Projects | Number of projects with status Active | 13+ → 14+ when one project is added |

## How the number moves
- Shown value = base value + (live source now − live source when automation was switched on).
- Manual base value: type a number and press Save. It is published at once.
- Switching a card off freezes the shown number as its base value.
- Switching automation on keeps the current number and follows its source from that point.
- The master switch **"Automate all cards"** turns all four cards on or off together.
- For **Years of Excellence** you can also set the **Founding Year** (e.g. 2026). The founding year does **not** change when automation is toggled on or off. When automation is on, live years = current year − founding year (0 in the founding year), so with base `1` the site shows `1+`, then `2+`, etc.

## Recommended starting values
Each base value is the number the website shows when automation is on, plus the changes after
that point. To show the exact count of real investors or projects, set the base value to that count
before switching automation on. For marketing displays, set a higher base (e.g. 13 investors, 13 projects).

## Where it lives
- `backend/server.js`: `SITE_STAT_DEFINITIONS`, `liveSiteStatSources`, `applyAutomation`,
  `GET /api/site-stats` (public), `GET/PATCH /api/admin/site-stats...` (admin only).
- `src/services/siteStatsService.js`
- `src/pages/public/home/Home.jsx`: reads the numbers and shows them in the Why Choose Us section.
- `src/pages/admin/SiteStatistics/`: the admin page (master automation control panel + one card per number, including founding-year editor for Years).
- Also embedded as a collapsible section inside **Home Configurations**.
