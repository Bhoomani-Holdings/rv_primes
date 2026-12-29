# Sell option on investor project cards

## Who sees it
- Only investors who hold units in the project (matched by project name).
- Only projects that have units and are not lease-type. Lease projects keep Add to cart and Buy Now only.

## What it does
- Sell opens a dialog. The investor chooses how many units to sell (1 up to the units they hold).
- The estimate uses the project's current unit price (current value divided by total units).
- Submitting creates a Pending sell request. No money moves at this step.
- While a request is pending, the card shows "Sell requested" (disabled). A second request for the same project is refused.
- The admin's Transactions badge increases when a request is received.

## Backend
- backend/sellRequests.js: model `investorsellrequests`, routes `GET /api/investor/sell-requests` and `POST /api/investor/sell-requests`.
- backend/sectionActivity.js: admin notification rule for new sell requests.

## Frontend
- src/pages/investor/investordashboard/investordashboard.jsx: Sell button on eligible cards, ownership and request loading.
- src/pages/investor/investordashboard/SellUnitsDialog.jsx: the dialog.
- src/services/investorService.js: API calls.

## Not included yet
- The admin cannot approve or reject sell requests in the admin dashboard yet. Requests are stored with status Pending.
- Approving a sale does not yet change the investor's holdings.
