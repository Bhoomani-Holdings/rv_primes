import DocumentTemplate from "../../../components/DocumentTemplate/DocumentTemplate";
import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import ProjectOverview from "../../../components/ProjectOverview/ProjectOverview";
import { createProject, getProjects, updateProject } from "../../../services/dashboardService";
import { apiAssetUrl } from "../../../config/api";
import { ROUTES } from "../../../routes/routesPath";
import { formatExpectedROI } from "../../../utils/formatExpectedROI";
import {
  AREA_UNITS,
  SQ_METERS_PER_UNIT,
  buildUnitList,
  calculateForUnits,
  filterUnitList,
  getAreaPerUnit,
  parsePositive,
  sanitizeNumberInput
} from "./landCalculator";
import ProjectCreateForm from "./ProjectCreateForm";
import { createEmptyProjectSetup, createProjectSetupFromProject } from "./projectCreateSetup";
import "./projects.css";

const emptyForm = {
  name: "",
  description: "",
  category: "",
  projectType: "",
  totalUnits: "",
  soldUnits: "0",
  initialValue: "",
  currentValue: "",
  expectedROI: "",
  tenure: "",
  totalLandArea: "",
  landAreaUnit: "Sq. Ft.",
  status: "Active",
  latitude: "",
  longitude: "",
  address: "",
  street: "",
  city: "",
  pincode: "",
  // Sale Deed details - shown live in the Sale Deed template at the bottom of this form
  surveyNumbers: "",
  mandal: "",
  subRegistrarOffice: "",
  boundaryNorth: "",
  boundarySouth: "",
  boundaryEast: "",
  boundaryWest: "",
  linkDocNumber: "",
  linkDocDate: "",
  khataPassbookNo: "",
  ecNumber: "",
  ecPeriod: "",
  boardResolutionDate: "",
  locationSketchRef: "",
  cooperationDays: ""
};

const formatNumber = (value, digits = 4) => (
  Number.isFinite(value) ? new Intl.NumberFormat("en-IN", { maximumFractionDigits: digits }).format(value) : "-"
);

const formatINR = (value) => new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 2
}).format(value);

const getMediaKey = (file) => `${file.name}:${file.size}:${file.lastModified}`;

const sectorCategory = {
  Agriculture: "Farmland",
  Solar: "Energy",
  Residential: "Real Estate",
  Commercial: "Commercial",
  Restaurant: "Commercial",
  "Petrol Pump": "Commercial",
  Hospitality: "Commercial",
  Other: "Real Estate"
};

const numericValue = (value) => {
  const parsed = Number(value);
  return value !== "" && Number.isFinite(parsed) ? parsed : 0;
};

const parseCoordinatePair = (coordinates) => {
  const values = String(coordinates || "").match(/-?\d+(?:\.\d+)?/g) || [];
  if (values.length < 2) return { latitude: null, longitude: null };
  let latitude = Number(values[0]);
  let longitude = Number(values[1]);
  if (/[Ss]/.test(coordinates)) latitude = -Math.abs(latitude);
  if (/[Ww]/.test(coordinates)) longitude = -Math.abs(longitude);
  return { latitude, longitude };
};

const buildConfiguredProject = (form, setup, requestedAction) => {
  const baseValue = numericValue(setup.baseValue);
  const currentValue = numericValue(setup.currentValue);
  const platformMarginPct = numericValue(setup.platformMarginPct);
  const platformMarginAmount = baseValue * platformMarginPct / 100;
  const totalListingValue = baseValue + platformMarginAmount;
  const unitPrice = numericValue(setup.unitPrice);
  const calculatedUnits = unitPrice > 0 ? totalListingValue / unitPrice : 0;
  const nearestUnitCount = Math.round(calculatedUnits);
  const totalUnits = unitPrice > 0
    ? Math.abs(calculatedUnits - nearestUnitCount) < 1e-8 ? nearestUnitCount : Math.floor(calculatedUnits)
    : 0;
  const cycleMonths = { Monthly: 1, Quarterly: 3, "Half-Yearly": 6, Yearly: 12 }[setup.payoutFrequency] || 1;
  const grossRevenue = numericValue(setup.grossRevenue);
  const operationsCost = numericValue(setup.opsCost);
  const complianceCost = numericValue(setup.complianceCost);
  const netMonthly = Math.max(0, grossRevenue - operationsCost - complianceCost);
  const netCycle = netMonthly * cycleMonths;
  const netPerUnitCycle = totalUnits > 0 ? netCycle / totalUnits : 0;
  const annualYield = totalListingValue > 0 ? netMonthly * 12 / totalListingValue * 100 : 0;
  const dealType = setup.dealType;
  const projectType = dealType === "Revenue Lease" ? "Leasing" : "Ownership";
  const category = sectorCategory[setup.sector] || "Real Estate";
  const status = requestedAction === "draft"
    ? "Draft"
    : requestedAction === "publish" && form.status === "Draft" ? "Active" : form.status;
  const coordinates = parseCoordinatePair(setup.coordinates);
  const landArea = projectType === "Ownership" || requestedAction === "update"
    ? numericValue(form.totalLandArea)
    : 0;
  const landAreaUnit = form.landAreaUnit || "Sq. Ft.";
  const landSqMeters = landArea * (SQ_METERS_PER_UNIT[landAreaUnit] || 0);
  const landSqYards = landSqMeters / SQ_METERS_PER_UNIT["Sq. Yards"];
  const tenureYears = numericValue(setup.tenureYears);
  const configuration = {
    meta: { action: status === "Draft" ? "Draft" : "Published", status, generatedAt: new Date().toISOString() },
    project: {
      title: form.name.trim(),
      dealType,
      sector: setup.sector,
      locationSummary: setup.locationSummary.trim(),
      description: form.description.trim()
    },
    financials: {
      baseValueINR: baseValue,
      platformMarginPct,
      platformMarginAmountINR: platformMarginAmount,
      totalListingValueINR: totalListingValue,
      currentValueINR: currentValue,
      unitPriceINR: unitPrice,
      totalUnits,
      payoutFrequency: setup.payoutFrequency,
      trackRecord: {
        monthsTested: numericValue(setup.monthsTested),
        observedMonthlyGrossRevenueINR: grossRevenue,
        monthlyOpsMaintenanceINR: operationsCost,
        monthlyComplianceReserveINR: complianceCost,
        distributableNetProfitMonthlyINR: netMonthly,
        distributableNetProfitPerCycleINR: netCycle,
        estimatedPayoutPerUnitPerCycleINR: Number(netPerUnitCycle.toFixed(2)),
        estimatedAnnualizedNetYieldPct: Number(annualYield.toFixed(2))
      }
    },
    landDetails: projectType === "Ownership" ? {
      inputAreaValue: landArea,
      inputAreaUnit: landAreaUnit,
      convertedTotalSqYards: Number(landSqYards.toFixed(2)),
      convertedTotalSqFeet: Math.round(landSqYards * 9),
      undividedSharePerUnitSqYards: Number((totalUnits ? landSqYards / totalUnits : 0).toFixed(4)),
      undividedSharePerUnitSqFeet: Number((totalUnits ? landSqYards * 9 / totalUnits : 0).toFixed(2))
    } : null,
    tenureAndExit: {
      tenureBasis: setup.tenureBasis,
      durationYears: tenureYears,
      buyBackGuaranteeEnabled: Boolean(setup.buyBackEnabled),
      tenantFirstPriorityEnabled: Boolean(setup.tenantPriority),
      resaleToBuybackRangeMonths: {
        min: 12,
        max: 36,
        selectedMonths: numericValue(setup.buyBackMonths)
      },
      minimumLockInMonths: numericValue(setup.lockInMonths),
      noticePeriodDays: numericValue(setup.noticeDays),
      kycTransferFeeINR: numericValue(setup.kycTransferFee),
      exitTermsSummary: setup.exitTerms.trim()
    },
    location: {
      fullAddress: setup.fullAddress.trim() || form.address.trim(),
      googleMapsUrl: setup.googleMapsUrl.trim(),
      coordinates: setup.coordinates.trim(),
      nearbyLandmarks: setup.nearbyLandmarks.filter((item) => item.name.trim() || item.distance.trim())
    },
    mediaGallery: setup.mediaGallery.filter((item) => item.title.trim() || item.url.trim()),
    documentsVault: setup.documentsVault.filter((item) => item.title.trim() || item.url.trim())
  };

  return {
    ...form,
    name: form.name.trim(),
    description: form.description.trim(),
    category,
    projectType,
    totalUnits,
    soldUnits: numericValue(form.soldUnits),
    availableUnits: totalUnits - numericValue(form.soldUnits),
    initialValue: baseValue,
    currentValue,
    expectedROI: Number(annualYield.toFixed(2)),
    tenure: tenureYears,
    pricePerUnit: unitPrice,
    totalLandArea: landArea,
    landAreaUnit,
    unitsPerArea: landArea > 0 ? totalUnits / landArea : null,
    status,
    latitude: coordinates.latitude,
    longitude: coordinates.longitude,
    address: (setup.fullAddress || form.address).trim(),
    city: form.city.trim() || setup.locationSummary.split(",")[0].trim(),
    location: form.city.trim() || setup.locationSummary.split(",")[0].trim(),
    configuration
  };
};

function ProjectsPage({ mode = "list", onProjectCreated = () => {}, onProjectUpdated = () => {}, basePath = ROUTES.ADMIN_PROJECTS, projectId: suppliedProjectId }) {
  const navigate = useNavigate();
  const { projectId: routeProjectId } = useParams();
  const projectId = suppliedProjectId ?? routeProjectId;
  const isEditor = mode !== "list";
  const [projects, setProjects] = useState([]);
  const [projectsLoading, setProjectsLoading] = useState(mode !== "create");
  const [projectsError, setProjectsError] = useState("");
  const [form, setForm] = useState(emptyForm);
  const [projectSetup, setProjectSetup] = useState(createEmptyProjectSetup);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [photos, setPhotos] = useState([]);
  const [galleryMediaFiles, setGalleryMediaFiles] = useState({});
  const [vaultDocumentFiles, setVaultDocumentFiles] = useState({});
  const [photoReplacements, setPhotoReplacements] = useState({});
  const [photoRemovals, setPhotoRemovals] = useState(new Set());
  const [unavailablePhotoIndexes, setUnavailablePhotoIndexes] = useState(new Set());
  const [videos, setVideos] = useState([]);
  const [videoRemovals, setVideoRemovals] = useState(new Set());
  const [defaultVideoFile, setDefaultVideoFile] = useState(null);
  const [deleteDefaultVideo, setDeleteDefaultVideo] = useState(false);
  const [defaultVideoError, setDefaultVideoError] = useState("");
  const [projectDocument, setProjectDocument] = useState(null);
  const [deleteProjectDocument, setDeleteProjectDocument] = useState(false);
  const [mediaError, setMediaError] = useState("");
  const [documentError, setDocumentError] = useState("");
  const previewUrls = useRef(new Set());

  useEffect(() => {
    if (mode === "create") {
      setProjectsLoading(false);
      setProjectsError("");
      return undefined;
    }

    let cancelled = false;

    setProjectsLoading(true);
    setProjectsError("");
    getProjects()
      .then((data) => {
        if (!cancelled) setProjects(data);
      })
      .catch(() => {
        if (!cancelled) setProjectsError("Unable to load projects");
      })
      .finally(() => {
        if (!cancelled) setProjectsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [mode]);

  useEffect(() => {
    if (mode === "create") {
      previewUrls.current.forEach((url) => URL.revokeObjectURL(url));
      previewUrls.current.clear();
      setForm(emptyForm);
      setProjectSetup(createEmptyProjectSetup());
      setPhotos([]);
      setGalleryMediaFiles({});
      setVaultDocumentFiles({});
      setVideos([]);
      setDefaultVideoFile(null);
      setDeleteDefaultVideo(false);
      setDefaultVideoError("");
      setPhotoReplacements({});
      setPhotoRemovals(new Set());
      setVideoRemovals(new Set());
      setUnavailablePhotoIndexes(new Set());
      setProjectDocument(null);
      setDeleteProjectDocument(false);
      setError("");
      setDocumentError("");
      return;
    }
    if (mode !== "edit" || projectsLoading || projectId == null || projectId === "") return;
    const project = projects.find((item) => String(item.id) === String(projectId));
    if (!project) {
      setProjectsError("Project not found");
      return;
    }

    previewUrls.current.forEach((url) => URL.revokeObjectURL(url));
    previewUrls.current.clear();
    setForm({
      ...emptyForm,
      ...project,
      totalUnits: String(project.totalUnits ?? ""),
      soldUnits: String(project.soldUnits ?? "0"),
      initialValue: String(project.initialValue ?? ""),
      currentValue: String(project.currentValue ?? ""),
      expectedROI: project.expectedROI == null ? "" : formatExpectedROI(project.expectedROI),
      tenure: project.tenure == null ? "" : String(project.tenure),
      totalLandArea: String(project.totalLandArea ?? ""),
      latitude: project.latitude == null ? "" : String(project.latitude),
      longitude: project.longitude == null ? "" : String(project.longitude),
      city: project.city || project.location || ""
    });
    setProjectSetup(createProjectSetupFromProject(project));
    setPhotos([]);
    setGalleryMediaFiles({});
    setVaultDocumentFiles({});
    setVideos([]);
    setDefaultVideoFile(null);
    setDeleteDefaultVideo(false);
    setDefaultVideoError("");
    setPhotoReplacements({});
    setPhotoRemovals(new Set());
    setVideoRemovals(new Set());
    setUnavailablePhotoIndexes(new Set());
    setProjectDocument(null);
    setDeleteProjectDocument(false);
    setMediaError("");
    setDocumentError("");
  }, [mode, projectId, projects, projectsLoading]);

  useEffect(() => () => {
    previewUrls.current.forEach((url) => URL.revokeObjectURL(url));
  }, []);

  const [purchaseUnits, setPurchaseUnits] = useState("1");
  const [landWanted, setLandWanted] = useState("");
  const [tableFilter, setTableFilter] = useState("");
  const [addedUnits, setAddedUnits] = useState([]);

  const updateField = (event) => {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  };

  const updateExpectedROI = (event) => {
    const { value } = event.target;
    if (value !== "" && !/^\d+(?:\.\d{0,2})?$/.test(value)) return;
    setForm((current) => ({ ...current, expectedROI: value }));
  };

  const totalUnits = Number(form.totalUnits);
  const soldUnits = Number(form.soldUnits);
  const initialValue = Number(form.initialValue);
  const currentValue = Number(form.currentValue);
  const expectedROI = form.expectedROI === "" ? null : Number(form.expectedROI);
  const tenure = form.tenure === "" ? null : Number(form.tenure);
  const totalLandArea = Number(form.totalLandArea);
  const storedPricePerUnit = Number(form.pricePerUnit);
  const pricePerUnit = storedPricePerUnit > 0
    ? storedPricePerUnit
    : totalUnits > 0 && currentValue >= 0 ? currentValue / totalUnits : null;
  const unitsPerArea = totalLandArea > 0 && totalUnits > 0 ? totalUnits / totalLandArea : null;
  const areaPerUnit = getAreaPerUnit(totalLandArea, totalUnits);

  // Land calculator: units -> land, and land -> units. Any number is accepted.
  const buyUnits = parsePositive(purchaseUnits);
  const buyResult = areaPerUnit !== null && buyUnits !== null
    ? calculateForUnits({ count: buyUnits, areaPerUnit, landAreaUnit: form.landAreaUnit, pricePerUnit })
    : null;
  const buyOverLimit = buyResult !== null && totalUnits > 0 && buyUnits > totalUnits;
  const ownershipPercent = buyResult !== null ? (buyUnits / totalUnits) * 100 : null;

  const landWantedValue = parsePositive(landWanted);
  const unitsForLand = areaPerUnit !== null && landWantedValue !== null ? landWantedValue / areaPerUnit : null;
  const landWantedCost = unitsForLand !== null && pricePerUnit !== null ? unitsForLand * pricePerUnit : null;

  const tableCounts = areaPerUnit === null ? [] : filterUnitList(
    buildUnitList(totalUnits, [...addedUnits, ...(buyUnits !== null ? [buyUnits] : [])]),
    tableFilter
  );
  const tableRows = tableCounts.map((count) => calculateForUnits({
    count, areaPerUnit, landAreaUnit: form.landAreaUnit, pricePerUnit
  }));

  const addUnitsToTable = () => {
    if (buyUnits !== null) {
      setAddedUnits((current) => (current.includes(buyUnits) ? current : [...current, buyUnits]));
    }
  };
  const removeAddedUnits = (count) => setAddedUnits((current) => current.filter((item) => item !== count));

  const addMedia = (event, mediaType) => {
    const selectedFiles = Array.from(event.target.files || []);
    event.target.value = "";

    const isPhoto = mediaType === "photo";
    const acceptedExtensions = isPhoto ? ["jpg", "jpeg", "png", "webp"] : ["mp4", "webm", "mov"];
    const maxSize = isPhoto ? 5 * 1024 * 1024 : 50 * 1024 * 1024;
    const maxSizeMessage = isPhoto ? "Image size must be less than 5 MB." : "Video size must be less than 50 MB.";
    const currentMedia = isPhoto ? photos : videos;
    const selectedKeys = new Set(currentMedia.map(({ file }) => getMediaKey(file)));
    const nextMedia = [];
    let nextError = "";

    selectedFiles.forEach((file) => {
      const extension = file.name.split(".").pop().toLowerCase();
      if (!acceptedExtensions.includes(extension)) {
        nextError = isPhoto
          ? "Unsupported image format. Use JPG, JPEG, PNG, or WEBP."
          : "Unsupported video format. Use MP4, WEBM, or MOV.";
        return;
      }
      if (file.size > maxSize) {
        nextError = maxSizeMessage;
        return;
      }

      const key = getMediaKey(file);
      if (selectedKeys.has(key)) return;

      selectedKeys.add(key);
      const previewUrl = URL.createObjectURL(file);
      previewUrls.current.add(previewUrl);
      nextMedia.push({ file, key, previewUrl });
    });

    if (isPhoto) setPhotos((current) => [...current, ...nextMedia]);
    else setVideos((current) => [...current, ...nextMedia]);
    setMediaError(nextError);
  };

  const selectGalleryMedia = (event, index) => {
    const file = event.target.files?.[0] || null;
    event.target.value = "";
    if (!file) return;

    const type = projectSetup.mediaGallery[index]?.type;
    const isImage = type === "Image";
    const allowedExtensions = isImage ? ["jpg", "jpeg", "png", "webp"] : ["mp4", "webm", "mov"];
    const extension = file.name.split(".").pop()?.toLowerCase();
    const maxSize = isImage ? 5 * 1024 * 1024 : 50 * 1024 * 1024;
    if (!allowedExtensions.includes(extension)) {
      setMediaError(isImage
        ? "Unsupported image format. Use JPG, JPEG, PNG, or WEBP."
        : "Unsupported video format. Use MP4, WEBM, or MOV.");
      return;
    }
    if (file.size > maxSize) {
      setMediaError(isImage ? "Image size must be less than 5 MB." : "Video size must be less than 50 MB.");
      return;
    }

    setGalleryMediaFiles((current) => ({ ...current, [index]: file }));
    setProjectSetup((current) => ({
      ...current,
      mediaGallery: current.mediaGallery.map((item, itemIndex) => (
        itemIndex === index && !item.title.trim() ? { ...item, title: file.name } : item
      ))
    }));
    setMediaError("");
  };

  const selectDefaultVideo = (event) => {
    const file = event.target.files?.[0] || null;
    event.target.value = "";
    if (!file) return;

    const extension = file.name.split(".").pop()?.toLowerCase();
    if (!["mp4", "webm", "mov"].includes(extension)) {
      setDefaultVideoError("Unsupported video format. Use MP4, WEBM, or MOV.");
      return;
    }
    if (file.size > 50 * 1024 * 1024) {
      setDefaultVideoError("Video size must be less than 50 MB.");
      return;
    }

    setDefaultVideoFile(file);
    setDeleteDefaultVideo(false);
    setDefaultVideoError("");
  };

  const clearGalleryMedia = (index) => {
    setGalleryMediaFiles((current) => {
      const next = { ...current };
      delete next[index];
      return next;
    });
  };

  const removeGalleryMedia = (index) => {
    setGalleryMediaFiles((current) => Object.fromEntries(
      Object.entries(current)
        .filter(([mediaIndex]) => Number(mediaIndex) !== index)
        .map(([mediaIndex, file]) => [Number(mediaIndex) > index ? Number(mediaIndex) - 1 : Number(mediaIndex), file])
    ));
  };

  const selectVaultDocument = (event, index) => {
    const file = event.target.files?.[0] || null;
    event.target.value = "";
    if (!file) return;

    if (projectSetup.documentsVault[index]?.type !== "PDF / Document") {
      setDocumentError("Choose PDF / Document as the document type before browsing for a file.");
      return;
    }

    const extension = file.name.split(".").pop()?.toLowerCase();
    if (!["pdf", "doc", "docx"].includes(extension)) {
      setDocumentError("Unsupported document format. Use PDF, DOC, or DOCX.");
      return;
    }
    if (file.size > 20 * 1024 * 1024) {
      setDocumentError("Project document size must be less than 20 MB.");
      return;
    }

    setVaultDocumentFiles((current) => ({ ...current, [index]: file }));
    setProjectSetup((current) => ({
      ...current,
      documentsVault: current.documentsVault.map((item, itemIndex) => (
        itemIndex === index && !item.title.trim() ? { ...item, title: file.name } : item
      ))
    }));
    setDocumentError("");
  };

  const clearVaultDocument = (index) => {
    setVaultDocumentFiles((current) => {
      const next = { ...current };
      delete next[index];
      return next;
    });
    setDocumentError("");
  };

  const removeVaultDocument = (index) => {
    setVaultDocumentFiles((current) => Object.fromEntries(
      Object.entries(current)
        .filter(([documentIndex]) => Number(documentIndex) !== index)
        .map(([documentIndex, file]) => [Number(documentIndex) > index ? Number(documentIndex) - 1 : Number(documentIndex), file])
    ));
    setDocumentError("");
  };

  const removeMedia = (mediaType, key) => {
    const updateMedia = mediaType === "photo" ? setPhotos : setVideos;
    updateMedia((current) => {
      const removed = current.find((item) => item.key === key);
      if (removed) {
        URL.revokeObjectURL(removed.previewUrl);
        previewUrls.current.delete(removed.previewUrl);
      }
      return current.filter((item) => item.key !== key);
    });
  };

  const handlePhotoReplacement = (index, event) => {
    const file = event.target.files?.[0] || null;
    event.target.value = "";
    if (!file) return;

    const extension = file.name.split(".").pop()?.toLowerCase();
    if (!["jpg", "jpeg", "png", "webp"].includes(extension)) {
      setMediaError("Unsupported image format. Use JPG, JPEG, PNG, or WEBP.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setMediaError("Image size must be less than 5 MB.");
      return;
    }

    const previous = photoReplacements[index];
    if (previous) {
      URL.revokeObjectURL(previous.previewUrl);
      previewUrls.current.delete(previous.previewUrl);
    }
    const previewUrl = URL.createObjectURL(file);
    previewUrls.current.add(previewUrl);
    setPhotoReplacements((current) => ({ ...current, [index]: { file, previewUrl } }));
    setMediaError("");
  };

  const clearPhotoReplacement = (index) => {
    const replacement = photoReplacements[index];
    if (!replacement) return;
    URL.revokeObjectURL(replacement.previewUrl);
    previewUrls.current.delete(replacement.previewUrl);
    setPhotoReplacements((current) => {
      const next = { ...current };
      delete next[index];
      return next;
    });
  };

  const removeExistingPhoto = (index) => {
    clearPhotoReplacement(index);
    setPhotoRemovals((current) => new Set(current).add(index));
  };

  const restoreExistingPhoto = (index) => {
    setPhotoRemovals((current) => {
      const next = new Set(current);
      next.delete(index);
      return next;
    });
  };

  const removeExistingVideo = (index) => {
    setVideoRemovals((current) => new Set(current).add(index));
  };

  const restoreExistingVideo = (index) => {
    setVideoRemovals((current) => {
      const next = new Set(current);
      next.delete(index);
      return next;
    });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (defaultVideoError) {
      setError(defaultVideoError);
      return;
    }
    setSaving(true);
    setError("");

    try {
      const project = mode === "create" || mode === "edit"
        ? buildConfiguredProject(
          form,
          projectSetup,
          mode === "edit" ? "update" : event.nativeEvent?.submitter?.value
        )
        : {
          ...form,
          totalUnits,
          soldUnits,
          availableUnits: totalUnits - soldUnits,
          initialValue,
          currentValue,
          expectedROI,
          tenure,
          pricePerUnit,
          totalLandArea,
          unitsPerArea,
          latitude: form.latitude === "" ? null : Number(form.latitude),
          longitude: form.longitude === "" ? null : Number(form.longitude)
        };
      const galleryUploads = Object.entries(galleryMediaFiles).map(([mediaIndex, file]) => {
        const rowIndex = Number(mediaIndex);
        const item = projectSetup.mediaGallery[rowIndex];
        const index = projectSetup.mediaGallery
          .slice(0, rowIndex + 1)
          .filter((row, sourceIndex) => row.title.trim() || row.url.trim() || galleryMediaFiles[sourceIndex])
          .length - 1;
        return { file, index, type: item?.type };
      });
      const galleryPhotos = galleryUploads
        .filter(({ type }) => type === "Image")
        .map(({ file, index }) => ({ file, index }));
      const galleryVideos = galleryUploads
        .filter(({ type }) => type === "Video")
        .map(({ file, index }) => ({ file, index }));
      const vaultDocuments = Object.entries(vaultDocumentFiles).map(([documentIndex, file]) => {
        const rowIndex = Number(documentIndex);
        const index = projectSetup.documentsVault
          .slice(0, rowIndex + 1)
          .filter((row, sourceIndex) => row.title.trim() || row.url.trim() || vaultDocumentFiles[sourceIndex])
          .length - 1;
        return { file, index };
      });
      if (mode === "edit") {
        const replacements = Object.entries(photoReplacements).map(([index, replacement]) => ({
          index: Number(index),
          file: replacement.file
        }));
        const result = await updateProject(
          projectId,
          project,
          replacements,
          videos.map(({ file }) => file),
          projectDocument,
          deleteProjectDocument,
          photos.map(({ file }) => file),
          [...photoRemovals],
          [...videoRemovals],
          galleryPhotos,
          galleryVideos,
          vaultDocuments,
          defaultVideoFile,
          deleteDefaultVideo
        );
        onProjectUpdated(result);
      } else {
        const result = await createProject({
          project,
          photos: photos.map(({ file }) => file),
          videos: videos.map(({ file }) => file),
          projectDocument,
          defaultVideo: defaultVideoFile,
          galleryPhotos,
          galleryVideos,
          vaultDocuments
        });
        onProjectCreated(result);
        setProjects((current) => [...current, result.project]);
      }
      setForm(emptyForm);
      setProjectSetup(createEmptyProjectSetup());
      setGalleryMediaFiles({});
      setVaultDocumentFiles({});
      [...photos, ...videos].forEach(({ previewUrl }) => {
        URL.revokeObjectURL(previewUrl);
        previewUrls.current.delete(previewUrl);
      });
      setPhotos([]);
      setVideos([]);
      setDefaultVideoFile(null);
      setDeleteDefaultVideo(false);
      setProjectDocument(null);
      setDeleteProjectDocument(false);
      setPhotoReplacements({});
      setPhotoRemovals(new Set());
      setVideoRemovals(new Set());
      setMediaError("");
      setDefaultVideoError("");
      setDocumentError("");
      setProjectsError("");
      navigate(basePath);
    } catch (submitError) {
      setError(submitError.message || "Unable to save project");
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="projects-content">
      {!isEditor && (projectsLoading ? (
        <p role="status">Loading projects...</p>
      ) : projectsError ? (
        <p className="project-form-error" role="alert">{projectsError}</p>
      ) : (
        <ProjectOverview
          projects={projects}
          title="Projects"
          onProjectOpen={(project) => navigate(`${basePath}/${project.id}`)}
          headerAction={(
            <button className="add-project-button" onClick={() => navigate(`${basePath}/new`)}>
              <span aria-hidden="true">+</span> Add Project
            </button>
          )}
        />
      ))}

      {isEditor && (projectsLoading ? (
        <p role="status">Loading project...</p>
      ) : projectsError ? (
        <p className="project-form-error" role="alert">{projectsError}</p>
      ) : (
        <section className={`project-editor-page${mode === "create" || mode === "edit" ? " project-editor-create" : ""}`}>
          {mode === "create" || mode === "edit" ? (
            <ProjectCreateForm
              isEditing={mode === "edit"}
              form={form}
              projectSetup={projectSetup}
              galleryMediaFiles={galleryMediaFiles}
              vaultDocumentFiles={vaultDocumentFiles}
              selectGalleryMedia={selectGalleryMedia}
              selectVaultDocument={selectVaultDocument}
              clearGalleryMedia={clearGalleryMedia}
              clearVaultDocument={clearVaultDocument}
              removeGalleryMedia={removeGalleryMedia}
              removeVaultDocument={removeVaultDocument}
              documentError={documentError}
              setProjectSetup={setProjectSetup}
              setForm={setForm}
              updateField={updateField}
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
              defaultVideoFile={defaultVideoFile}
              setDefaultVideoFile={setDefaultVideoFile}
              deleteDefaultVideo={deleteDefaultVideo}
              setDeleteDefaultVideo={setDeleteDefaultVideo}
              defaultVideoError={defaultVideoError}
              selectDefaultVideo={selectDefaultVideo}
              projectDocument={projectDocument}
              setProjectDocument={setProjectDocument}
              setDeleteProjectDocument={setDeleteProjectDocument}
              error={error}
              saving={saving}
              onCancel={() => navigate(basePath)}
              onSubmit={handleSubmit}
            />
          ) : (
            <>
            <header className="project-editor-header">
              <button className="project-back-button" type="button" onClick={() => navigate(basePath)}>
                Back to Projects
              </button>
              <h2>{mode === "edit" ? "Edit Project" : "Add Project"}</h2>
            </header>
            <form
              className="project-editor-form"
              onSubmit={handleSubmit}
              onWheelCapture={(event) => {
                if (event.target instanceof HTMLInputElement && event.target.type === "number") {
                  event.target.blur();
                }
              }}
            >
              {mode === "create" && <fieldset className="project-media-section">
                <legend>Project Photos &amp; Videos</legend>
                <label>
                  Photos
                  <input
                    type="file"
                    accept=".jpg,.jpeg,.png,.webp"
                    multiple
                    onChange={(event) => addMedia(event, "photo")}
                  />
                </label>
                {photos.length > 0 && (
                  <div className="project-media-grid">
                    {photos.map(({ file, key, previewUrl }) => (
                      <figure className="project-media-item" key={key}>
                        <img src={previewUrl} alt={`Preview of ${file.name}`} />
                        <figcaption>{file.name}</figcaption>
                        <button
                          type="button"
                          className="project-media-remove"
                          aria-label={`Remove ${file.name}`}
                          onClick={() => removeMedia("photo", key)}
                        >
                          Remove
                        </button>
                      </figure>
                    ))}
                  </div>
                )}
                <label>
                  Videos
                  <input
                    type="file"
                    accept=".mp4,.webm,.mov"
                    multiple
                    onChange={(event) => addMedia(event, "video")}
                  />
                </label>
                {videos.length > 0 && (
                  <div className="project-media-grid project-video-grid">
                    {videos.map(({ file, key, previewUrl }) => (
                      <figure className="project-media-item" key={key}>
                        <video src={previewUrl} controls aria-label={`Preview of ${file.name}`} />
                        <figcaption>{file.name}</figcaption>
                        <button
                          type="button"
                          className="project-media-remove"
                          aria-label={`Remove ${file.name}`}
                          onClick={() => removeMedia("video", key)}
                        >
                          Remove
                        </button>
                      </figure>
                    ))}
                  </div>
                )}
                {mediaError && <p className="project-form-error" role="alert">{mediaError}</p>}
              </fieldset>}
              {mode === "edit" && (
                <fieldset className="project-media-section project-edit-media">
                  <legend>Project Photos &amp; Videos</legend>
                  <label>
                    Add photos
                    <input
                      type="file"
                      accept=".jpg,.jpeg,.png,.webp"
                      multiple
                      onChange={(event) => addMedia(event, "photo")}
                    />
                  </label>
                  {photos.length > 0 && (
                    <>
                      <strong>New photos to add</strong>
                      <div className="project-media-grid">
                        {photos.map(({ file, key, previewUrl }) => (
                          <figure className="project-media-item" key={key}>
                            <img src={previewUrl} alt={`Preview of ${file.name}`} />
                            <figcaption>{file.name}</figcaption>
                            <button
                              type="button"
                              className="project-media-remove"
                              aria-label={`Remove ${file.name}`}
                              onClick={() => removeMedia("photo", key)}
                            >
                              Remove
                            </button>
                          </figure>
                        ))}
                      </div>
                    </>
                  )}
                  {form.photos?.length > 0 ? (
                    <div className="project-media-grid">
                      {form.photos.map((url, index) => {
                        const replacement = photoReplacements[index];
                        const isRemoved = photoRemovals.has(index);
                        return (
                          <figure className="project-media-item" key={`${url}-${index}`}>
                            {isRemoved ? (
                              <div className="project-edit-photo-unavailable">Marked for removal</div>
                            ) : replacement ? (
                              <img src={replacement.previewUrl} alt={`Replacement project photo ${index + 1}`} />
                            ) : unavailablePhotoIndexes.has(index) ? (
                              <div className="project-edit-photo-unavailable" aria-label="No image available" />
                            ) : (
                              <img
                                src={apiAssetUrl(url)}
                                alt={`Project photo ${index + 1}`}
                                onError={() => setUnavailablePhotoIndexes((current) => new Set(current).add(index))}
                              />
                            )}
                            <figcaption>
                              {isRemoved
                                ? url.split("/").pop()
                                : replacement
                                ? replacement.file.name
                                : unavailablePhotoIndexes.has(index)
                                  ? "No image available"
                                  : url.split("/").pop()}
                            </figcaption>
                            {isRemoved ? (
                              <button
                                type="button"
                                className="project-media-restore"
                                onClick={() => restoreExistingPhoto(index)}
                              >
                                Undo remove
                              </button>
                            ) : (
                              <>
                                <label className="project-edit-photo-change">
                                  {replacement
                                    ? "Choose a different image"
                                    : unavailablePhotoIndexes.has(index) ? "Upload image" : "Change image"}
                                  <input
                                    type="file"
                                    accept=".jpg,.jpeg,.png,.webp"
                                    onChange={(event) => handlePhotoReplacement(index, event)}
                                  />
                                </label>
                                {replacement && (
                                  <button
                                    type="button"
                                    className="project-media-restore"
                                    onClick={() => clearPhotoReplacement(index)}
                                  >
                                    Keep current image
                                  </button>
                                )}
                                <button
                                  type="button"
                                  className="project-media-remove"
                                  aria-label={`Remove project photo ${index + 1}`}
                                  onClick={() => removeExistingPhoto(index)}
                                >
                                  Remove photo
                                </button>
                              </>
                            )}
                          </figure>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="project-edit-media-empty">No project photos are available.</p>
                  )}
                  {form.videos?.length > 0 && (
                    <>
                      <strong>Current videos</strong>
                      <div className="project-media-grid project-edit-media-videos">
                        {form.videos.map((url, index) => {
                          const isRemoved = videoRemovals.has(index);
                          return (
                            <figure className="project-media-item" key={`${url}-${index}`}>
                              {isRemoved ? (
                                <div className="project-edit-photo-unavailable">Marked for removal</div>
                              ) : (
                                <video
                                  src={apiAssetUrl(url)}
                                  controls
                                  preload="metadata"
                                  aria-label={`Current project video ${index + 1}`}
                                />
                              )}
                              <figcaption>{url.split("/").pop()}</figcaption>
                              {isRemoved ? (
                                <button
                                  type="button"
                                  className="project-media-restore"
                                  onClick={() => restoreExistingVideo(index)}
                                >
                                  Undo remove
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  className="project-media-remove"
                                  aria-label={`Remove project video ${index + 1}`}
                                  onClick={() => removeExistingVideo(index)}
                                >
                                  Remove video
                                </button>
                              )}
                            </figure>
                          );
                        })}
                      </div>
                    </>
                  )}
                  <label>
                    Upload videos
                    <input
                      type="file"
                      accept=".mp4,.webm,.mov"
                      multiple
                      onChange={(event) => addMedia(event, "video")}
                    />
                  </label>
                  {videos.length > 0 && (
                    <div className="project-media-grid project-video-grid">
                      {videos.map(({ file, key, previewUrl }) => (
                        <figure className="project-media-item" key={key}>
                          <video src={previewUrl} controls aria-label={`Preview of ${file.name}`} />
                          <figcaption>{file.name}</figcaption>
                          <button
                            type="button"
                            className="project-media-remove"
                            aria-label={`Remove ${file.name}`}
                            onClick={() => removeMedia("video", key)}
                          >
                            Remove
                          </button>
                        </figure>
                      ))}
                    </div>
                  )}
                  {mediaError && <p className="project-form-error" role="alert">{mediaError}</p>}
                </fieldset>
              )}
              <div className="project-form-row">
                <label>
                  Project Name
                  <input name="name" value={form.name} onChange={updateField} required />
                </label>
                <label>
                  Category
                  <select name="category" value={form.category} onChange={updateField} required>
                    <option value="" disabled>Select category</option>
                    <option>Real Estate</option>
                    <option>Energy</option>
                    <option>Farmland</option>
                    <option>Commercial</option>
                  </select>
                </label>
              </div>
              <div className="project-form-row">
                <label>
                  Project Type
                  <select name="projectType" value={form.projectType} onChange={updateField} required>
                    <option value="" disabled>Select project type</option>
                    <option>Leasing</option>
                    <option>Ownership</option>
                  </select>
                </label>
              </div>
              <label>
                Description
                <textarea
                  name="description"
                  value={form.description}
                  onChange={updateField}
                  rows="3"
                />
              </label>
              <label>
                Total Units
                <input
                  name="totalUnits"
                  type="number"
                  min="1"
                  step="1"
                  value={form.totalUnits}
                  onChange={updateField}
                  required
                />
              </label>
              <label>
                Sold Units
                <input
                  name="soldUnits"
                  type="number"
                  min="0"
                  max={totalUnits || undefined}
                  step="1"
                  value={form.soldUnits}
                  onChange={updateField}
                  required
                />
              </label>
              <div className="project-form-row">
                <label>
                  Initial Value
                  <div className="project-currency-input">
                    <span aria-hidden="true">₹</span>
                    <input
                      name="initialValue"
                      type="number"
                      min="0"
                      step="0.01"
                      value={form.initialValue}
                      onChange={updateField}
                      required
                    />
                  </div>
                </label>
                <label>
                  Current Value
                  <div className="project-currency-input">
                    <span aria-hidden="true">₹</span>
                    <input
                      name="currentValue"
                      type="number"
                      min="0"
                      step="0.01"
                      value={form.currentValue}
                      onChange={updateField}
                      required
                    />
                  </div>
                </label>
              </div>
              <div className="project-form-row">
                <label>
                  Expected ROI (%)
                  <input
                    name="expectedROI"
                    type="text"
                    inputMode="decimal"
                    pattern="\d+(\.\d{0,2})?"
                    value={form.expectedROI}
                    onChange={updateExpectedROI}
                  />
                </label>
                <label>
                  Tenure (Years)
                  <input
                    name="tenure"
                    type="number"
                    min="0"
                    step="0.5"
                    value={form.tenure}
                    onChange={updateField}
                  />
                </label>
              </div>
              <label>
                Price / Unit
                <input value={pricePerUnit === null ? "" : formatINR(pricePerUnit)} readOnly />
              </label>
              <div className="project-form-row">
                <label>
                  Total Land Area
                  <div className="project-input-with-unit">
                    <input
                      name="totalLandArea"
                      type="number"
                      min="0.01"
                      step="any"
                      value={form.totalLandArea}
                      onChange={updateField}
                      required
                    />
                    <select
                      name="landAreaUnit"
                      value={form.landAreaUnit}
                      onChange={updateField}
                      aria-label="Land area unit"
                    >
                      <option>Sq. Ft.</option>
                      <option>Sq. Yards</option>
                      <option>Acres</option>
                      <option>Sq. Meters</option>
                    </select>
                  </div>
                </label>
                <label>
                  Units / Area
                  <input
                    type="text"
                    inputMode="decimal"
                    name="unitsAreaInput"
                    autoComplete="off"
                    placeholder={unitsPerArea === null ? "Type number of units" : `Type units (auto: ${Number(unitsPerArea.toFixed(6))} units/${form.landAreaUnit})`}
                    value={purchaseUnits}
                    onChange={(event) => setPurchaseUnits(sanitizeNumberInput(event.target.value))}
                  />
                  <small className="units-area-hint">
                    {buyResult
                      ? `${formatNumber(buyUnits, 4)} unit${buyUnits === 1 ? "" : "s"} = ${formatNumber(buyResult.land, 4)} ${form.landAreaUnit}`
                      : areaPerUnit === null
                        ? "Enter Total Units and Total Land Area to see the land for these units."
                        : "Type any number of units to see the land area."}
                  </small>
                </label>
              </div>
              <section className="land-calculator" aria-label="Land area calculator">
                <div className="land-calculator-header">
                  <h4>Land Area Calculator</h4>
                  <span>Uses the number typed in the Units / Area field above</span>
                </div>
                {areaPerUnit === null ? (
                  <p className="land-calculator-note">Fill in Total Units and Total Land Area above to start the calculation.</p>
                ) : null}
                <div className="project-form-row">
                  <label>
                    Area per 1 Unit
                    <input
                      value={areaPerUnit === null ? "" : `${formatNumber(areaPerUnit, 6)} ${form.landAreaUnit}`}
                      readOnly
                    />
                  </label>
                  <div className="land-calculator-addrow">
                    <span>Units entered above: <strong>{buyUnits === null ? "-" : formatNumber(buyUnits, 4)}</strong></span>
                    <button type="button" className="land-calculator-add" onClick={addUnitsToTable} disabled={buyResult === null}>
                      Add to table
                    </button>
                  </div>
                </div>
                <div className="land-calculator-chips">
                  {[1, 10, 50, 100, 200, 500, 1000].map((count) => (
                    <button
                      type="button"
                      key={count}
                      className={buyUnits === count ? "active" : ""}
                      onClick={() => setPurchaseUnits(String(count))}
                    >
                      {count}
                    </button>
                  ))}
                </div>
                {buyOverLimit ? (
                  <p className="land-calculator-warning">
                    Units purchased ({formatNumber(buyUnits, 0)}) exceed Total Units ({formatNumber(totalUnits, 0)}).
                  </p>
                ) : null}
                <div className="land-calculator-results">
                  <div>
                    <small>Land Area Received</small>
                    <strong>{buyResult ? `${formatNumber(buyResult.land, 4)} ${form.landAreaUnit}` : "-"}</strong>
                  </div>
                  <div>
                    <small>Units / Area (this purchase)</small>
                    <strong>{buyResult ? `${formatNumber(buyResult.unitsPerArea, 6)} units/${form.landAreaUnit}` : "-"}</strong>
                  </div>
                  <div>
                    <small>Ownership Share</small>
                    <strong>{buyResult ? `${formatNumber(ownershipPercent, 4)}%` : "-"}</strong>
                  </div>
                  <div>
                    <small>Investment Amount</small>
                    <strong>{buyResult && buyResult.cost !== null ? formatINR(buyResult.cost) : "-"}</strong>
                  </div>
                </div>

                {buyResult ? (
                  <div className="land-calculator-steps">
                    <strong>How it is calculated</strong>
                    <ol>
                      <li>
                        Area per unit = {formatNumber(totalLandArea, 4)} {form.landAreaUnit} &divide; {formatNumber(totalUnits, 0)} units
                        = {formatNumber(areaPerUnit, 6)} {form.landAreaUnit}
                      </li>
                      <li>
                        Land received = {formatNumber(buyUnits, 4)} units &times; {formatNumber(areaPerUnit, 6)} {form.landAreaUnit}
                        = {formatNumber(buyResult.land, 4)} {form.landAreaUnit}
                      </li>
                      <li>
                        Units / Area = {formatNumber(buyUnits, 4)} units &divide; {formatNumber(buyResult.land, 4)} {form.landAreaUnit}
                        = {formatNumber(buyResult.unitsPerArea, 6)} units/{form.landAreaUnit}
                      </li>
                      {pricePerUnit !== null ? (
                        <>
                          <li>
                            Listed price per unit = {formatINR(pricePerUnit)}
                          </li>
                          <li>
                            Investment = {formatNumber(buyUnits, 4)} &times; {formatINR(pricePerUnit)} = {formatINR(buyResult.cost)}
                          </li>
                        </>
                      ) : null}
                    </ol>
                  </div>
                ) : null}

                <div className="land-calculator-reverse">
                  <label>
                    Reverse: Land Area wanted ({form.landAreaUnit})
                    <input
                      type="text"
                      inputMode="decimal"
                      placeholder={`e.g. 500 ${form.landAreaUnit}`}
                      value={landWanted}
                      onChange={(event) => setLandWanted(sanitizeNumberInput(event.target.value))}
                      disabled={areaPerUnit === null}
                    />
                  </label>
                  <p className="land-calculator-note">
                    {unitsForLand !== null
                      ? `${formatNumber(landWantedValue, 4)} ${form.landAreaUnit} \u00F7 ${formatNumber(areaPerUnit, 6)} = ${formatNumber(unitsForLand, 4)} units${landWantedCost !== null ? ` (${formatINR(landWantedCost)})` : ""}`
                      : "Type a land area to find how many units are needed."}
                  </p>
                </div>

                {areaPerUnit !== null ? (
                  <div className="land-calculator-table-wrap">
                    <div className="land-calculator-table-tools">
                      <strong>Units table (small to big)</strong>
                      <input
                        type="text"
                        inputMode="decimal"
                        placeholder="Filter / add units, e.g. 2 or 333"
                        value={tableFilter}
                        onChange={(event) => setTableFilter(sanitizeNumberInput(event.target.value))}
                        aria-label="Filter units table"
                      />
                    </div>
                    {addedUnits.length ? (
                      <div className="land-calculator-chips">
                        {[...addedUnits].sort((x, y) => x - y).map((count) => (
                          <button type="button" key={count} onClick={() => removeAddedUnits(count)} title="Remove from table">
                            {formatNumber(count, 4)} &times;
                          </button>
                        ))}
                      </div>
                    ) : null}
                    <div className="land-calculator-scroll">
                      <table className="land-calculator-table">
                        <thead>
                          <tr>
                            <th>Units</th>
                            {AREA_UNITS.map((unit) => <th key={unit}>{unit}</th>)}
                            <th>Units / {form.landAreaUnit}</th>
                            <th>Investment</th>
                          </tr>
                        </thead>
                        <tbody>
                          {tableRows.length ? tableRows.map((row) => (
                            <tr key={row.count} className={row.count === buyUnits ? "selected" : ""}>
                              <td>{formatNumber(row.count, 4)}</td>
                              {AREA_UNITS.map((unit) => <td key={unit}>{formatNumber(row.byUnit[unit], 4)}</td>)}
                              <td>{formatNumber(row.unitsPerArea, 6)}</td>
                              <td>{row.cost === null ? "-" : formatINR(row.cost)}</td>
                            </tr>
                          )) : (
                            <tr><td colSpan={AREA_UNITS.length + 3}>No matching units.</td></tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                ) : null}
              </section>
              <label>
                Status
                <select name="status" value={form.status} onChange={updateField}>
                  <option>Active</option>
                  <option>Inactive</option>
                </select>
              </label>
              <div className="project-form-row">
                <label>
                  Latitude
                  <input
                    name="latitude"
                    type="number"
                    min="-90"
                    max="90"
                    step="any"
                    value={form.latitude}
                    onChange={updateField}
                  />
                </label>
                <label>
                  Longitude
                  <input
                    name="longitude"
                    type="number"
                    min="-180"
                    max="180"
                    step="any"
                    value={form.longitude}
                    onChange={updateField}
                  />
                </label>
              </div>
              <label>
                Address
                <textarea name="address" value={form.address} onChange={updateField} rows="3" />
              </label>
              <label>
                Street
                <input name="street" value={form.street} onChange={updateField} />
              </label>
              <div className="project-form-row">
                <label>
                  City
                  <input name="city" value={form.city} onChange={updateField} />
                </label>
                <label>
                  Pincode
                  <input
                    name="pincode"
                    type="text"
                    inputMode="numeric"
                    pattern="^[1-9][0-9]{5}$"
                    title="Please enter a valid 6-digit Indian pincode"
                    maxLength="6"
                    value={form.pincode}
                    onChange={(event) => {
                      const pincode = event.target.value.replace(/\D/g, "").slice(0, 6);
                      setForm((current) => ({ ...current, pincode }));
                    }}
                    onInvalid={(event) => event.target.setCustomValidity("Please enter a valid 6-digit Indian pincode")}
                    onInput={(event) => event.target.setCustomValidity("")}
                  />
                </label>
              </div>
              <fieldset className="project-media-section">
                <legend>Sale Deed Details</legend>
                <p className="project-deed-hint">These are saved with the project and appear in the investor's Documents.</p>
                <div className="project-form-row">
                  <label>
                    Survey No(s).
                    <input name="surveyNumbers" value={form.surveyNumbers} onChange={updateField} />
                  </label>
                  <label>
                    Mandal
                    <input name="mandal" value={form.mandal} onChange={updateField} />
                  </label>
                </div>
                <label>
                  Sub-Registrar Office
                  <input name="subRegistrarOffice" value={form.subRegistrarOffice} onChange={updateField} />
                </label>
                <div className="project-form-row">
                  <label>
                    Boundary - North
                    <input name="boundaryNorth" value={form.boundaryNorth} onChange={updateField} />
                  </label>
                  <label>
                    Boundary - South
                    <input name="boundarySouth" value={form.boundarySouth} onChange={updateField} />
                  </label>
                </div>
                <div className="project-form-row">
                  <label>
                    Boundary - East
                    <input name="boundaryEast" value={form.boundaryEast} onChange={updateField} />
                  </label>
                  <label>
                    Boundary - West
                    <input name="boundaryWest" value={form.boundaryWest} onChange={updateField} />
                  </label>
                </div>
                <div className="project-form-row">
                  <label>
                    Title / Link Document No.
                    <input name="linkDocNumber" value={form.linkDocNumber} onChange={updateField} />
                  </label>
                  <label>
                    Title / Link Document Date
                    <input name="linkDocDate" type="date" value={form.linkDocDate} onChange={updateField} />
                  </label>
                </div>
                <label>
                  Khata / Passbook No.
                  <input name="khataPassbookNo" value={form.khataPassbookNo} onChange={updateField} />
                </label>
                <div className="project-form-row">
                  <label>
                    Encumbrance Certificate No.
                    <input name="ecNumber" value={form.ecNumber} onChange={updateField} />
                  </label>
                  <label>
                    EC Period
                    <input name="ecPeriod" placeholder="e.g. 01-01-2000 to 31-12-2025" value={form.ecPeriod} onChange={updateField} />
                  </label>
                </div>
                <div className="project-form-row">
                  <label>
                    Board Resolution / Authority Letter Date
                    <input name="boardResolutionDate" type="date" value={form.boardResolutionDate} onChange={updateField} />
                  </label>
                  <label>
                    Location Sketch / Survey Map Ref.
                    <input name="locationSketchRef" value={form.locationSketchRef} onChange={updateField} />
                  </label>
                </div>
                <label>
                  Mutation Cooperation Period (days)
                  <input name="cooperationDays" inputMode="numeric" value={form.cooperationDays} onChange={(event) => setForm((current) => ({ ...current, cooperationDays: event.target.value.replace(/\D/g, "").slice(0, 3) }))} />
                </label>
              </fieldset>
              <DocumentTemplate project={form} showInvestor={false} autoFill={false} showPreview={false} selectedDocument={projectDocument} onDocumentChange={(file) => { setProjectDocument(file); setDeleteProjectDocument(false); }} onDeleteDocument={() => { setProjectDocument(null); setDeleteProjectDocument(true); }} />
              {error && <p className="project-form-error" role="alert">{error}</p>}
              <div className="project-form-actions">
                <button
                  className="project-cancel-button"
                  type="button"
                  disabled={saving}
                  onClick={() => navigate(basePath)}
                >
                  Cancel
                </button>
                <button className="add-project-button" type="submit" disabled={saving}>
                  {saving ? "Saving..." : mode === "edit" ? "Save Changes" : "Create Project"}
                </button>
              </div>
            </form>
            </>
          )}
          </section>
          ))}
    </section>
  );
}

export default ProjectsPage;
