# Notifications: click to open the related page

Each notification carries a `link`. Clicking it marks that one notification read and goes to the page.

## Admin notifications
| Notification | Click goes to |
| --- | --- |
| New project added | That project (`/admin/projects/:id`) |
| New Investor submitted basic details | Basic details for that investor (`/admin/users/:id`) |
| Investor completed KYC details | KYC investor details for that investor (`/admin/kyc-approvals/:id`) |
| Investor requested a call | That call request, expanded on Support (`/admin/support?requestId=:id`) |
| New career posted | Careers (`/admin/careers`) |
| Payment recorded | Transactions (`/admin/transactions`) |
| Pricing updated | Pricing Management (`/admin/pricing-management`) |
| New support request | That request, expanded on Support (`/admin/support?requestId=:id`) |

Pricing Management now has its own page at `/admin/pricing-management`.

## Investor notifications
| Notification | Click goes to |
| --- | --- |
| New project added | That project (`/investor/projects/:id`) |
| Project price updated | That project (`/investor/projects/:id`), which shows the current price |
| New project document | That document in Documents (`/investor/documents?documentId=:id`) |
| New transaction added | Transaction history (`/investor/transactions`) |

Price updates are sent to every investor, including investors who register after the change.
New documents added to a project are sent to investors who hold that project. The unread notification count refreshes while the investor dashboard is open, and the Documents page highlights the linked file.

## Why investors do not open admin pages
Admin pages require an admin sign-in, so an investor clicking a notification would be sent to the admin login. Investor notifications therefore open the matching project page in the investor area, where the current price is shown.

## Backend
- `link` is stored on admin and investor notifications.
- Price changes create one shared notice (`investorbroadcastnotifications`). Read state is kept per investor.
- `PATCH /api/staff/notifications/:id/read` and `PATCH /api/investor/notifications/:id/read` mark one notice read.
