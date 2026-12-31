import { useState } from "react";
import DocumentTemplate from "../../../components/DocumentTemplate/DocumentTemplate";
import { apiAssetUrl } from "../../../config/api";
import { SQ_METERS_PER_UNIT } from "./landCalculator";
import ProjectEditMedia from "./ProjectEditMedia";
import { createEmptyProjectSetup } from "./projectCreateSetup";

const presets = {
  agriculture: {
    label: "Agriculture Land",
    setup: {
      dealType: "Asset Ownership",
      sector: "Agriculture",
      locationSummary: "Nekkonda, Warangal District, Telangana",
      baseValue: "10000000",
      platformMarginPct: "10",
      unitPrice: "10000",
      payoutFrequency: "Quarterly",
      monthsTested: "6",
      grossRevenue: "330000",
      opsCost: "50000",
      complianceCost: "20000",
      tenureBasis: "Holding Period",
      tenureYears: "25",
      kycTransferFee: "500",
      buyBackEnabled: true,
      tenantPriority: false,
      buyBackMonths: "24",
      lockInMonths: "12",
      noticeDays: "60",
      exitTerms: "Prevailing land valuation at exit plus accrued quarterly earnings. If no platform investor buys a listed resale unit within 24 months, company buy-back applies subject to terms.",
      fullAddress: "Sy. No. 142/A, Nekkonda Village & Mandal, Warangal District, Telangana",
      googleMapsUrl: "https://maps.google.com/?q=17.8781,79.8741",
      coordinates: "17.8781, 79.8741",
      nearbyLandmarks: [
        { name: "NH-163 Highway", distance: "4.2 km" },
        { name: "Nekkonda Railway Station", distance: "2.8 km" }
      ],
      mediaGallery: [
        { title: "Agriculture Land Cover", type: "Image", url: "" },
        { title: "Drone Walkthrough Video", type: "Video", url: "" }
      ],
      documentsVault: [
        { title: "Agriculture Land Fact Sheet", type: "PDF / Document", category: "Financial Track Record", visibility: "Public", url: "" },
        { title: "Registered Title Deed & EC", type: "PDF / Document", category: "Legal / Title", visibility: "Login/KYC Required", url: "" }
      ]
    },
    form: {
      name: "Agriculture Land — 1 Acre",
      description: "Irrigated agriculture land backed by a verified revenue track record, with proportional land share per unit and structured buy-back protection.",
      totalLandArea: "1",
      landAreaUnit: "Acres",
      city: "Nekkonda",
      address: "Sy. No. 142/A, Nekkonda Village & Mandal, Warangal District, Telangana"
    }
  },
  house: {
    label: "House",
    setup: {
      dealType: "Asset Ownership",
      sector: "Residential",
      locationSummary: "Hanamkonda, Warangal, Telangana",
      baseValue: "15000000",
      platformMarginPct: "0",
      unitPrice: "10000",
      payoutFrequency: "Monthly",
      monthsTested: "12",
      grossRevenue: "30000",
      opsCost: "3000",
      complianceCost: "1000",
      tenureBasis: "Building Age",
      tenureYears: "30",
      kycTransferFee: "500",
      buyBackEnabled: true,
      tenantPriority: true,
      buyBackMonths: "18",
      lockInMonths: "12",
      noticeDays: "60",
      exitTerms: "Land-backed ownership with tenant-first priority occupancy and a structured buy-back window.",
      fullAddress: "H.No. 2-4-118, Subedari, Hanamkonda, Warangal, Telangana",
      googleMapsUrl: "https://maps.google.com/?q=18.0080,79.5580",
      coordinates: "18.0080, 79.5580",
      nearbyLandmarks: [
        { name: "Hanamkonda Bus Stand", distance: "1.5 km" },
        { name: "Kazipet Junction", distance: "5.8 km" }
      ],
      mediaGallery: [],
      documentsVault: []
    },
    form: {
      name: "House — 200 Sq.Yd",
      description: "Company-registered residential house generating rental income with proportional land ownership and tenant-first occupancy.",
      totalLandArea: "200",
      landAreaUnit: "Sq. Yards",
      city: "Hanamkonda",
      address: "H.No. 2-4-118, Subedari, Hanamkonda, Warangal, Telangana"
    }
  },
  leasing: {
    label: "Leasing",
    setup: {
      dealType: "Revenue Lease",
      sector: "Restaurant",
      locationSummary: "Kazipet Main Rd, Warangal, Telangana",
      baseValue: "100000",
      platformMarginPct: "10",
      unitPrice: "10000",
      payoutFrequency: "Monthly",
      monthsTested: "6",
      grossRevenue: "28000",
      opsCost: "12000",
      complianceCost: "1500",
      tenureBasis: "Lease Period",
      tenureYears: "5",
      kycTransferFee: "500",
      buyBackEnabled: false,
      tenantPriority: false,
      buyBackMonths: "12",
      lockInMonths: "6",
      noticeDays: "30",
      exitTerms: "Fixed-term operating revenue lease with monthly net-profit distributions.",
      fullAddress: "Plot 14, Main Road, Kazipet, Warangal, Telangana",
      googleMapsUrl: "https://maps.google.com/?q=17.9776,79.5120",
      coordinates: "17.9776, 79.5120",
      nearbyLandmarks: [{ name: "Kazipet Railway Station", distance: "0.9 km" }],
      mediaGallery: [{ title: "Site Overview", type: "Image", url: "" }],
      documentsVault: []
    },
    form: {
      name: "Leasing — Operating Revenue Deal",
      description: "Operating lease with a verified revenue and expense track record and monthly net operating profit distributions.",
      totalLandArea: "0",
      landAreaUnit: "Sq. Yards",
      city: "Kazipet",
      address: "Plot 14, Main Road, Kazipet, Warangal, Telangana"
    }
  }
};

const asNumber = (value) => {
  const parsed = Number(value);
  return value !== "" && Number.isFinite(parsed) ? parsed : 0;
};

const formatINR = (value) => `₹${Math.round(value || 0).toLocaleString("en-IN")}`;

function ProjectCard({ number, title, subtitle, children }) {
  return (
    <section className="project-create-card">
      <header className="project-create-card-heading">
        <div>
          <span>{number}</span>
          <h2>{title}</h2>
        </div>
        {subtitle && <small>{subtitle}</small>}
      </header>
      <div className="project-create-card-body">{children}</div>
    </section>
  );
}
ProjectCard.displayName = "ProjectCard";

function ProjectCreateForm({
  isEditing = false,
  form,
  projectSetup,
  galleryMediaFiles,
  vaultDocumentFiles,
  selectGalleryMedia,
  selectVaultDocument,
  clearGalleryMedia,
  clearVaultDocument,
  removeGalleryMedia,
  removeVaultDocument,
  documentError,
  setProjectSetup,
  setForm,
  updateField,
  photos,
  videos,
  photoReplacements,
  photoRemovals,
  videoRemovals,
  unavailablePhotoIndexes,
  addMedia,
  removeMedia,
  handlePhotoReplacement,
  clearPhotoReplacement,
  removeExistingPhoto,
  restoreExistingPhoto,
  removeExistingVideo,
  restoreExistingVideo,
  setUnavailablePhotoIndexes,
  mediaError,
  defaultVideoFile,
  setDefaultVideoFile,
  deleteDefaultVideo,
  setDeleteDefaultVideo,
  defaultVideoError,
  selectDefaultVideo,
  projectDocument,
  setProjectDocument,
  setDeleteProjectDocument,
  error,
  saving,
  onCancel,
  onSubmit
}) {
  const [fieldErrors, setFieldErrors] = useState({});
  const setup = { ...createEmptyProjectSetup(), ...projectSetup };
  const baseValue = asNumber(setup.baseValue);
  const currentValue = asNumber(setup.currentValue);
  const marginPct = asNumber(setup.platformMarginPct);
  const marginAmount = baseValue * marginPct / 100;
  const totalListingValue = baseValue + marginAmount;
  const unitPrice = asNumber(setup.unitPrice);
  const unitRatio = unitPrice > 0 ? totalListingValue / unitPrice : 0;
  const nearestUnitCount = Math.round(unitRatio);
  const totalUnits = unitPrice > 0
    ? Math.abs(unitRatio - nearestUnitCount) < 1e-8 ? nearestUnitCount : Math.floor(unitRatio)
    : 0;
  const cycleMonths = { Monthly: 1, Quarterly: 3, "Half-Yearly": 6, Yearly: 12 }[setup.payoutFrequency] || 1;
  const netMonthly = Math.max(0, asNumber(setup.grossRevenue) - asNumber(setup.opsCost) - asNumber(setup.complianceCost));
  const netCycle = netMonthly * cycleMonths;
  const netPerUnitCycle = totalUnits > 0 ? netCycle / totalUnits : 0;
  const annualYield = totalListingValue > 0 ? netMonthly * 12 / totalListingValue * 100 : 0;
  const areaValue = asNumber(form.totalLandArea);
  const sqmFactor = SQ_METERS_PER_UNIT[form.landAreaUnit] || 0;
  const totalSqYards = sqmFactor > 0 ? areaValue * sqmFactor / SQ_METERS_PER_UNIT["Sq. Yards"] : 0;
  const totalSqFeet = totalSqYards * 9;
  const totalGuntas = totalSqYards / 121;
  const acres = Math.floor(totalGuntas / 40);
  const guntas = totalGuntas % 40;
  const sharePerUnit = totalUnits > 0 ? totalSqYards / totalUnits : 0;
  const coverPreview = photos[0]?.previewUrl || (isEditing && form.photos?.[0] ? apiAssetUrl(form.photos[0]) : "");

  const clearFieldError = (key) => {
    setFieldErrors((current) => {
      if (!current[key]) return current;
      const next = { ...current };
      delete next[key];
      return next;
    });
  };

  const errorId = (key) => `project-create-error-${key.replace(/[^a-zA-Z0-9_-]/g, "-")}`;
  const validationProps = (key) => ({
    "aria-invalid": fieldErrors[key] ? "true" : undefined,
    "aria-describedby": fieldErrors[key] ? errorId(key) : undefined
  });
  const renderFieldError = (key) => fieldErrors[key] ? (
    <small id={errorId(key)} className="project-create-field-error" role="alert">{fieldErrors[key]}</small>
  ) : null;

  const updateSetup = (event) => {
    const { name, type, checked, value } = event.target;
    setProjectSetup((current) => ({ ...current, [name]: type === "checkbox" ? checked : value }));
    clearFieldError(name);
  };

  const updateCoreField = (event) => {
    updateField(event);
    clearFieldError(event.target.name);
  };

  const updateList = (listName, index, field, value) => {
    setProjectSetup((current) => ({
      ...current,
      [listName]: current[listName].map((item, itemIndex) => (
        itemIndex === index ? { ...item, [field]: value } : item
      ))
    }));
    clearFieldError(`${listName}.${index}.${field}`);
  };

  const addListItem = (listName, item) => {
    setProjectSetup((current) => ({ ...current, [listName]: [...current[listName], item] }));
  };

  const removeListItem = (listName, index) => {
    setProjectSetup((current) => ({
      ...current,
      [listName]: current[listName].filter((_, itemIndex) => itemIndex !== index)
    }));
    setFieldErrors((current) => Object.fromEntries(
      Object.entries(current).filter(([key]) => !key.startsWith(`${listName}.`))
    ));
  };

  const applyPreset = (presetKey) => {
    const preset = presets[presetKey];
    setFieldErrors({});
    setProjectSetup((current) => ({
      ...current,
      dealType: preset.setup.dealType,
      sector: preset.setup.sector
    }));
    setForm((current) => ({
      ...current,
      category: preset.setup.sector === "Agriculture" ? "Farmland"
        : preset.setup.sector === "Residential" ? "Real Estate"
          : preset.setup.sector === "Solar" ? "Energy" : "Commercial",
      projectType: preset.setup.dealType === "Revenue Lease" ? "Leasing" : "Ownership"
    }));
  };

  const updateLandArea = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    clearFieldError(name);
  };

  const inputProps = (name, value, onChange, extras = {}) => ({
    name,
    value,
    onChange,
    ...validationProps(name),
    ...extras
  });

  const handleValidatedSubmit = (event) => {
    event.preventDefault();
    if (documentError) {
      event.currentTarget.querySelector(".project-create-document-error")?.scrollIntoView({
        behavior: "smooth",
        block: "center"
      });
      return;
    }

    const errors = {};
    const addError = (key, message) => { errors[key] = message; };
    const finiteNumber = (value) => value !== "" && Number.isFinite(Number(value));

    if (!form.name.trim()) addError("name", "Enter a project title.");

    if (!finiteNumber(setup.baseValue) || Number(setup.baseValue) <= 0) {
      addError("baseValue", "Enter a base acquisition or lease value greater than zero.");
    }
    if (!finiteNumber(setup.currentValue) || Number(setup.currentValue) <= 0) {
      addError("currentValue", "Enter a current project value greater than zero.");
    }
    const storedMargin = Number(setup.platformMarginPct) || 0;
    const minimumMargin = isEditing ? Math.min(-100, storedMargin) : 0;
    const maximumMargin = Math.max(isEditing ? 100 : 25, storedMargin);
    if (!finiteNumber(setup.platformMarginPct) ||
      Number(setup.platformMarginPct) < minimumMargin ||
      Number(setup.platformMarginPct) > maximumMargin) {
      addError("platformMarginPct", `Enter a margin from ${minimumMargin}% to ${maximumMargin}%.`);
    }
    if (!finiteNumber(setup.unitPrice) || Number(setup.unitPrice) <= 0) {
      addError("unitPrice", "Enter a unit price greater than zero.");
    } else if (!errors.baseValue && !errors.platformMarginPct) {
      const projectedListingValue = Number(setup.baseValue) * (1 + Number(setup.platformMarginPct) / 100);
      const projectedUnitRatio = projectedListingValue / Number(setup.unitPrice);
      const nearestUnits = Math.round(projectedUnitRatio);
      const projectedUnits = Math.abs(projectedUnitRatio - nearestUnits) < 1e-8
        ? nearestUnits
        : Math.floor(projectedUnitRatio);
      if (projectedUnits < 1) {
        addError("unitPrice", "Unit price must not exceed the total listing value.");
      } else if (projectedUnits < Number(form.soldUnits || 0)) {
        addError("unitPrice", "Total units cannot be fewer than units already sold.");
      }
    }

    if (!finiteNumber(setup.tenureYears) || !Number.isInteger(Number(setup.tenureYears)) ||
      Number(setup.tenureYears) < 1 || Number(setup.tenureYears) > 99) {
      addError("tenureYears", "Enter a whole number of years from 1 to 99.");
    }
    if (setup.dealType === "Asset Ownership" &&
      (!finiteNumber(form.totalLandArea) || Number(form.totalLandArea) <= 0)) {
      addError("totalLandArea", "Enter a land area greater than zero.");
    }

    const optionalNumbers = [
      ["monthsTested", setup.monthsTested, "Enter a whole number of months, zero or greater.", true],
      ["grossRevenue", setup.grossRevenue, "Enter a revenue amount of zero or greater.", false],
      ["opsCost", setup.opsCost, "Enter an operating cost of zero or greater.", false],
      ["complianceCost", setup.complianceCost, "Enter a compliance reserve of zero or greater.", false],
      ["kycTransferFee", setup.kycTransferFee, "Enter a transfer fee of zero or greater.", false],
      ["noticeDays", setup.noticeDays, "Enter a whole number of days, zero or greater.", true]
    ];
    optionalNumbers.forEach(([key, value, message, wholeNumber]) => {
      if (value !== "" && (!finiteNumber(value) || Number(value) < 0 ||
        (wholeNumber && !Number.isInteger(Number(value))))) addError(key, message);
    });
    if (setup.buyBackEnabled) {
      if (!finiteNumber(setup.buyBackMonths) || !Number.isInteger(Number(setup.buyBackMonths)) ||
        Number(setup.buyBackMonths) < 12 || Number(setup.buyBackMonths) > 36) {
        addError("buyBackMonths", "Choose a buy-back window from 12 to 36 months.");
      }
      if (!finiteNumber(setup.lockInMonths) || !Number.isInteger(Number(setup.lockInMonths)) || Number(setup.lockInMonths) < 0) {
        addError("lockInMonths", "Enter a whole number of lock-in months, zero or greater.");
      }
    }

    if (form.pincode && !/^[1-9][0-9]{5}$/.test(form.pincode)) {
      addError("pincode", "Enter a valid 6-digit pincode.");
    }
    if (setup.coordinates.trim()) {
      const values = setup.coordinates.match(/-?\d+(?:\.\d+)?/g) || [];
      const latitude = Number(values[0]);
      const longitude = Number(values[1]);
      if (values.length < 2 || !Number.isFinite(latitude) || latitude < -90 || latitude > 90 ||
        !Number.isFinite(longitude) || longitude < -180 || longitude > 180) {
        addError("coordinates", "Enter latitude and longitude within valid ranges.");
      }
    }

    const isValidUrl = (value) => {
      if (!value.trim()) return true;
      try {
        const url = new URL(value);
        return url.protocol === "http:" || url.protocol === "https:";
      } catch {
        return false;
      }
    };
    if (!isValidUrl(setup.googleMapsUrl)) addError("googleMapsUrl", "Enter a valid http or https link.");
    setup.mediaGallery.forEach((item, index) => {
      const isUploadedMediaPath = item.url.startsWith("/uploads/") && !item.url.includes("..");
      if (!galleryMediaFiles[index] && !isUploadedMediaPath && !isValidUrl(item.url)) {
        addError(`mediaGallery.${index}.url`, "Enter a valid http or https link.");
      }
    });
    setup.documentsVault.forEach((item, index) => {
      const isUploadedDocumentPath = item.url.startsWith("/uploads/") && !item.url.includes("..");
      if (!vaultDocumentFiles[index] && !isUploadedDocumentPath && !isValidUrl(item.url)) {
        addError(`documentsVault.${index}.url`, "Enter a valid http or https link.");
      }
    });

    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      const formElement = event.currentTarget;
      requestAnimationFrame(() => {
        const firstInvalid = formElement.querySelector('[aria-invalid="true"]');
        firstInvalid?.scrollIntoView({ behavior: "smooth", block: "center" });
        firstInvalid?.focus({ preventScroll: true });
      });
      return;
    }

    onSubmit(event);
  };

  return (
    <section className="project-create-page">
      <form className="project-create-form" noValidate onSubmit={handleValidatedSubmit}>
        <header className="project-create-toolbar">
          <div className="project-create-title">
            <div><span>Admin</span><span>/</span><span>Projects</span><span>/</span><strong>{isEditing ? "Edit Project" : "Add New Project"}</strong></div>
            <h1>{isEditing ? "Edit Project" : "Add New Project"}</h1>
          </div>
          <div className="project-create-actions-top">
            <div className="project-create-presets">
              <span>Presets:</span>
              {Object.entries(presets).map(([key, preset]) => (
                <button key={key} type="button" onClick={() => applyPreset(key)}>{preset.label}</button>
              ))}
            </div>
            <button type="submit" name="saveAction" value={isEditing ? "update" : "draft"} className="project-create-draft" disabled={saving}>
              {isEditing ? "Save Changes" : "Save Draft"}
            </button>
            <button type="submit" name="saveAction" value={isEditing ? "update" : "publish"} className="project-create-publish" disabled={saving}>
              {saving ? "Saving..." : isEditing ? "Update Project" : "Publish Project"}
            </button>
          </div>
        </header>

        <div className="project-create-layout">
          <div className="project-create-main">
            <ProjectCard number="1" title="Basic Project Information" subtitle="Core listing identity">
              <div>
                <span className="project-create-label">Deal Type (Universal Framework)</span>
                <div className="project-create-deal-types">
                  {[
                    ["Asset Ownership", "Land-backed ownership with periodic income and appreciation."],
                    ["Revenue Lease", "Operating revenue share with a fixed lease."]
                  ].map(([value, description]) => (
                    <label className={setup.dealType === value ? "is-selected" : ""} key={value}>
                      <input
                        type="radio"
                        name="dealType"
                        value={value}
                        checked={setup.dealType === value}
                        onChange={updateSetup}
                      />
                      <span><strong>{value}</strong><small>{description}</small></span>
                    </label>
                  ))}
                </div>
              </div>
              <div className="project-create-grid project-create-grid-three">
                <label>Sector Tag
                  <select {...inputProps("sector", setup.sector, updateSetup)}>
                    {["Agriculture", "Solar", "Residential", "Commercial", "Restaurant", "Petrol Pump", "Hospitality", "Other"].map((item) => <option key={item}>{item}</option>)}
                  </select>
                </label>
                <label>Listing Status
                  <select name="status" value={form.status} onChange={updateCoreField}>
                    {["Active", "Inactive", "Draft", "Upcoming", "Fully Funded"].map((item) => <option key={item}>{item}</option>)}
                  </select>
                </label>
                <label>Project Title *
                  <input {...validationProps("name")} name="name" value={form.name} onChange={updateCoreField} required placeholder="e.g., Agriculture Land — 1 Acre" />
                  {renderFieldError("name")}
                </label>
              </div>
              <label>Short Tagline / Location Summary
                <input {...inputProps("locationSummary", setup.locationSummary, updateSetup)} placeholder="e.g., Nekkonda, Warangal District, Telangana" />
              </label>
              <label>Detailed Description
                <textarea name="description" rows="3" value={form.description} onChange={updateCoreField} placeholder="Describe the asset, revenue model, track record, and investor highlights." />
              </label>
            </ProjectCard>

            <ProjectCard number="2" title="Financials & Track Record" subtitle="Transparent pricing & profit math">
              <div className="project-create-grid project-create-grid-financials">
                <label>Base Acquisition / Lease Value (₹)
                  <input {...inputProps("baseValue", setup.baseValue, updateSetup, { type: "number", min: "1", step: "1000", required: true })} />
                  {renderFieldError("baseValue")}
                </label>
                <label>Current Value (₹)
                  <input {...inputProps("currentValue", setup.currentValue, updateSetup, { type: "number", min: "1", step: "1000", required: true })} />
                  {renderFieldError("currentValue")}
                  <small className="project-create-note">Independent project value; it may differ from the listing value.</small>
                </label>
                <label>Platform Margin %
                  <div className="project-create-margin">
                    <input {...inputProps("platformMarginPct", setup.platformMarginPct, updateSetup, {
                      type: "number",
                      min: isEditing ? Math.min(-100, Number(setup.platformMarginPct) || 0) : 0,
                      max: Math.max(isEditing ? 100 : 25, Number(setup.platformMarginPct) || 0),
                      step: "0.5"
                    })} />
                    {[0, 5, 10].map((value) => (
                      <button key={value} type="button" onClick={() => {
                        setProjectSetup((current) => ({ ...current, platformMarginPct: String(value) }));
                        clearFieldError("platformMarginPct");
                      }}>{value}%</button>
                    ))}
                  </div>
                  {renderFieldError("platformMarginPct")}
                </label>
                <label>Unit Price (₹)
                  <input {...inputProps("unitPrice", setup.unitPrice, updateSetup, { type: "number", min: "1", step: "1000", required: true })} />
                  {renderFieldError("unitPrice")}
                </label>
                <label>Payout Frequency
                  <select {...inputProps("payoutFrequency", setup.payoutFrequency, updateSetup)}>
                    {["Monthly", "Quarterly", "Half-Yearly", "Yearly"].map((item) => <option key={item}>{item}</option>)}
                  </select>
                </label>
              </div>
              <div className="project-create-stats">
                <div><small>Total Listing Value</small><strong>{formatINR(totalListingValue)}</strong></div>
                <div><small>Total Fractional Units</small><strong>{totalUnits.toLocaleString("en-IN")}</strong></div>
                <div><small>Estimated Net Yield</small><strong>{annualYield.toFixed(2)}% p.a.</strong></div>
              </div>
              <div className="project-create-divider">
                <div className="project-create-subheading">
                  <h3>Track Record Verification (Monthly Average)</h3>
                  <span>Calculated from entered revenue and operating costs</span>
                </div>
                <div className="project-create-grid project-create-grid-four">
                  <label>Months Tested
                    <input {...inputProps("monthsTested", setup.monthsTested, updateSetup, { type: "number", min: "0", step: "1" })} />
                    {renderFieldError("monthsTested")}
                  </label>
                  <label>Gross Revenue / Mo (₹)
                    <input {...inputProps("grossRevenue", setup.grossRevenue, updateSetup, { type: "number", min: "0", step: "500" })} />
                    {renderFieldError("grossRevenue")}
                  </label>
                  <label>Ops & Maint. / Mo (₹)
                    <input {...inputProps("opsCost", setup.opsCost, updateSetup, { type: "number", min: "0", step: "500" })} />
                    {renderFieldError("opsCost")}
                  </label>
                  <label>Compliance / Mo (₹)
                    <input {...inputProps("complianceCost", setup.complianceCost, updateSetup, { type: "number", min: "0", step: "500" })} />
                    {renderFieldError("complianceCost")}
                  </label>
                </div>
              </div>
              <div className="project-create-profit-bar">
                <span><strong>Distributable Net Profit / Mo:</strong> {formatINR(netMonthly)}</span>
                <span><strong>Est. Net Payout / Unit ({setup.payoutFrequency}):</strong> {formatINR(netPerUnitCycle)}</span>
              </div>
            </ProjectCard>

            {setup.dealType === "Asset Ownership" && (
              <ProjectCard number="3" title="Land Area & Auto-Unit Conversion" subtitle="Telangana / India Standard">
                <div className="project-create-grid project-create-grid-land">
                  <label>Total Land Area (enter directly from deed)
                    <input {...inputProps("totalLandArea", form.totalLandArea, updateLandArea, { type: "number", min: "0.01", step: "any", required: true })} />
                    {renderFieldError("totalLandArea")}
                  </label>
                  <label>Unit Selector
                    <select {...inputProps("landAreaUnit", form.landAreaUnit, updateLandArea)}>
                      {["Acres", "Guntas", "Sq. Yards", "Sq. Ft."].map((unit) => <option key={unit}>{unit}</option>)}
                    </select>
                  </label>
                  <div className="project-create-land-facts">
                    <div><small>Total Sq. Yards</small><strong>{totalSqYards.toLocaleString("en-IN", { maximumFractionDigits: 2 })} sq yd</strong></div>
                    <div><small>Acres / Guntas</small><strong>{acres} Ac {guntas.toLocaleString("en-IN", { maximumFractionDigits: 1 })} Gt</strong></div>
                    <div><small>Total Sq. Feet</small><strong>{Math.round(totalSqFeet).toLocaleString("en-IN")} sq ft</strong></div>
                    <div className="is-highlighted"><small>Share / Unit</small><strong>{sharePerUnit.toFixed(2)} sq yd</strong><small>{(sharePerUnit * 9).toFixed(1)} sq ft</small></div>
                  </div>
                </div>
                <p className="project-create-note">1 Acre = 4,840 Sq. Yards = 40 Guntas · 1 Gunta = 121 Sq. Yards · 1 Sq. Yard = 9 Sq. Feet.</p>
              </ProjectCard>
            )}

            <ProjectCard number="4" title="Tenure, Exit & Resale-to-Buyback Window" subtitle="Liquidity & transfer rules">
              <div className="project-create-grid project-create-grid-four">
                <label>Tenure Basis
                  <select {...inputProps("tenureBasis", setup.tenureBasis, updateSetup)}>
                    {["Holding Period", "Building Age", "Lease Period"].map((item) => <option key={item}>{item}</option>)}
                  </select>
                </label>
                <label>Duration (Years)
                  <input {...inputProps("tenureYears", setup.tenureYears, updateSetup, { type: "number", min: "1", max: "99", step: "1", required: true })} />
                  {renderFieldError("tenureYears")}
                </label>
                <label>KYC / Transfer Fee (₹)
                  <input {...inputProps("kycTransferFee", setup.kycTransferFee, updateSetup, { type: "number", min: "0", step: "100" })} />
                  {renderFieldError("kycTransferFee")}
                </label>
              </div>
              <div className="project-create-toggle-grid">
                <label><input type="checkbox" name="buyBackEnabled" checked={setup.buyBackEnabled} onChange={updateSetup} /><span><strong>Enable Company Buy-Back Guarantee</strong><small>Subject to terms, lock-in period, and valuation agreement.</small></span></label>
                <label><input type="checkbox" name="tenantPriority" checked={setup.tenantPriority} onChange={updateSetup} /><span><strong>Enable Tenant First Priority Occupancy</strong><small>Ideal for residential houses and commercial rentals.</small></span></label>
              </div>
              <div className={`project-create-buyback${setup.buyBackEnabled ? "" : " is-disabled"}`}>
                <div className="project-create-subheading">
                  <div><h3>Resale-to-Buyback Window (12–36 Months)</h3><span>If a platform buyer is unavailable within this window, company buy-back terms apply.</span></div>
                  <label>Months
                    <input {...inputProps("buyBackMonths", setup.buyBackMonths, updateSetup, { type: "number", min: "12", max: "36", step: "1", disabled: !setup.buyBackEnabled })} />
                    {renderFieldError("buyBackMonths")}
                  </label>
                </div>
                <input className="project-create-range" {...inputProps("buyBackMonths", setup.buyBackMonths, updateSetup, { type: "range", min: "12", max: "36", step: "1", disabled: !setup.buyBackEnabled })} />
                <div className="project-create-buyback-footer">
                  <div>{[12, 18, 24, 36].map((months) => (
                    <button type="button" key={months} className={Number(setup.buyBackMonths) === months ? "is-active" : ""} disabled={!setup.buyBackEnabled} onClick={() => setProjectSetup((current) => ({ ...current, buyBackMonths: String(months) }))}>{months} mo</button>
                  ))}</div>
                  <label>Lock-in (mo)
                    <input {...inputProps("lockInMonths", setup.lockInMonths, updateSetup, { type: "number", min: "0", disabled: !setup.buyBackEnabled })} />
                    {renderFieldError("lockInMonths")}
                  </label>
                  <label>Notice (days)
                    <input {...inputProps("noticeDays", setup.noticeDays, updateSetup, { type: "number", min: "0" })} />
                    {renderFieldError("noticeDays")}
                  </label>
                </div>
              </div>
              <label>Exit & Buy-Back Terms Summary
                <textarea {...inputProps("exitTerms", setup.exitTerms, updateSetup, { rows: "2" })} />
              </label>
            </ProjectCard>

            <ProjectCard number="5" title="Media Gallery & Geographical Location" subtitle="Photos, videos & map verification">
              <div className="project-create-default-video">
                <label>Default Project Video (single video shown on sector cards)
                  <input
                    type="file"
                    accept=".mp4,.webm,.mov"
                    onChange={selectDefaultVideo}
                    aria-label="Browse for the default project video"
                  />
                </label>
                <p className="project-create-note">Choose one video for sector cards. Other project videos remain available in project media.</p>
                {defaultVideoFile && (
                  <p className="project-create-gallery-file-name">
                    Selected: {defaultVideoFile.name}
                    <button type="button" onClick={() => setDefaultVideoFile(null)}>Clear selection</button>
                  </p>
                )}
                {form.defaultVideo && !defaultVideoFile && !deleteDefaultVideo && (
                  <div className="project-create-default-video-current">
                    <video
                      src={apiAssetUrl(form.defaultVideo)}
                      controls
                      preload="metadata"
                      aria-label="Current default project video"
                    />
                    <p className="project-create-gallery-file-name">
                      {form.defaultVideoName || "Current default video"}
                      <button type="button" onClick={() => setDeleteDefaultVideo(true)}>Remove video</button>
                    </p>
                  </div>
                )}
                {deleteDefaultVideo && (
                  <p className="project-create-gallery-file-name" role="status">
                    The default video will be removed when you save.
                    <button type="button" onClick={() => setDeleteDefaultVideo(false)}>Undo</button>
                  </p>
                )}
                {defaultVideoError && <p className="project-form-error" role="alert">{defaultVideoError}</p>}
              </div>
              <div className="project-create-subheading">
                <h3>Project Media (First item = Cover)</h3>
                <button type="button" onClick={() => addListItem("mediaGallery", { title: "", type: "Image", url: "" })}>+ Add Media</button>
              </div>
              <div className="project-create-repeat-list">
                {setup.mediaGallery.map((item, index) => (
                  <div className="project-create-repeat-row" key={`media-${index}`}>
                    <label>Caption / Title
                      <input value={item.title} onChange={(event) => updateList("mediaGallery", index, "title", event.target.value)} />
                    </label>
                    <label>Media Type
                      <select value={item.type} onChange={(event) => {
                        clearGalleryMedia(index);
                        updateList("mediaGallery", index, "type", event.target.value);
                      }}>
                        {["Image", "Video", "YouTube Link"].map((type) => <option key={type}>{type}</option>)}
                      </select>
                    </label>
                    <label>{item.type === "YouTube Link" ? "Media URL" : "Media URL or Browse File"}
                      <input
                        type="text"
                        inputMode="url"
                        value={item.url}
                        onChange={(event) => updateList("mediaGallery", index, "url", event.target.value)}
                        placeholder="https://"
                        {...validationProps(`mediaGallery.${index}.url`)}
                      />
                      {renderFieldError(`mediaGallery.${index}.url`)}
                      {item.type !== "YouTube Link" && (
                        <>
                          <input
                            className="project-create-gallery-file"
                            type="file"
                            accept={item.type === "Image" ? ".jpg,.jpeg,.png,.webp" : ".mp4,.webm,.mov"}
                            onChange={(event) => selectGalleryMedia(event, index)}
                            aria-label={`Browse ${item.type.toLowerCase()} file for media row ${index + 1}`}
                          />
                          {galleryMediaFiles[index] && (
                            <span className="project-create-gallery-file-name">
                              {galleryMediaFiles[index].name}
                              <button type="button" onClick={() => clearGalleryMedia(index)}>Clear file</button>
                            </span>
                          )}
                        </>
                      )}
                    </label>
                    <button type="button" className="project-create-remove-row" onClick={() => {
                      removeGalleryMedia(index);
                      removeListItem("mediaGallery", index);
                    }} aria-label={`Remove media row ${index + 1}`}>×</button>
                  </div>
                ))}
              </div>
              {isEditing ? (
                <ProjectEditMedia
                  form={form}
                  photos={photos}
                  videos={videos}
                  photoReplacements={photoReplacements}
                  photoRemovals={photoRemovals}
                  videoRemovals={videoRemovals}
                  unavailablePhotoIndexes={unavailablePhotoIndexes}
                  addMedia={addMedia}
                  removeMedia={removeMedia}
                  handlePhotoReplacement={handlePhotoReplacement}
                  clearPhotoReplacement={clearPhotoReplacement}
                  removeExistingPhoto={removeExistingPhoto}
                  restoreExistingPhoto={restoreExistingPhoto}
                  removeExistingVideo={removeExistingVideo}
                  restoreExistingVideo={restoreExistingVideo}
                  setUnavailablePhotoIndexes={setUnavailablePhotoIndexes}
                  mediaError={mediaError}
                />
              ) : (
                <>
                  <div className="project-create-upload-grid">
                    <label>Upload Project Photos
                      <input type="file" accept=".jpg,.jpeg,.png,.webp" multiple onChange={(event) => addMedia(event, "photo")} />
                    </label>
                    <label>Upload Project Videos
                      <input type="file" accept=".mp4,.webm,.mov" multiple onChange={(event) => addMedia(event, "video")} />
                    </label>
                  </div>
                  {(photos.length > 0 || videos.length > 0) && (
                    <div className="project-media-grid project-create-media-previews">
                      {photos.map(({ file, key, previewUrl }) => (
                        <figure className="project-media-item" key={key}>
                          <img src={previewUrl} alt={`Preview of ${file.name}`} />
                          <figcaption>{file.name}</figcaption>
                          <button type="button" className="project-media-remove" onClick={() => removeMedia("photo", key)}>Remove photo</button>
                        </figure>
                      ))}
                      {videos.map(({ file, key, previewUrl }) => (
                        <figure className="project-media-item" key={key}>
                          <video src={previewUrl} controls preload="metadata" aria-label={`Preview of ${file.name}`} />
                          <figcaption>{file.name}</figcaption>
                          <button type="button" className="project-media-remove" onClick={() => removeMedia("video", key)}>Remove video</button>
                        </figure>
                      ))}
                    </div>
                  )}
                  {mediaError && <p className="project-form-error" role="alert">{mediaError}</p>}
                </>
              )}

              <div className="project-create-divider">
                <h3 className="project-create-section-label">Geographical Location</h3>
                <label>Short Address / Survey Area
                  <input name="address" value={form.address} onChange={updateCoreField} />
                </label>
                <div className="project-create-grid project-create-grid-two">
                  <label>Street
                    <input name="street" value={form.street} onChange={updateCoreField} />
                  </label>
                  <label>City
                    <input name="city" value={form.city} onChange={updateCoreField} />
                  </label>
                  <label>Pincode
                    <input {...validationProps("pincode")} name="pincode" inputMode="numeric" maxLength="6" value={form.pincode} onChange={updateCoreField} />
                    {renderFieldError("pincode")}
                  </label>
                  <label>Latitude / Longitude
                    <input {...inputProps("coordinates", setup.coordinates, updateSetup, { placeholder: "e.g., 17.8781, 79.8741" })} />
                    {renderFieldError("coordinates")}
                  </label>
                  <label className="project-create-grid-full">Google Maps Embed / Share Link
                    <input {...inputProps("googleMapsUrl", setup.googleMapsUrl, updateSetup, { type: "url", placeholder: "https://maps.google.com/..." })} />
                    {renderFieldError("googleMapsUrl")}
                  </label>
                  <label className="project-create-grid-full">Location Summary
                    <input {...inputProps("fullAddress", setup.fullAddress, updateSetup, { placeholder: "Full site address / survey area" })} />
                  </label>
                </div>
              </div>

              <div className="project-create-divider">
                <div className="project-create-subheading">
                  <h3>Nearby Landmark Distances</h3>
                  <button type="button" onClick={() => addListItem("nearbyLandmarks", { name: "", distance: "" })}>+ Add Landmark</button>
                </div>
                <div className="project-create-repeat-list">
                  {setup.nearbyLandmarks.map((item, index) => (
                    <div className="project-create-repeat-row project-create-landmark-row" key={`landmark-${index}`}>
                      <label>Landmark Name
                        <input value={item.name} onChange={(event) => updateList("nearbyLandmarks", index, "name", event.target.value)} placeholder="e.g., NH-163" />
                      </label>
                      <label>Distance
                        <input value={item.distance} onChange={(event) => updateList("nearbyLandmarks", index, "distance", event.target.value)} placeholder="e.g., 4.2 km" />
                      </label>
                      <button type="button" className="project-create-remove-row" onClick={() => removeListItem("nearbyLandmarks", index)} aria-label={`Remove landmark ${index + 1}`}>×</button>
                    </div>
                  ))}
                </div>
              </div>
            </ProjectCard>

            <ProjectCard number="6" title="Documents & Previous Links Vault" subtitle="Controlled access to supporting materials">
              <div className="project-create-subheading">
                <h3>Project Documents</h3>
                <button type="button" onClick={() => addListItem("documentsVault", { title: "", type: "PDF / Document", category: "Legal / Title", visibility: "Public", url: "" })}>+ Add Document</button>
              </div>
              <div className="project-create-documents">
                {setup.documentsVault.map((item, index) => (
                  <div className="project-create-document-row" key={`document-${index}`}>
                    <div className="project-create-grid project-create-grid-three">
                      <label>Document Title
                        <input value={item.title} onChange={(event) => updateList("documentsVault", index, "title", event.target.value)} />
                      </label>
                      <label>Document Type
                        <select value={item.type} onChange={(event) => {
                          clearVaultDocument(index);
                          updateList("documentsVault", index, "type", event.target.value);
                        }}>
                          {["PDF / Document", "External Link"].map((type) => <option key={type}>{type}</option>)}
                        </select>
                      </label>
                      <label>Category
                        <select value={item.category} onChange={(event) => updateList("documentsVault", index, "category", event.target.value)}>
                          {["Legal / Title", "Financial Track Record", "Agreement", "Previous Phase / News"].map((category) => <option key={category}>{category}</option>)}
                        </select>
                      </label>
                    </div>
                    <div className="project-create-grid project-create-grid-two">
                      <label>Document URL or File Path
                        <input
                          type="text"
                          inputMode="url"
                          value={item.url}
                          onChange={(event) => updateList("documentsVault", index, "url", event.target.value)}
                          placeholder="https://"
                          {...validationProps(`documentsVault.${index}.url`)}
                        />
                        {renderFieldError(`documentsVault.${index}.url`)}
                        {item.type === "PDF / Document" && (
                          <>
                            <input
                              className="project-create-gallery-file"
                              type="file"
                              accept=".pdf,.doc,.docx"
                              onChange={(event) => {
                                selectVaultDocument(event, index);
                                clearFieldError(`documentsVault.${index}.url`);
                              }}
                              aria-label={`Browse document file for row ${index + 1}`}
                            />
                            {vaultDocumentFiles[index] && (
                              <span className="project-create-gallery-file-name">
                                {vaultDocumentFiles[index].name}
                                <button type="button" onClick={(event) => {
                                  event.preventDefault();
                                  event.stopPropagation();
                                  clearVaultDocument(index);
                                }}>Clear file</button>
                              </span>
                            )}
                          </>
                        )}
                      </label>
                      <label>Visibility
                        <select value={item.visibility} onChange={(event) => updateList("documentsVault", index, "visibility", event.target.value)}>
                          <option>Public</option>
                          <option>Login/KYC Required</option>
                        </select>
                      </label>
                    </div>
                    <button type="button" className="project-create-remove-row" onClick={() => {
                      removeVaultDocument(index);
                      removeListItem("documentsVault", index);
                    }} aria-label={`Remove document ${index + 1}`}>Remove document</button>
                  </div>
                ))}
              </div>
              {documentError && <p className="project-form-error project-create-document-error" role="alert">{documentError}</p>}
              <p className="project-create-note">Public documents appear to all visitors. Login/KYC Required documents remain restricted until investor KYC is approved.</p>

              <details className="project-create-existing-details">
                <summary>Sale Deed Details</summary>
                <p className="project-deed-hint">These are saved with the project and appear in the investor's Documents.</p>
                <div className="project-create-grid project-create-grid-two">
                  {[
                    ["surveyNumbers", "Survey No(s)."],
                    ["mandal", "Mandal"],
                    ["subRegistrarOffice", "Sub-Registrar Office"],
                    ["boundaryNorth", "Boundary - North"],
                    ["boundarySouth", "Boundary - South"],
                    ["boundaryEast", "Boundary - East"],
                    ["boundaryWest", "Boundary - West"],
                    ["linkDocNumber", "Title / Link Document No."],
                    ["linkDocDate", "Title / Link Document Date"],
                    ["khataPassbookNo", "Khata / Passbook No."],
                    ["ecNumber", "Encumbrance Certificate No."],
                    ["ecPeriod", "EC Period"],
                    ["boardResolutionDate", "Board Resolution / Authority Letter Date"],
                    ["locationSketchRef", "Location Sketch / Survey Map Ref."],
                    ["cooperationDays", "Mutation Cooperation Period (days)"]
                  ].map(([name, label]) => (
                    <label key={name}>{label}
                      <input name={name} type={name.includes("Date") ? "date" : "text"} value={form[name] || ""} onChange={updateCoreField} />
                    </label>
                  ))}
                </div>
                <DocumentTemplate
                  project={form}
                  showInvestor={false}
                  autoFill={false}
                  showPreview={false}
                  selectedDocument={projectDocument}
                  onDocumentChange={(file) => { setProjectDocument(file); setDeleteProjectDocument(false); }}
                  onDeleteDocument={() => { setProjectDocument(null); setDeleteProjectDocument(true); }}
                />
              </details>
            </ProjectCard>
          </div>

          <aside className="project-create-sidebar">
            <section className="project-create-summary">
              <header><div><h2>Live Auto-Calculator</h2><p>Real-time deal economics</p></div><span>Live Sync</span></header>
              <dl>
                <div><dt>Base Value</dt><dd>{formatINR(baseValue)}</dd></div>
                <div><dt>Current Value</dt><dd>{formatINR(currentValue)}</dd></div>
                <div><dt>Platform Margin ({marginPct}%)</dt><dd>+ {formatINR(marginAmount)}</dd></div>
                <div className="is-emphasized"><dt>Total Listing Value</dt><dd>{formatINR(totalListingValue)}</dd></div>
                <div><dt>Total Fractional Units</dt><dd>{totalUnits.toLocaleString("en-IN")} units</dd></div>
                {setup.dealType === "Asset Ownership" && <div><dt>Land Share / Unit</dt><dd>{sharePerUnit.toFixed(2)} sq yd</dd></div>}
                <div><dt>Net Profit / Cycle</dt><dd>{formatINR(netCycle)}</dd></div>
                <div className="is-emphasized"><dt>Est. Annualized Net Yield</dt><dd>{annualYield.toFixed(2)}% p.a.</dd></div>
              </dl>
            </section>
            <section className="project-create-investor-preview">
              <header><span>Mini Investor Card Preview</span><b>{form.status}</b></header>
              <div className="project-create-preview-cover">
                {coverPreview && <img src={coverPreview} alt="" />}
                <div><span>{setup.sector}</span><span>{setup.dealType}</span><h3>{form.name || "Untitled Project"}</h3><p>{setup.locationSummary || "Location pending"}</p></div>
              </div>
              <div className="project-create-preview-body">
                <div className="project-create-preview-badges">
                  {setup.buyBackEnabled && <span>Buy-Back: {setup.buyBackMonths} Mo</span>}
                  {setup.tenantPriority && <span>Tenant First Priority</span>}
                </div>
                <div className="project-create-preview-metrics">
                  <div><small>Unit Price</small><strong>{formatINR(unitPrice)}</strong></div>
                  <div><small>Payout Cycle</small><strong>{setup.payoutFrequency}</strong></div>
                  <div><small>Est. Net Yield</small><strong>{annualYield.toFixed(2)}%</strong></div>
                  <div><small>Tenure</small><strong>{setup.tenureYears || 0} Years</strong></div>
                </div>
                <div className="project-create-preview-progress"><span>Funding Progress</span><b>0% (0 / {totalUnits.toLocaleString("en-IN")})</b><i><span /></i></div>
                <button type="button" disabled>Invest Now — {formatINR(unitPrice)}/unit</button>
              </div>
            </section>
          </aside>
        </div>
        {error && <p className="project-form-error" role="alert">{error}</p>}
        <footer className="project-create-footer">
          <button type="button" className="project-create-draft" onClick={onCancel} disabled={saving}>Cancel</button>
          <button type="submit" value={isEditing ? "update" : "publish"} className="project-create-publish" disabled={saving}>
            {saving ? "Saving..." : isEditing ? "Save Changes" : "Create Project"}
          </button>
        </footer>
      </form>
    </section>
  );
}

export default ProjectCreateForm;
