export const createEmptyProjectSetup = () => ({
  dealType: "Asset Ownership",
  sector: "Agriculture",
  locationSummary: "",
  baseValue: "",
  currentValue: "",
  platformMarginPct: "10",
  unitPrice: "10000",
  payoutFrequency: "Quarterly",
  monthsTested: "",
  grossRevenue: "",
  opsCost: "",
  complianceCost: "",
  tenureBasis: "Holding Period",
  tenureYears: "",
  kycTransferFee: "",
  buyBackEnabled: false,
  tenantPriority: false,
  buyBackMonths: "24",
  lockInMonths: "12",
  noticeDays: "60",
  exitTerms: "",
  fullAddress: "",
  googleMapsUrl: "",
  coordinates: "",
  nearbyLandmarks: [],
  mediaGallery: [],
  documentsVault: []
});

const valueOrFallback = (value, fallback) => (
  value !== undefined && value !== null && value !== "" ? value : fallback
);

const textOrFallback = (value, fallback) => (
  typeof value === "string" && value.trim() ? value : fallback
);

const numberText = (value, fallback = "") => {
  const parsed = Number(value);
  return value !== undefined && value !== null && value !== "" && Number.isFinite(parsed)
    ? String(value)
    : String(fallback);
};

const sectorFromCategory = {
  Farmland: "Agriculture",
  Energy: "Solar",
  "Real Estate": "Residential",
  Commercial: "Commercial"
};

export const createProjectSetupFromProject = (project) => {
  const configuration = project.configuration || {};
  const configuredProject = configuration.project || {};
  const financials = configuration.financials || {};
  const trackRecord = financials.trackRecord || {};
  const tenureAndExit = configuration.tenureAndExit || {};
  const location = configuration.location || {};
  const initialValue = Number(project.initialValue) || 0;
  const currentValue = Number(project.currentValue) || 0;
  const fallbackMargin = initialValue > 0 ? ((currentValue - initialValue) / initialValue) * 100 : 0;
  const totalUnits = Number(project.totalUnits) || 0;
  const fallbackUnitPrice = totalUnits > 0 ? currentValue / totalUnits : 10000;
  const fallbackBaseValue = project.initialValue !== undefined &&
    project.initialValue !== null && project.initialValue !== ""
    ? project.initialValue
    : project.currentValue ?? "";
  const expectedROI = Number(project.expectedROI);
  const fallbackRevenue = Number.isFinite(expectedROI) && currentValue > 0
    ? currentValue * expectedROI / 1200
    : "";
  const coordinates = textOrFallback(
    location.coordinates,
    project.latitude != null && project.longitude != null ? `${project.latitude}, ${project.longitude}` : ""
  );
  const validSectors = ["Agriculture", "Solar", "Residential", "Commercial", "Restaurant", "Petrol Pump", "Hospitality", "Other"];
  const storedSector = configuredProject.sector;
  const payoutFrequencies = ["Monthly", "Quarterly", "Half-Yearly", "Yearly"];
  const tenureBases = ["Holding Period", "Building Age", "Lease Period"];

  return {
    ...createEmptyProjectSetup(),
    dealType: valueOrFallback(
      configuredProject.dealType,
      project.projectType === "Leasing" ? "Revenue Lease" : "Asset Ownership"
    ),
    sector: validSectors.includes(storedSector) ? storedSector : (sectorFromCategory[project.category] || "Other"),
    locationSummary: textOrFallback(configuredProject.locationSummary, project.city || project.location || ""),
    baseValue: numberText(financials.baseValueINR, fallbackBaseValue),
    currentValue: numberText(financials.currentValueINR, project.currentValue ?? ""),
    platformMarginPct: numberText(financials.platformMarginPct, fallbackMargin),
    unitPrice: numberText(financials.unitPriceINR, project.pricePerUnit ?? fallbackUnitPrice),
    payoutFrequency: payoutFrequencies.includes(financials.payoutFrequency) ? financials.payoutFrequency : "Quarterly",
    monthsTested: numberText(trackRecord.monthsTested),
    grossRevenue: numberText(trackRecord.observedMonthlyGrossRevenueINR, fallbackRevenue),
    opsCost: numberText(trackRecord.monthlyOpsMaintenanceINR, "0"),
    complianceCost: numberText(trackRecord.monthlyComplianceReserveINR, "0"),
    tenureBasis: tenureBases.includes(tenureAndExit.tenureBasis) ? tenureAndExit.tenureBasis : "Holding Period",
    tenureYears: numberText(tenureAndExit.durationYears, project.tenure ?? ""),
    kycTransferFee: numberText(tenureAndExit.kycTransferFeeINR),
    buyBackEnabled: Boolean(tenureAndExit.buyBackGuaranteeEnabled),
    tenantPriority: Boolean(tenureAndExit.tenantFirstPriorityEnabled),
    buyBackMonths: numberText(tenureAndExit.resaleToBuybackRangeMonths?.selectedMonths, "24"),
    lockInMonths: numberText(tenureAndExit.minimumLockInMonths, "12"),
    noticeDays: numberText(tenureAndExit.noticePeriodDays, "60"),
    exitTerms: textOrFallback(tenureAndExit.exitTermsSummary, ""),
    fullAddress: textOrFallback(location.fullAddress, project.address || ""),
    googleMapsUrl: textOrFallback(location.googleMapsUrl, ""),
    coordinates: String(coordinates),
    nearbyLandmarks: Array.isArray(location.nearbyLandmarks) ? location.nearbyLandmarks : [],
    mediaGallery: Array.isArray(configuration.mediaGallery) ? configuration.mediaGallery : [],
    documentsVault: Array.isArray(configuration.documentsVault) ? configuration.documentsVault : []
  };
};
