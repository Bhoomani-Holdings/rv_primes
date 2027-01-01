# Sidebar badges for the remaining elements

Each sidebar element shows a red count of new activity. Opening an element clears its section count.
Admin activity also appears as individual items in Notifications; opening an item clears only that item.
The Users element keeps its existing behaviour.

## Admin elements
| Element | New activity that adds to the count |
| --- | --- |
| Projects | Project added, or project details changed |
| Units | Unit sales or availability changed |
| Pricing Management | Initial or current value changed |
| Employees | Employee added or updated |
| Careers | Career posted, or application received |
| KYC Approvals | Investor submits KYC |
| Bank Approvals | Investor adds a bank account |
| Transactions | Payment recorded (staff or online) |
| Reports | New investment recorded |
| Settings | No backend action exists yet, so the count stays at 0 |
| Configurations | WhatsApp configuration saved |
| Home Configurations | Homepage media updated or removed |
| Site Statistics | Statistics or automation changed |
| Support | Investor support request submitted |

## Investor elements
| Element | New activity that adds to the count |
| --- | --- |
| My Investments | Holding added, or valuation changed |
| Earnings | Appreciation changed (from a valuation change) |
| Wallet | Payment recorded |
| Withdrawals | No withdrawal request or approval exists in the backend yet, so the count stays at 0 |
| Transactions | Payment recorded |
| Documents | KYC submitted, or KYC decision made |
| Profile | Basic details or bank account decision, profile photo or password changed |
| Support | Reply from the team, or request status changed |

## Where it lives
- backend/sectionActivity.js: stores entries, maps requests to elements, and provides the count and mark-read routes.
- backend/server.js: registers the tracker and the routes (four lines added).
- src/services/sectionActivityService.js: API calls.
- src/components/Sidebar/Sidebar.jsx: shows the counts (Users keeps its existing behavior).
- src/pages/admin/AdminDashboard/admindashboard.jsx and src/layouts/InvestorLayout.jsx: load the counts, clear the count when an element is opened.
- Admin section activity is also included in the Notifications feed and can be marked read individually.

## Notes for running locally
- The backend's CORS_ORIGINS must include the frontend address (for example http://localhost:5173). Otherwise the browser blocks requests.
- Site Statistics is now listed in the admin navigation and renders its page.
