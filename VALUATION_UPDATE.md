# Live valuation update: Pricing Management to investor portfolios

## What changed
- When an admin saves a new **Initial Value** or **Current Value** in Pricing Management, every
  investor holding in that project is revalued in proportion.
  - Initial value +20%  -> each holding's **Investment** rises 20%.
  - Current value +10%  -> each holding's **Current value** rises 10%.
  - Appreciation = Current value - Investment, recalculated for each holding.
- The change is applied on save. Repeated edits compound from the last saved values.
- A save with no change in value does not revalue anything.
- Renaming a project keeps its investor holdings linked.
- Investor pages (My Investments and the dashboard cards) show the same figures.
- The admin Pricing page confirms how many investor holdings were updated.

## Where it lives
- backend/server.js
  - `revalueProjectHoldings` applies the proportional change to holdings.
  - `PATCH /api/projects/:id` triggers the revaluation and returns `revaluedHoldings`.
  - `GET /api/investor/investments` returns investment value, appreciation and percentages.
- src/pages/investor/InvestorInvestments.jsx: My Investments breakdown and summary cards.
- src/pages/investor/investordashboard/investordashboard.jsx: Total Investment, Portfolio Value,
  Appreciation cards.
- src/pages/admin/ProjectManagement/ProjectManagement.jsx: confirmation after saving pricing.

## Notes
- "Original invested capital" (the amount paid) is still stored and shown as "paid" under
  Total Investment. The ledger entries are not changed.
- Holdings created before this update start with investment value = amount paid.
