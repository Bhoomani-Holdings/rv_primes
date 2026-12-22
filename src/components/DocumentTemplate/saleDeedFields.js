// Builds the merge-field values for the Sale Deed from the Add Project form + the selected investor.
import { SQ_METERS_PER_UNIT } from "../../pages/admin/Projects/landCalculator.js";

const ONES = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve",
  "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"];
const TENS = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];

const below1000 = (n) => {
  const parts = [];
  if (n >= 100) { parts.push(`${ONES[Math.floor(n / 100)]} Hundred`); n %= 100; }
  if (n >= 20) { parts.push(TENS[Math.floor(n / 10)] + (n % 10 ? ` ${ONES[n % 10]}` : "")); }
  else if (n > 0) parts.push(ONES[n]);
  return parts.join(" ");
};

// 1234567 -> "Twelve Lakh Thirty Four Thousand Five Hundred Sixty Seven" (Indian numbering)
export const rupeesInWords = (value) => {
  let n = Math.floor(Number(value));
  if (!Number.isFinite(n) || n <= 0) return "";
  const out = [];
  [[10000000, "Crore"], [100000, "Lakh"], [1000, "Thousand"]].forEach(([size, name]) => {
    if (n >= size) { out.push(`${below1000(Math.floor(n / size))} ${name}`); n %= size; }
  });
  if (n > 0) out.push(below1000(n));
  return out.join(" ");
};

const formatIndian = (value) => (
  Number.isFinite(Number(value)) && Number(value) > 0
    ? new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 }).format(Number(value))
    : ""
);

const round = (value, digits = 2) => Number(value.toFixed(digits));

const landAreas = (totalLandArea, unit) => {
  const area = Number(totalLandArea);
  const factor = SQ_METERS_PER_UNIT[unit];
  if (!(area > 0) || !factor) return {};
  const sqMeters = area * factor;
  const acresExact = sqMeters / SQ_METERS_PER_UNIT["Acres"];
  const acres = Math.floor(acresExact + 1e-9);
  return {
    area_acres: String(acres),
    area_guntas: String(round((acresExact - acres) * 40)),   // 1 acre = 40 guntas
    area_sq_yards: String(round(sqMeters / SQ_METERS_PER_UNIT["Sq. Yards"]))
  };
};

const formatDate = (iso) => {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || "").trim());
  return match ? `${match[3]}-${match[2]}-${match[1]}` : String(iso || "").trim();
};

// `holding` (optional) = what this investor actually bought/leased and paid: the consideration, land extent
// (project area x units bought / total units) and the payment row come from it instead of the whole project.
export const buildDeedValues = ({ project = {}, investor = null, holding = null, today = new Date() } = {}) => {
  const city = (project.city || "").trim();
  const consideration = holding ? Number(holding.investedAmount) : Number(project.currentValue);
  const totalUnits = Number(project.totalUnits);
  const boughtUnits = holding ? Number(holding.units) : 0;
  const areaShare = holding && totalUnits > 0 && boughtUnits > 0 ? Math.min(boughtUnits / totalUnits, 1) : 1;
  const totalLandArea = Number(project.totalLandArea) * areaShare;
  const values = {
    // execution date (today)
    execution_day: String(today.getDate()),
    execution_month: today.toLocaleString("en-IN", { month: "long" }),
    execution_year: String(today.getFullYear()).slice(-2),
    execution_place: city,

    // property -> Add Project form
    village: (project.street || "").trim(),
    district: city,
    jurisdiction_city: city,
    ...landAreas(totalLandArea, project.landAreaUnit),
    sale_consideration_numeric: formatIndian(consideration),
    sale_consideration_words: rupeesInWords(consideration),

    // Sale Deed Details section of the Add Project form
    survey_numbers: project.surveyNumbers,
    mandal: project.mandal,
    sub_registrar_office: project.subRegistrarOffice,
    boundary_north: project.boundaryNorth,
    boundary_south: project.boundarySouth,
    boundary_east: project.boundaryEast,
    boundary_west: project.boundaryWest,
    link_doc_number: project.linkDocNumber,
    link_doc_date: formatDate(project.linkDocDate),
    khata_passbook_no: project.khataPassbookNo,
    ec_number: project.ecNumber,
    ec_period: project.ecPeriod,
    board_resolution_date: formatDate(project.boardResolutionDate),
    location_sketch_ref: project.locationSketchRef,
    cooperation_days: project.cooperationDays
  };

  // payment actually made by the investor -> first row of the payment table
  if (holding) {
    values.payment_tranche_1_amount = formatIndian(Number(holding.investedAmount));
    values.payment_tranche_1_ref = holding.paymentReference;
    values.payment_tranche_1_date = formatDate(String(holding.purchasedAt || "").slice(0, 10));
  }

  // vendee -> investor registration (Basic + Address details)
  if (investor) {
    const address = [investor.address, investor.address1, investor.city, investor.state, investor.pincode, investor.country]
      .map((part) => String(part || "").trim()).filter(Boolean).join(", ");
    Object.assign(values, {
      vendee_name: investor.fullName || [investor.firstName, investor.lastName].filter(Boolean).join(" "),
      vendee_address: address,
      vendee_mobile: investor.mobileNumber || "",
      vendee_email: investor.email || ""
    });
    // PAN and the LAST 4 digits of Aadhaar only (the deed asks for no more) - from the investor's KYC
    const kyc = investor.kycDetails || {};
    const pan = String(kyc.pancardnumber || kyc.pannumber || kyc.panNumber || "").trim().toUpperCase();
    const aadhaarDigits = String(kyc.aadhaarnumber || kyc.aadhaarNumber || "").replace(/\D/g, "");
    if (pan) values.vendee_id_or_pan = pan;
    if (aadhaarDigits.length >= 4) values.vendee_aadhaar_last4 = aadhaarDigits.slice(-4);
  }

  Object.keys(values).forEach((key) => {
    values[key] = String(values[key] ?? "").trim();
    if (!values[key]) delete values[key];
  });
  return values;
};

export const escapeXml = (text) => String(text)
  .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
