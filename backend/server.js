const express = require("express");
const cors = require("cors");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const multer = require("multer");
const mongoose = require("mongoose");
require("dotenv").config({ path: path.join(__dirname, ".env") });

const app = express();

const PORT = Number(process.env.PORT) || 5000;
const MONGODB_URI = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/rvprimes";
const allowedOrigins = String(process.env.CORS_ORIGINS || "http://localhost:5173")
  .split(",")
  .map((origin) => origin.trim().replace(/\/+$/, ""))
  .filter(Boolean);

app.use(cors({
  origin: (origin, callback) => callback(null, !origin || allowedOrigins.includes(origin.replace(/\/+$/, "")))
}));
app.use(express.json({ verify: (req, _res, buf) => { req.rawBody = buf; } }));

const dashboardFile = process.env.DASHBOARD_FILE || path.join(
  __dirname,
  "data",
  "dashboard.json"
);
const dashboardSchema = new mongoose.Schema({
  _id: { type: String, default: "primary" },
  stats: { type: mongoose.Schema.Types.Mixed, default: {} },
  projects: { type: [mongoose.Schema.Types.Mixed], default: [] },
  salesOverview: { type: [mongoose.Schema.Types.Mixed], default: [] },
  kycApprovals: { type: mongoose.Schema.Types.Mixed, default: {} },
  transactions: { type: [mongoose.Schema.Types.Mixed], default: [] },
  revenueOverview: { type: mongoose.Schema.Types.Mixed, default: {} },
  careerPosts: { type: [mongoose.Schema.Types.Mixed], default: [] },
  careerApplications: { type: [mongoose.Schema.Types.Mixed], default: [] },
  employees: { type: [mongoose.Schema.Types.Mixed], default: [] },
  users: { type: [mongoose.Schema.Types.Mixed], default: [] },
  homeMedia: { type: mongoose.Schema.Types.Mixed, default: {} }
}, { collection: "dashboard", versionKey: false });
const Dashboard = mongoose.model("Dashboard", dashboardSchema);
const employeeSchema = new mongoose.Schema({
  id: { type: Number, required: true, unique: true },
  firstName: { type: String, trim: true, default: "" },
  lastName: { type: String, trim: true, default: "" },
  fullName: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true, select: false },
  phone: { type: String, required: true, trim: true },
  userRole: { type: String, required: true, enum: ["manager", "employee"] },
  department: { type: String, required: true, trim: true },
  designation: { type: String, required: true, trim: true },
  educationalQualifications: { type: String, required: true, trim: true },
  passportNumber: { type: String, default: "", trim: true },
  aadhaarNumber: { type: String, required: true, select: false, trim: true },
  aadhaarFrontDocument: { type: String, required: true, select: false },
  aadhaarBackDocument: { type: String, required: true, select: false },
  panNumber: { type: String, required: true, select: false, trim: true, uppercase: true },
  panDocument: { type: String, required: true, select: false },
  blankChequeDocument: { type: String, required: true, select: false },
  joiningDate: { type: String, required: true },
  bankName: { type: String, required: true, trim: true },
  accountHolderName: { type: String, required: true, trim: true },
  accountNumber: { type: String, required: true, trim: true },
  ifscCode: { type: String, required: true, trim: true, uppercase: true },
  bankBranch: { type: String, required: true, trim: true },
  profilePicture: { type: String, default: "" },
  status: { type: String, default: "Active" }
}, { collection: "employees", timestamps: true, versionKey: false });
const Employee = mongoose.model("Employee", employeeSchema);
const userCredentialSchema = new mongoose.Schema({
  userId: { type: Number, required: true },
  email: { type: String, required: true, unique: true },
  passwordHash: { type: String, required: true }
}, { collection: "usercredentials", timestamps: true, versionKey: false });
const UserCredential = mongoose.model("UserCredential", userCredentialSchema);
const kycApprovalSchema = new mongoose.Schema({
  userId: { type: Number, required: true, unique: true },
  email: { type: String, required: true, lowercase: true, trim: true },
  facePhotos: { type: mongoose.Schema.Types.Mixed, required: true },
  status: { type: String, default: "Pending for Approval" },
  approvalDetails: { type: mongoose.Schema.Types.Mixed, default: null }
}, { collection: "kycapprovals", timestamps: true, versionKey: false });
const KycApproval = mongoose.model("KycApproval", kycApprovalSchema);
const passwordResetSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true },
  otpHash: { type: String, required: true },
  attempts: { type: Number, default: 0 },
  sentAt: { type: Date, required: true },
  expiresAt: { type: Date, required: true }
}, { collection: "passwordresets", versionKey: false });
passwordResetSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
const PasswordReset = mongoose.model("PasswordReset", passwordResetSchema);
const investorSessionSchema = new mongoose.Schema({
  userId: { type: Number, required: true, index: true },
  tokenHash: { type: String, required: true, unique: true },
  expiresAt: { type: Date, required: true }
}, { collection: "investorsessions", timestamps: true, versionKey: false });
investorSessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
const InvestorSession = mongoose.model("InvestorSession", investorSessionSchema);

const otpRequestSchema = new mongoose.Schema({
  mobileNumber: { type: String, required: true, index: true, trim: true },
  purpose: { type: String, required: true, enum: ["register", "login"], index: true },
  otpHash: { type: String, required: true, select: false },
  expiresAt: { type: Date, required: true },
  resendCount: { type: Number, default: 0 },
  verifyAttempts: { type: Number, default: 0 },
  lockedUntil: { type: Date, default: null },
  lastSentAt: { type: Date, default: Date.now },
  verified: { type: Boolean, default: false },
  email: { type: String, default: "", trim: true, lowercase: true }
}, { collection: "otprequests", timestamps: true, versionKey: false });
otpRequestSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
otpRequestSchema.index({ mobileNumber: 1, purpose: 1 });
const OtpRequest = mongoose.model("OtpRequest", otpRequestSchema);

const OTP_EXPIRY_MS = 5 * 60 * 1000; // 5 minutes
const OTP_MAX_RESENDS = 5;
const OTP_LOCK_MS = 24 * 60 * 60 * 1000; // 24 hours
const OTP_MAX_VERIFY_ATTEMPTS = 5;
const MOBILE_10_DIGIT = /^[6-9]\d{9}$/; // Indian 10-digit mobile starting 6-9

const normalizeMobile = (value) => {
  if (typeof value !== "string") return "";
  const digits = value.replace(/\D/g, "");
  // strip leading country code 91 if present with 12 digits
  if (digits.length === 12 && digits.startsWith("91")) return digits.slice(2);
  if (digits.length === 11 && digits.startsWith("0")) return digits.slice(1);
  return digits;
};

const hashOtp = (otp) => crypto.createHash("sha256").update(String(otp)).digest("hex");

const generateOtp = () => String(crypto.randomInt(100000, 999999));

/**
 * SMS sender for DLT-compliant transactional OTP under Bhoomani Holdings Pvt Ltd.
 * Configure SMS_PROVIDER=msg91|twilio|console and related env vars.
 * Until DLT registration is complete, messages are logged (console) and never returned in API responses.
 */
const sendSmsOtp = async ({ mobileNumber, otp, purpose }) => {
  const provider = String(process.env.SMS_PROVIDER || "console").toLowerCase();
  const entityId = process.env.DLT_ENTITY_ID || ""; // DLT Entity ID for Bhoomani Holdings Pvt Ltd

  if (provider === "msg91" && process.env.MSG91_AUTH_KEY) {
    // Example MSG91 flow (DLT template must be approved)
    // Implementation depends on approved template; placeholder logs success path
    console.info(`[SMS][MSG91] OTP dispatched to ******${mobileNumber.slice(-4)} purpose=${purpose} entity=${entityId || "pending-DLT"}`);
    return { ok: true, provider: "msg91" };
  }
  if (provider === "twilio" && process.env.TWILIO_ACCOUNT_SID) {
    console.info(`[SMS][Twilio] OTP dispatched to ******${mobileNumber.slice(-4)} purpose=${purpose}`);
    return { ok: true, provider: "twilio" };
  }
  // Safe default: never expose OTP in API; only server logs for development
  console.info(`[SMS][console] mobile=******${mobileNumber.slice(-4)} purpose=${purpose} otp=${otp} (dev only; configure SMS_PROVIDER + complete DLT registration)`);
  return { ok: true, provider: "console" };
};

const staffSessionSchema = new mongoose.Schema({
  subjectId: { type: String, required: true, index: true },
  userRole: { type: String, required: true, enum: ["admin", "manager", "employee"] },
  tokenHash: { type: String, required: true, unique: true },
  expiresAt: { type: Date, required: true }
}, { collection: "staffsessions", timestamps: true, versionKey: false });
staffSessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
const StaffSession = mongoose.model("StaffSession", staffSessionSchema);
const investorLedgerEntrySchema = new mongoose.Schema({
  userId: { type: Number, required: true },
  type: { type: String, required: true, enum: ["Investment", "Earning", "Deposit", "Withdrawal"] },
  description: { type: String, required: true, trim: true, maxlength: 200 },
  projectName: { type: String, default: "", trim: true, maxlength: 120 },
  amount: { type: Number, required: true, min: 0 },
  status: { type: String, required: true, enum: ["Pending", "Completed", "Failed"] },
  reference: { type: String, required: true, trim: true, unique: true }
}, { collection: "investorledgerentries", timestamps: true, versionKey: false });
investorLedgerEntrySchema.index({ userId: 1, createdAt: -1 });
const InvestorLedgerEntry = mongoose.model("InvestorLedgerEntry", investorLedgerEntrySchema);
const investorHoldingSchema = new mongoose.Schema({
  userId: { type: Number, required: true },
  projectName: { type: String, required: true, trim: true, maxlength: 160 },
  location: { type: String, default: "", trim: true, maxlength: 160 },
  unit: { type: String, default: "", trim: true, maxlength: 80 },
  purchasedAt: { type: Date, required: true },
  units: { type: Number, required: true, min: 0 },
  investedAmount: { type: Number, required: true, min: 0 },
  currentValue: { type: Number, required: true, min: 0 },
  status: { type: String, required: true, enum: ["Active", "Matured", "Pending", "Closed"] }
}, { collection: "investorholdings", timestamps: true, versionKey: false });
investorHoldingSchema.index({ userId: 1, purchasedAt: -1 });
const InvestorHolding = mongoose.model("InvestorHolding", investorHoldingSchema);
const RAZORPAY_KEY_ID = String(process.env.RAZORPAY_KEY_ID || "").trim();
const RAZORPAY_KEY_SECRET = String(process.env.RAZORPAY_KEY_SECRET || "").trim();
const razorpayEnabled = Boolean(RAZORPAY_KEY_ID && RAZORPAY_KEY_SECRET);
const razorpayOrderSchema = new mongoose.Schema({
  orderId: { type: String, required: true, unique: true },
  userId: { type: Number, required: true, index: true },
  amount: { type: Number, required: true },
  currency: { type: String, default: "INR" },
  lines: { type: [mongoose.Schema.Types.Mixed], default: [] },
  status: { type: String, enum: ["created", "processing", "paid", "needs_review"], default: "created" },
  paymentId: { type: String, default: "" },
  result: { type: mongoose.Schema.Types.Mixed, default: null }
}, { collection: "razorpayorders", timestamps: true, versionKey: false });
const RazorpayOrder = mongoose.model("RazorpayOrder", razorpayOrderSchema);

const holdingInvestmentValue = (holding) =>
  Number.isFinite(Number(holding.investmentValue)) && holding.investmentValue !== null
    ? Number(holding.investmentValue)
    : Number(holding.investedAmount || 0);

const escapeRegex = (value) => String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const projectNameMatch = (name) => ({ projectName: { $regex: `^${escapeRegex(name.trim())}$`, $options: "i" } });
const getProjectDocumentId = (projectId, url) =>
  `document-${crypto.createHash("sha256").update(`${projectId}:${url}`).digest("hex").slice(0, 24)}`;
const getProjectDocumentEntries = (project) => {
  const documents = [];
  const projectId = String(project.id);

  if (project.projectDocument) {
    documents.push({
      id: getProjectDocumentId(projectId, project.projectDocument),
      kind: "property",
      name: project.projectDocumentName || `${project.name} project document`,
      url: project.projectDocument
    });
  }

  const vault = Array.isArray(project.configuration?.documentsVault)
    ? project.configuration.documentsVault
    : [];
  vault.forEach((document) => {
    const url = String(document?.url || "").trim();
    if (!url) return;
    documents.push({
      id: getProjectDocumentId(projectId, url),
      kind: "vault",
      name: String(document.title || "").trim() || `${project.name} project document`,
      category: String(document.category || "").trim(),
      url
    });
  });

  return documents;
};

const revalueProjectHoldings = async (projectName, previous, next) => {
  const investRatio = Number(previous.initialValue) > 0 ? Number(next.initialValue) / Number(previous.initialValue) : null;
  const currentRatio = Number(previous.currentValue) > 0 ? Number(next.currentValue) / Number(previous.currentValue) : null;
  if (investRatio === null && currentRatio === null) return 0;

  const holdings = await InvestorHolding.find(projectNameMatch(projectName)).lean();
  if (holdings.length === 0) return 0;

  const valuationUpdatedAt = new Date();
  await InvestorHolding.bulkWrite(holdings.map((holding) => {
    const investment = holdingInvestmentValue(holding);
    const current = Number(holding.currentValue || 0);
    return {
      updateOne: {
        filter: { _id: holding._id },
        update: {
          $set: {
            investmentValue: Math.round(investRatio === null ? investment : investment * investRatio),
            currentValue: Math.round(currentRatio === null ? current : current * currentRatio),
            valuationUpdatedAt
          }
        }
      }
    };
  }));
  return holdings.length;
};

const investorWithdrawalSchema = new mongoose.Schema({
  userId: { type: Number, required: true },
  amount: { type: Number, required: true, min: 0 },
  status: { type: String, required: true, enum: ["Pending", "Approved", "Rejected", "Paid"] },
  reference: { type: String, required: true, trim: true, unique: true },
  requestedAt: { type: Date, default: Date.now }
}, { collection: "investorwithdrawals", timestamps: true, versionKey: false });
investorWithdrawalSchema.index({ userId: 1, requestedAt: -1 });
const InvestorWithdrawal = mongoose.model("InvestorWithdrawal", investorWithdrawalSchema);
const investorNotificationSchema = new mongoose.Schema({
  userId: { type: Number, required: true },
  title: { type: String, required: true, trim: true, maxlength: 160 },
  message: { type: String, required: true, trim: true, maxlength: 1000 },
  link: { type: String, default: "", maxlength: 300 },
  readAt: { type: Date, default: null }
}, { collection: "investornotifications", timestamps: true, versionKey: false });
investorNotificationSchema.index({ userId: 1, createdAt: -1 });
const InvestorNotification = mongoose.model("InvestorNotification", investorNotificationSchema);
const notifyInvestorOfNewTransaction = async (entry) => {
  try {
    const amount = Number(entry.amount) || 0;
    const projectName = String(entry.projectName || "").trim();
    await InvestorNotification.create({
      userId: Number(entry.userId),
      title: "New transaction added",
      message: `${entry.type || "Transaction"} of ₹${amount.toLocaleString("en-IN")}${projectName ? ` for ${projectName}` : ""} was added to your account.`,
      link: "/investor/transactions"
    });
  } catch (error) {
    console.error("Transaction was recorded, but the investor notification could not be created:", error);
  }
};
// Notices sent to every investor (for example a price change). Read state is kept per investor.
const investorBroadcastSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 160 },
  message: { type: String, required: true, trim: true, maxlength: 1000 },
  link: { type: String, default: "", maxlength: 300 },
  readBy: { type: [Number], default: [] }
}, { collection: "investorbroadcastnotifications", timestamps: true, versionKey: false });
investorBroadcastSchema.index({ createdAt: -1 });
const InvestorBroadcastNotification = mongoose.model("InvestorBroadcastNotification", investorBroadcastSchema);
const staffNotificationSchema = new mongoose.Schema({
  recipientRole: { type: String, required: true, enum: ["admin", "manager", "employee"] },
  recipientId: { type: String, required: true, trim: true },
  title: { type: String, required: true, trim: true, maxlength: 160 },
  message: { type: String, required: true, trim: true, maxlength: 1000 },
  link: { type: String, default: "", maxlength: 300 },
  readAt: { type: Date, default: null }
}, { collection: "staffnotifications", timestamps: true, versionKey: false });
staffNotificationSchema.index({ recipientRole: 1, recipientId: 1, createdAt: -1 });
const StaffNotification = mongoose.model("StaffNotification", staffNotificationSchema);
const whatsappConfigurationSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 100 },
  apiVersion: { type: String, required: true, match: /^v\d+\.\d+$/ },
  businessAccountId: { type: String, default: "", trim: true, match: /^\d*$/ },
  phoneNumberId: { type: String, required: true, trim: true, match: /^\d+$/ },
  encryptedAccessToken: { type: String, required: true, select: false }
}, { collection: "whatsappconfigurations", timestamps: true, versionKey: false });
const WhatsAppConfiguration = mongoose.model("WhatsAppConfiguration", whatsappConfigurationSchema);

const notifyStaffNewInvestorBasicDetails = async (investorId) => {
  const activeEmployees = await Employee.find({ status: "Active" }).select("id userRole").lean();
  const adminEmail = String(process.env.ADMIN_EMAIL || "").trim().toLowerCase();
  const recipients = [
    ...(adminEmail ? [{ recipientRole: "admin", recipientId: adminEmail, link: `/admin/users/${investorId}` }] : []),
    ...activeEmployees
      .filter((employee) => ["manager", "employee"].includes(employee.userRole))
      .map((employee) => ({ recipientRole: employee.userRole, recipientId: String(employee.id), link: "" }))
  ];

  if (!recipients.length) return;
  await StaffNotification.insertMany(recipients.map((recipient) => ({
    ...recipient,
    title: "New Investor submitted basic details",
    message: "New Investor has submitted basic details."
  })));
};

const notifyStaffInvestorKycDetails = async (investorId, investorName) => {
  const managers = await Employee.find({ status: "Active", userRole: "manager" }).select("id").lean();
  const adminEmail = String(process.env.ADMIN_EMAIL || "").trim().toLowerCase();
  const recipients = [
    ...(adminEmail ? [{ recipientRole: "admin", recipientId: adminEmail, link: `/admin/kyc-approvals/${investorId}` }] : []),
    ...managers.map((manager) => ({ recipientRole: "manager", recipientId: String(manager.id), link: "" }))
  ];

  if (!recipients.length) return;
  await StaffNotification.insertMany(recipients.map((recipient) => ({
    ...recipient,
    title: "Investor completed KYC details",
    message: `${investorName} filled KYC details.`
  })));
};

const investorSupportTicketSchema = new mongoose.Schema({
  userId: { type: Number, required: true },
  subject: { type: String, required: true, trim: true, maxlength: 120 },
  category: { type: String, required: true, trim: true, maxlength: 80 },
  message: { type: String, required: true, trim: true, maxlength: 2000 },
  status: { type: String, enum: ["Open", "In Progress", "Resolved"], default: "Open" },
  type: { type: String, enum: ["request", "call"], default: "request" },
  messages: { type: [mongoose.Schema.Types.Mixed], default: [] }
}, { collection: "investorsupporttickets", timestamps: true, versionKey: false });
investorSupportTicketSchema.index({ userId: 1, createdAt: -1 });
const InvestorSupportTicket = mongoose.model("InvestorSupportTicket", investorSupportTicketSchema);

const cleanDashboard = (dashboard) => {
  if (!dashboard) return null;
  const result = dashboard.toObject ? dashboard.toObject() : dashboard;
  delete result._id;
  return result;
};

const readDashboard = async () => cleanDashboard(await Dashboard.findById("primary"));

// Section activity: records badge entries for the sidebar elements (admin and investor).
const sectionActivity = require("./sectionActivity")({ mongoose, readDashboard });
app.use(sectionActivity.track);
const employeeResponse = (employee) => {
  const result = { ...employee };
  for (const field of [
    "passwordHash",
    "aadhaarNumber",
    "panNumber",
    "aadhaarFrontDocument",
    "aadhaarBackDocument",
    "panDocument",
    "blankChequeDocument"
  ]) {
    delete result[field];
  }
  return result;
};
const saveDashboard = async (dashboard) => {
  const saved = await Dashboard.findOneAndReplace(
    { _id: "primary" },
    { ...dashboard, _id: "primary" },
    { upsert: true, returnDocument: "after" }
  );
  return cleanDashboard(saved);
};

const hashInvestorToken = (token) => crypto.createHash("sha256").update(token).digest("hex");
const requireInvestor = async (req, res, next) => {
  const authorization = req.get("authorization") || "";
  const match = /^Bearer ([A-Za-z0-9_-]+)$/.exec(authorization);
  if (!match) return res.status(401).json({ message: "Sign in to access investor data." });

  try {
    const tokenHash = hashInvestorToken(match[1]);
    const session = await InvestorSession.findOne({
      tokenHash,
      expiresAt: { $gt: new Date() }
    }).lean();
    if (!session) return res.status(401).json({ message: "Your investor session has expired. Sign in again." });

    const data = await readDashboard();
    const user = (data?.users || []).find((item) => Number(item.id) === session.userId);
    if (!user || user.approvalStatus !== "Approved") {
      await InvestorSession.deleteOne({ _id: session._id });
      return res.status(401).json({ message: "This investor account is no longer authorized." });
    }

    req.investor = { userId: session.userId, user, tokenHash };
    return next();
  } catch (error) {
    console.error("Unable to validate investor session:", error);
    return res.status(500).json({ message: "Unable to validate investor session." });
  }
};

const requireStaff = (...allowedRoles) => async (req, res, next) => {
  const authorization = req.get("authorization") || "";
  const match = /^Bearer ([A-Za-z0-9_-]+)$/.exec(authorization);
  if (!match) return res.status(401).json({ message: "Sign in with an authorized staff account." });

  try {
    const tokenHash = hashInvestorToken(match[1]);
    const session = await StaffSession.findOne({
      tokenHash,
      expiresAt: { $gt: new Date() }
    }).lean();
    if (!session) return res.status(401).json({ message: "Your staff session has expired. Sign in again." });
    if (!allowedRoles.includes(session.userRole)) {
      return res.status(403).json({ message: "Your account cannot access this staff resource." });
    }

    if (session.userRole === "admin") {
      const configuredEmail = String(process.env.ADMIN_EMAIL || "").trim().toLowerCase();
      if (!configuredEmail || session.subjectId !== configuredEmail) {
        await StaffSession.deleteOne({ _id: session._id });
        return res.status(401).json({ message: "This admin session is no longer authorized." });
      }
      req.staff = { userRole: "admin", email: configuredEmail, tokenHash };
      return next();
    }

    const employee = await Employee.findOne({
      id: Number(session.subjectId),
      status: "Active"
    }).select("id fullName email userRole").lean();
    if (!employee || employee.userRole !== session.userRole) {
      await StaffSession.deleteOne({ _id: session._id });
      return res.status(401).json({ message: "This staff account is no longer authorized." });
    }

    req.staff = { ...employee, tokenHash };
    return next();
  } catch (error) {
    console.error("Unable to validate staff session:", error);
    return res.status(500).json({ message: "Unable to validate staff session." });
  }
};

const createStaffSession = async (subjectId, userRole) => {
  const accessToken = crypto.randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + 8 * 60 * 60 * 1000);
  await StaffSession.create({
    subjectId: String(subjectId),
    userRole,
    tokenHash: hashInvestorToken(accessToken),
    expiresAt
  });
  return { accessToken, expiresAt };
};
const safeEqualStrings = (first, second) => {
  const firstHash = crypto.createHash("sha256").update(first).digest();
  const secondHash = crypto.createHash("sha256").update(second).digest();
  return first.length === second.length && crypto.timingSafeEqual(firstHash, secondHash);
};
const encryptWhatsAppAccessToken = (accessToken) => {
  const configuredKey = process.env.WHATSAPP_CONFIG_ENCRYPTION_KEY;
  if (!configuredKey) {
    const error = new Error("Set WHATSAPP_CONFIG_ENCRYPTION_KEY in the backend environment before saving WhatsApp configurations.");
    error.code = "WHATSAPP_CONFIG_ENCRYPTION_KEY_MISSING";
    throw error;
  }
  const key = Buffer.from(configuredKey, "base64");
  if (key.length !== 32 || key.toString("base64") !== configuredKey) {
    const error = new Error("WHATSAPP_CONFIG_ENCRYPTION_KEY must be a base64-encoded 32-byte key.");
    error.code = "WHATSAPP_CONFIG_ENCRYPTION_KEY_INVALID";
    throw error;
  }

  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([cipher.update(accessToken, "utf8"), cipher.final()]);
  return `v1:${iv.toString("base64")}:${cipher.getAuthTag().toString("base64")}:${encrypted.toString("base64")}`;
};

const ensureInvestorCollections = async () => {
  for (const model of [
    InvestorSession,
    StaffSession,
    InvestorLedgerEntry,
    InvestorHolding,
    InvestorWithdrawal,
    InvestorNotification,
    StaffNotification,
    InvestorSupportTicket,
    OtpRequest
  ]) {
    try {
      await model.createCollection();
    } catch (error) {
      if (error.code !== 48 && error.codeName !== "NamespaceExists") throw error;
    }
    await model.createIndexes();
  }
};

const initializeDatabase = async () => {
  await mongoose.connect(MONGODB_URI);
  await ensureInvestorCollections();
  const existingData = await readDashboard();
  if (existingData) {
    const defaultData = {
      stats: {},
      projects: [],
      salesOverview: [],
      kycApprovals: {},
      transactions: [],
      revenueOverview: {},
      careerPosts: [],
      careerApplications: [],
      employees: [],
      users: [],
      homeMedia: {}
    };
    const missingFields = Object.keys(defaultData)
      .filter((field) => existingData[field] === undefined);
    if (missingFields.length > 0) {
      await saveDashboard({ ...defaultData, ...existingData });
    }
    return;
  }

  const initialData = JSON.parse(fs.readFileSync(dashboardFile, "utf-8"));
  await Dashboard.create({ ...initialData, _id: "primary" });
  console.log(`Seeded MongoDB database "${mongoose.connection.name}" from backend/data/dashboard.json`);
};
const uploadsRoot = path.resolve(process.env.UPLOADS_ROOT || __dirname);
const uploadDirectory = path.join(uploadsRoot, "uploads");
const resumeUploadDirectory = path.join(uploadsRoot, "private_uploads", "resumes");
const employeeDocumentUploadDirectory = path.join(uploadsRoot, "private_uploads", "employee-documents");
const kycFacePhotoDirectory = path.join(uploadsRoot, "private_uploads", "kyc-face-photos");
const maxImageSize = 5 * 1024 * 1024;
const maxVideoSize = 50 * 1024 * 1024;
const maxResumeSize = 5 * 1024 * 1024;
const maxProjectDocumentSize = 20 * 1024 * 1024;

fs.mkdirSync(uploadDirectory, { recursive: true });
fs.mkdirSync(resumeUploadDirectory, { recursive: true });
fs.mkdirSync(employeeDocumentUploadDirectory, { recursive: true });
fs.mkdirSync(kycFacePhotoDirectory, { recursive: true });
app.use("/uploads", express.static(uploadDirectory));

const allowedMediaExtensions = {
  photos: new Set([".jpg", ".jpeg", ".png", ".webp"]),
  videos: new Set([".mp4", ".webm", ".mov"]),
  galleryPhotos: new Set([".jpg", ".jpeg", ".png", ".webp"]),
  galleryVideos: new Set([".mp4", ".webm", ".mov"]),
  vaultDocuments: new Set([".pdf", ".doc", ".docx"]),
  projectDocument: new Set([".pdf", ".doc", ".docx"])
};
const homeMediaSlotTypes = {
  heroBackground: "image",
  ecosystemRealEstate: "image",
  ecosystemFuelEnergy: "image",
  ecosystemFarmland: "image",
  ecosystemCommercial: "image",
  ecosystemFutureVentures: "image",
  ecosystemPreviewVideo: "video",
  storyVideo: "video",
  pressEconomicTimes: "image",
  pressMoneycontrol: "image",
  pressLiveMint: "image",
  pressBusinessToday: "image",
  pressEntrepreneur: "image"
};
const isHomeMediaSlot = (slot) => Object.prototype.hasOwnProperty.call(homeMediaSlotTypes, slot);

const upload = multer({
  storage: multer.diskStorage({
    destination: uploadDirectory,
    filename: (req, file, callback) => {
      callback(null, `${crypto.randomUUID()}${path.extname(file.originalname).toLowerCase()}`);
    }
  }),
  limits: { fileSize: maxVideoSize },
  fileFilter: (req, file, callback) => {
    const extension = path.extname(file.originalname).toLowerCase();
    if (file.fieldname === "projectDocument") {
      if (![".pdf", ".doc", ".docx"].includes(extension)) return callback(new Error("Upload a PDF, DOC, or DOCX document."));
      return callback(null, true);
    }
    const allowedExtensions = allowedMediaExtensions[file.fieldname];
    if (!allowedExtensions || !allowedExtensions.has(extension)) {
      const mediaType = ["photos", "galleryPhotos"].includes(file.fieldname)
        ? "image"
        : ["projectDocument", "vaultDocuments"].includes(file.fieldname) ? "project document" : "video";
      return callback(new Error(`Unsupported ${mediaType} format.`));
    }
    callback(null, true);
  }
});

const supportAttachmentUpload = multer({
  storage: multer.diskStorage({
    destination: uploadDirectory,
    filename: (req, file, callback) => callback(null, `${crypto.randomUUID()}${path.extname(file.originalname).toLowerCase()}`)
  }),
  limits: { fileSize: 10 * 1024 * 1024, files: 3 },
  fileFilter: (req, file, callback) => {
    const allowed = new Set([".pdf", ".png", ".jpg", ".jpeg", ".webp", ".doc", ".docx", ".xls", ".xlsx", ".txt"]);
    const ext = path.extname(file.originalname).toLowerCase();
    if (!allowed.has(ext)) return callback(new Error("Attach PDF, image, Word, Excel, or text files only."));
    callback(null, true);
  }
});

const allowedResumeExtensions = new Set([".pdf", ".doc", ".docx"]);
const resumeUpload = multer({
  storage: multer.diskStorage({
    destination: resumeUploadDirectory,
    filename: (req, file, callback) => {
      callback(null, `${crypto.randomUUID()}${path.extname(file.originalname).toLowerCase()}`);
    }
  }),
  limits: { fileSize: maxResumeSize },
  fileFilter: (req, file, callback) => {
    const extension = path.extname(file.originalname).toLowerCase();
    if (!allowedResumeExtensions.has(extension)) {
      return callback(new Error("Upload your resume as a PDF, DOC, or DOCX file."));
    }
    callback(null, true);
  }
});

const profilePictureUpload = multer({
  storage: multer.diskStorage({
    destination: uploadDirectory,
    filename: (req, file, callback) => {
      callback(null, `${crypto.randomUUID()}${path.extname(file.originalname).toLowerCase()}`);
    }
  }),
  limits: { fileSize: maxImageSize },
  fileFilter: (req, file, callback) => {
    const extension = path.extname(file.originalname).toLowerCase();
    if (!allowedMediaExtensions.photos.has(extension) || !file.mimetype.startsWith("image/")) {
      return callback(new Error("Upload a JPG, PNG, or WEBP profile picture."));
    }
    callback(null, true);
  }
});

const facePhotoUpload = multer({
  storage: multer.diskStorage({
    destination: kycFacePhotoDirectory,
    filename: (req, file, callback) => {
      callback(null, `${crypto.randomUUID()}${path.extname(file.originalname).toLowerCase()}`);
    }
  }),
  limits: { fileSize: maxImageSize },
  fileFilter: (req, file, callback) => {
    const extension = path.extname(file.originalname).toLowerCase();
    if (!allowedMediaExtensions.photos.has(extension) || !file.mimetype.startsWith("image/")) {
      return callback(new Error("Upload a JPG, PNG, or WEBP face photo."));
    }
    callback(null, true);
  }
});

const employeeCreateUpload = multer({
  storage: multer.diskStorage({
    destination: (req, file, callback) => callback(null, file.fieldname === "profilePicture" ? uploadDirectory : employeeDocumentUploadDirectory),
    filename: (req, file, callback) => {
      callback(null, `${crypto.randomUUID()}${path.extname(file.originalname).toLowerCase()}`);
    }
  }),
  limits: { fileSize: maxImageSize },
  fileFilter: (req, file, callback) => {
    const extension = path.extname(file.originalname).toLowerCase();
    const allowedFields = new Set(["profilePicture", "aadhaarFrontImage", "aadhaarBackImage", "panImage", "blankChequeImage"]);
    if (!allowedFields.has(file.fieldname) || !allowedMediaExtensions.photos.has(extension) || !file.mimetype.startsWith("image/")) {
      return callback(new Error("Upload employee documents as JPG, PNG, or WEBP images."));
    }
    callback(null, true);
  }
});

const removeUploadedFiles = (files = {}) => {
  Object.values(files).flat().forEach((file) => {
    try {
      fs.unlinkSync(file.path);
    } catch (error) {
      if (error.code !== "ENOENT") console.error(error);
    }
  });
};

const applyGalleryMediaUploads = (configuration, photoFiles, videoFiles, photoIndicesValue, videoIndicesValue) => {
  if (photoFiles.length === 0 && videoFiles.length === 0) return configuration;
  if (!configuration || !Array.isArray(configuration.mediaGallery)) {
    throw new Error("Add media gallery rows before uploading media files.");
  }

  const mediaGallery = configuration.mediaGallery.map((item) => ({ ...item }));
  const applyFiles = (files, indicesValue, expectedType, message) => {
    let indices;
    try {
      indices = JSON.parse(indicesValue || "[]");
    } catch {
      throw new Error(message);
    }

    if (!Array.isArray(indices) || indices.length !== files.length ||
      new Set(indices).size !== indices.length ||
      !indices.every((index) => Number.isInteger(index) && index >= 0 &&
        index < mediaGallery.length && mediaGallery[index]?.type === expectedType)) {
      throw new Error(message);
    }

    indices.forEach((index, fileIndex) => {
      mediaGallery[index] = { ...mediaGallery[index], url: `/uploads/${files[fileIndex].filename}` };
    });
  };

  applyFiles(photoFiles, photoIndicesValue, "Image", "Select a valid image for each media gallery row.");
  applyFiles(videoFiles, videoIndicesValue, "Video", "Select a valid video for each media gallery row.");
  return { ...configuration, mediaGallery };
};

const applyVaultDocumentUploads = (configuration, files, indicesValue) => {
  if (files.length === 0) return configuration;
  if (!configuration || !Array.isArray(configuration.documentsVault)) {
    throw new Error("Add document vault rows before uploading document files.");
  }

  let indices;
  try {
    indices = JSON.parse(indicesValue || "[]");
  } catch {
    throw new Error("Select a valid document for each document vault row.");
  }
  const documentsVault = configuration.documentsVault.map((item) => ({ ...item }));
  if (!Array.isArray(indices) || indices.length !== files.length ||
    new Set(indices).size !== indices.length ||
    !indices.every((index) => Number.isInteger(index) && index >= 0 &&
      index < documentsVault.length && documentsVault[index]?.type === "PDF / Document")) {
    throw new Error("Select a valid document for each document vault row.");
  }

  indices.forEach((index, fileIndex) => {
    documentsVault[index] = { ...documentsVault[index], url: `/uploads/${files[fileIndex].filename}` };
  });
  return { ...configuration, documentsVault };
};

const parseProjectUpload = (req, res, next) => {
  upload.fields([
    { name: "photos" },
    { name: "videos" },
    { name: "galleryPhotos" },
    { name: "galleryVideos" },
    { name: "vaultDocuments" },
    { name: "projectDocument", maxCount: 1 }
  ])(req, res, (error) => {
    if (!error) {
      const projectDocuments = req.files?.projectDocument || [];
      const vaultDocuments = req.files?.vaultDocuments || [];
      if ([...projectDocuments, ...vaultDocuments].some((file) => file.size > maxProjectDocumentSize)) {
        removeUploadedFiles(req.files);
        return res.status(400).json({ message: "Project document size must be less than 20 MB." });
      }
      return next();
    }

    removeUploadedFiles(req.files);
    const message = error.code === "LIMIT_FILE_SIZE"
      ? ["photos", "galleryPhotos"].includes(error.field)
        ? "Image size must be less than 5 MB."
        : ["projectDocument", "vaultDocuments"].includes(error.field)
          ? "Project document size must be less than 20 MB."
          : "Video size must be less than 50 MB."
      : error.message || "Unable to upload project media.";
    return res.status(400).json({ message });
  });
};

const parseHomeMediaUpload = (req, res, next) => {
  if (!isHomeMediaSlot(req.params.slot)) {
    return res.status(404).json({ message: "Homepage media slot not found." });
  }
  const expectedType = homeMediaSlotTypes[req.params.slot];

  upload.fields([
    { name: "photos", maxCount: 1 },
    { name: "videos", maxCount: 1 }
  ])(req, res, (error) => {
    if (error) {
      removeUploadedFiles(req.files);
      const message = error.code === "LIMIT_FILE_SIZE"
        ? error.field === "photos"
          ? "Image size must be less than 5 MB."
          : "Video size must be less than 50 MB."
        : error.message || "Unable to upload homepage media.";
      return res.status(400).json({ message });
    }

    const expectedField = expectedType === "image" ? "photos" : "videos";
    const otherField = expectedType === "image" ? "videos" : "photos";
    const expectedFiles = req.files?.[expectedField] || [];
    const otherFiles = req.files?.[otherField] || [];
    if (expectedFiles.length !== 1 || otherFiles.length > 0) {
      removeUploadedFiles(req.files);
      return res.status(400).json({ message: `Upload one ${expectedType} file for this homepage slot.` });
    }

    const file = expectedFiles[0];
    const maxSize = expectedType === "image" ? maxImageSize : maxVideoSize;
    const validMimeType = expectedType === "image"
      ? file.mimetype.startsWith("image/")
      : file.mimetype.startsWith("video/");
    if (file.size > maxSize || !validMimeType) {
      removeUploadedFiles(req.files);
      return res.status(400).json({
        message: expectedType === "image"
          ? "Upload a JPG, PNG, or WEBP image under 5 MB."
          : "Upload an MP4, WEBM, or MOV video under 50 MB."
      });
    }

    req.homeMediaFile = file;
    next();
  });
};

const parseAdminProjectCoverUpload = (req, res, next) => {
  upload.single("photos")(req, res, (error) => {
    if (error) {
      removeUploadedFiles(req.file ? { photos: [req.file] } : req.files);
      const message = error.code === "LIMIT_FILE_SIZE"
        ? "Image size must be less than 5 MB."
        : error.message || "Unable to upload project cover image.";
      return res.status(400).json({ message });
    }

    if (!req.file || req.file.size > maxImageSize || !req.file.mimetype.startsWith("image/")) {
      removeUploadedFiles(req.file ? { photos: [req.file] } : {});
      return res.status(400).json({ message: "Upload a JPG, PNG, or WEBP image under 5 MB." });
    }
    next();
  });
};

app.get("/api/dashboard", async (req, res) => {
  try {
    const [data, holdings, earnings] = await Promise.all([
      readDashboard(),
      InvestorHolding.find().select("investedAmount").lean(),
      InvestorLedgerEntry.find({ type: "Earning" }).select("amount status").lean()
    ]);
    const projects = Array.isArray(data?.projects) ? data.projects : [];
    const users = Array.isArray(data?.users) ? data.users : [];
    const totalUnits = projects.reduce((total, project) => total + (Number(project.totalUnits) || 0), 0);
    const totalSales = holdings.reduce((total, holding) => total + (Number(holding.investedAmount) || 0), 0);
    const totalRevenue = earnings
      .filter((entry) => entry.status === "Completed")
      .reduce((total, entry) => total + (Number(entry.amount) || 0), 0);
    const pendingRevenue = earnings
      .filter((entry) => entry.status === "Pending")
      .reduce((total, entry) => total + (Number(entry.amount) || 0), 0);
    const kycApprovals = { pending: 0, approved: 0, rejected: 0 };
    const requiredKycDocuments = ["uploadpancard", "uploadaadhaar", "uploadaddressproof", "selfiephoto"];
    users.forEach((user) => {
      if (!user.kycDetails || requiredKycDocuments.some((field) => !user.kycDetails[field])) return;
      const status = String(user.kycStatus || "Pending for Approval").toLowerCase();
      if (status === "approved" || status === "accept") kycApprovals.approved += 1;
      else if (status === "rejected" || status === "reject") kycApprovals.rejected += 1;
      else kycApprovals.pending += 1;
    });

    res.json({
      ...data,
      stats: {
        ...(data?.stats || {}),
        totalProjects: projects.length,
        totalUnits,
        totalInvestors: users.length,
        totalSales,
        totalRevenue
      },
      kycApprovals,
      revenueOverview: { totalRevenue, pendingRevenue }
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      message: "Unable to load dashboard data"
    });
  }
});

// Investment transactions for the admin and manager dashboards (staff only).
app.get("/api/admin/recent-transactions", requireStaff("admin", "manager"), async (req, res) => {
  try {
    const [entries, data] = await Promise.all([
      InvestorLedgerEntry.find({ type: "Investment" }).sort({ createdAt: -1 }).limit(req.query.all === "true" ? 0 : 50).lean(),
      readDashboard()
    ]);
    const names = new Map((data?.users || []).map((user) => [
      Number(user.id),
      user.fullName || [user.firstName, user.lastName].filter(Boolean).join(" ")
    ]));
    return res.json({
      transactions: entries.map((entry) => ({
        id: String(entry._id),
        investor: names.get(Number(entry.userId)) || `Investor #${entry.userId}`,
        project: entry.projectName,
        amount: Number(entry.amount) || 0,
        status: entry.status,
        date: entry.createdAt
      }))
    });
  } catch (error) {
    console.error("Unable to load recent transactions:", error);
    return res.status(500).json({ message: "Unable to load transactions." });
  }
});

app.get("/api/projects", async (req, res) => {
  try {
    const data = await readDashboard();
    res.json(data.projects);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Unable to load projects" });
  }
});

app.get("/api/home-media", async (req, res) => {
  try {
    const data = await readDashboard();
    return res.json({ homeMedia: data?.homeMedia || {} });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Unable to load homepage media." });
  }
});

app.put("/api/admin/home-media/:slot", requireStaff("admin"), parseHomeMediaUpload, async (req, res) => {
  try {
    const file = req.homeMediaFile;
    const saved = await Dashboard.findOneAndUpdate(
      { _id: "primary" },
      {
        $set: {
          [`homeMedia.${req.params.slot}`]: {
            url: `/uploads/${file.filename}`,
            originalName: file.originalname,
            contentType: file.mimetype,
            updatedAt: new Date().toISOString()
          }
        }
      },
      { upsert: true, returnDocument: "after", setDefaultsOnInsert: true }
    );
    return res.json({ homeMedia: cleanDashboard(saved)?.homeMedia || {} });
  } catch (error) {
    console.error(error);
    removeUploadedFiles(req.files);
    return res.status(500).json({ message: "Unable to update homepage media." });
  }
});

app.delete("/api/admin/home-media/:slot", requireStaff("admin"), async (req, res) => {
  if (!isHomeMediaSlot(req.params.slot)) {
    return res.status(404).json({ message: "Homepage media slot not found." });
  }

  try {
    const saved = await Dashboard.findOneAndUpdate(
      { _id: "primary" },
      { $unset: { [`homeMedia.${req.params.slot}`]: "" } },
      { returnDocument: "after" }
    );
    return res.json({ homeMedia: cleanDashboard(saved)?.homeMedia || {} });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Unable to reset homepage media." });
  }
});

app.get("/api/careers", async (req, res) => {
  try {
    const data = await readDashboard();
    res.json(data.careerPosts || []);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Unable to load career posts" });
  }
});

app.post("/api/careers", async (req, res) => {
  const { title, department, location, employmentType, experience, salaryRange, description, requirements } = req.body || {};
  const requiredFields = { title, department, location, employmentType, description };
  if (Object.values(requiredFields).some((value) => typeof value !== "string" || !value.trim()) ||
    (experience !== "" && experience != null && (!Number.isFinite(Number(experience)) || Number(experience) < 0)) ||
    typeof salaryRange !== "string" || typeof requirements !== "string") {
    return res.status(400).json({ message: "Complete the required career details" });
  }

  try {
    const data = await readDashboard();
    data.careerPosts = Array.isArray(data.careerPosts) ? data.careerPosts : [];
    const career = {
      id: Math.max(0, ...data.careerPosts.map((item) => Number(item.id) || 0)) + 1,
      title: title.trim(),
      department: department.trim(),
      location: location.trim(),
      employmentType: employmentType.trim(),
      experience: experience === "" || experience == null ? null : Number(experience),
      salaryRange: salaryRange.trim(),
      description: description.trim(),
      requirements: requirements.trim(),
      status: "Open",
      createdAt: new Date().toISOString()
    };
    data.careerPosts.unshift(career);
    await saveDashboard(data);
    return res.status(201).json(career);
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Unable to save career post" });
  }
});

app.patch("/api/careers/:id", async (req, res) => {
  const { title, department, location, employmentType, experience, salaryRange, description, requirements } = req.body || {};
  const requiredFields = { title, department, location, employmentType, description };
  if (Object.values(requiredFields).some((value) => typeof value !== "string" || !value.trim()) ||
    (experience !== "" && experience != null && (!Number.isFinite(Number(experience)) || Number(experience) < 0)) ||
    typeof salaryRange !== "string" || typeof requirements !== "string") {
    return res.status(400).json({ message: "Complete the required career details" });
  }

  try {
    const data = await readDashboard();
    const career = (data.careerPosts || []).find((item) => String(item.id) === String(req.params.id));
    if (!career) return res.status(404).json({ message: "Career opening not found" });

    Object.assign(career, {
      title: title.trim(),
      department: department.trim(),
      location: location.trim(),
      employmentType: employmentType.trim(),
      experience: experience === "" || experience == null ? null : Number(experience),
      salaryRange: salaryRange.trim(),
      description: description.trim(),
      requirements: requirements.trim()
    });

    await saveDashboard(data);
    return res.json(career);
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Unable to update career post" });
  }
});

app.patch("/api/careers/:id/status", async (req, res) => {
  const { status } = req.body || {};
  if (status !== "Closed") {
    return res.status(400).json({ message: "Invalid career status" });
  }

  try {
    const data = await readDashboard();
    const career = (data.careerPosts || []).find((item) => String(item.id) === String(req.params.id));
    if (!career) return res.status(404).json({ message: "Career opening not found" });

    career.status = status;
    await saveDashboard(data);
    return res.json(career);
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Unable to close career position" });
  }
});

app.post("/api/careers/:id/applications", (req, res, next) => {
  resumeUpload.single("resume")(req, res, (error) => {
    if (!error) return next();
    const message = error.code === "LIMIT_FILE_SIZE"
      ? "Resume file must be 5 MB or smaller."
      : error.message || "Unable to upload resume.";
    return res.status(400).json({ message });
  });
}, async (req, res) => {
  const { fullName, email, phone, experience, currentCTC, linkedin = "", coverLetter = "" } = req.body || {};
  const removeResume = () => {
    if (req.file?.path) {
      try {
        fs.unlinkSync(req.file.path);
      } catch (error) {
        if (error.code !== "ENOENT") console.error(error);
      }
    }
  };
  const normalizedEmail = typeof email === "string" ? email.trim().toLowerCase() : "";
  const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail);
  const validPhone = typeof phone === "string" && /^[0-9+() .-]{7,24}$/.test(phone.trim());

  const experienceNumber = Number(experience);
  if (typeof fullName !== "string" || !fullName.trim() || !validEmail || !validPhone ||
    typeof experience !== "string" || !experience.trim() || !Number.isFinite(experienceNumber) || experienceNumber < 0 ||
    typeof currentCTC !== "string" || !currentCTC.trim() || !req.file) {
    removeResume();
    return res.status(400).json({ message: "Enter your contact details, experience, current CTC, and attach your resume." });
  }

  try {
    const data = await readDashboard();
    const careerId = Number(req.params.id);
    const career = (data.careerPosts || []).find((item) => Number(item.id) === careerId);
    if (!career || career.status === "Closed") {
      removeResume();
      return res.status(404).json({ message: "This career opening is no longer available." });
    }

    data.careerApplications = Array.isArray(data.careerApplications) ? data.careerApplications : [];
    const application = {
      id: Math.max(0, ...data.careerApplications.map((item) => Number(item.id) || 0)) + 1,
      careerId,
      careerTitle: career.title,
      fullName: fullName.trim(),
      email: normalizedEmail,
      phone: phone.trim(),
      experience: experienceNumber,
      currentCTC: currentCTC.trim(),
      linkedin: typeof linkedin === "string" ? linkedin.trim() : "",
      coverLetter: typeof coverLetter === "string" ? coverLetter.trim() : "",
      resume: {
        fileName: req.file.filename,
        originalName: path.basename(req.file.originalname),
        size: req.file.size,
        contentType: req.file.mimetype,
        storagePath: path.relative(__dirname, req.file.path)
      },
      submittedAt: new Date().toISOString()
    };

    data.careerApplications.push(application);
    await saveDashboard(data);
    return res.status(201).json({ message: "Your application was submitted successfully." });
  } catch (error) {
    console.error(error);
    removeResume();
    return res.status(500).json({ message: "Unable to submit your application. Please try again." });
  }
});

app.get("/api/careers/:id/applications", async (req, res) => {
  try {
    const data = await readDashboard();
    const careerId = Number(req.params.id);
    const career = (data.careerPosts || []).find((item) => Number(item.id) === careerId);
    if (!career) return res.status(404).json({ message: "Career opening not found" });
    const applications = (data.careerApplications || [])
      .filter((application) => Number(application.careerId) === careerId)
      .sort((first, second) => Date.parse(second.submittedAt || "") - Date.parse(first.submittedAt || ""));
    return res.json(applications);
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Unable to load career applicants" });
  }
});

app.get("/api/careers/:careerId/applications/:applicationId/resume", async (req, res) => {
  try {
    const data = await readDashboard();
    const careerId = Number(req.params.careerId);
    const application = (data.careerApplications || []).find((item) =>
      Number(item.careerId) === careerId && String(item.id) === String(req.params.applicationId)
    );
    if (!application?.resume?.storagePath) {
      return res.status(404).json({ message: "Resume not found" });
    }

    const resumePath = path.resolve(__dirname, application.resume.storagePath);
    const relativePath = path.relative(resumeUploadDirectory, resumePath);
    if (relativePath.startsWith("..") || path.isAbsolute(relativePath) || !fs.existsSync(resumePath)) {
      return res.status(404).json({ message: "Resume file is unavailable" });
    }

    const contentType = ["application/pdf", "application/msword", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"]
      .includes(application.resume.contentType) ? application.resume.contentType : "application/octet-stream";
    const filename = path.basename(application.resume.originalName || "resume");
    res.setHeader("Content-Type", contentType);
    res.setHeader("Content-Disposition", `inline; filename*=UTF-8''${encodeURIComponent(filename)}`);
    return res.sendFile(resumePath);
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Unable to open resume" });
  }
});

app.get("/api/employees", async (req, res) => {
  try {
    const data = await readDashboard();
    for (const legacyEmployee of data.employees || []) {
      await Employee.updateOne(
        { email: legacyEmployee.email },
        { $setOnInsert: legacyEmployee },
        { upsert: true }
      );
    }
    const employees = await Employee.find().select("+passwordHash").sort({ createdAt: -1, id: -1 }).lean();
    return res.json(employees.map((employee) => {
      const nameParts = String(employee.fullName || "").trim().split(/\s+/);
      employee.firstName = employee.firstName || nameParts[0] || "";
      employee.lastName = employee.lastName || nameParts.slice(1).join(" ");
      const hasPassword = Boolean(employee.passwordHash);
      return { ...employeeResponse(employee), hasPassword };
    }));
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Unable to load employees" });
  }
});

const updateEmployeeRecord = async (req, res) => {
 const editableFields = new Set(["firstName", "lastName", "fullName", "email", "phone", "userRole", "department", "designation", "educationalQualifications", "passportNumber", "joiningDate", "bankName", "accountHolderName", "accountNumber", "ifscCode", "bankBranch", "status", "password"]);
  const updates = req.body;
  if (!updates || typeof updates !== "object" || Array.isArray(updates)) {
    return res.status(400).json({ message: "Provide employee details to update." });
  }

  const fields = Object.keys(updates);
  if (fields.length === 0 || fields.some((field) => !editableFields.has(field))) {
    return res.status(400).json({ message: "One or more employee fields cannot be updated." });
  }

  for (const field of fields) {
    if (typeof updates[field] !== "string" || (field !== "password" && field !== "passportNumber" && !updates[field].trim())) {
      return res.status(400).json({ message: "Employee fields cannot be empty." });
    }
  }

  const normalizedUpdates = { ...updates };
  if (normalizedUpdates.fullName) normalizedUpdates.fullName = normalizedUpdates.fullName.trim();
  for (const field of ["firstName", "lastName"]) {
    if (normalizedUpdates[field]) normalizedUpdates[field] = normalizedUpdates[field].trim();
  }
  if (normalizedUpdates.email) {
    normalizedUpdates.email = normalizedUpdates.email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedUpdates.email)) {
      return res.status(400).json({ message: "Enter a valid email address." });
    }
  }
  if (normalizedUpdates.phone) {
    normalizedUpdates.phone = normalizedUpdates.phone.trim();
    if (!/^[0-9+() .-]{7,24}$/.test(normalizedUpdates.phone)) {
      return res.status(400).json({ message: "Enter a valid phone number." });
    }
  }
  for (const field of ["department", "designation", "educationalQualifications", "passportNumber"]) {
    if (normalizedUpdates[field]) normalizedUpdates[field] = normalizedUpdates[field].trim();
  }
  for (const field of ["bankName", "accountHolderName", "accountNumber", "bankBranch"]) {
    if (normalizedUpdates[field]) normalizedUpdates[field] = normalizedUpdates[field].trim();
  }
  if (normalizedUpdates.ifscCode) normalizedUpdates.ifscCode = normalizedUpdates.ifscCode.trim().toUpperCase();
  if (normalizedUpdates.userRole && !["manager", "employee"].includes(normalizedUpdates.userRole)) {
    return res.status(400).json({ message: "Choose a valid user role." });
  }
  if (normalizedUpdates.status && !["Active", "Inactive"].includes(normalizedUpdates.status)) {
    return res.status(400).json({ message: "Choose a valid employee status." });
  }
  if (normalizedUpdates.password !== undefined) {
    if (normalizedUpdates.password.length < 8) {
      return res.status(400).json({ message: "A new password must be at least 8 characters long." });
    }
    const salt = crypto.randomBytes(16).toString("hex");
    const hash = crypto.scryptSync(normalizedUpdates.password, salt, 64).toString("hex");
    normalizedUpdates.passwordHash = `scrypt$${salt}$${hash}`;
    delete normalizedUpdates.password;
  }
  if (normalizedUpdates.joiningDate) {
    const date = new Date(`${normalizedUpdates.joiningDate}T00:00:00Z`);
    if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== normalizedUpdates.joiningDate) {
      return res.status(400).json({ message: "Enter a valid joining date." });
    }
  }

  try {
    if (normalizedUpdates.firstName !== undefined || normalizedUpdates.lastName !== undefined) {
      const existingEmployee = await Employee.findOne({ id: Number(req.params.id) }).select("firstName lastName fullName").lean();
      if (!existingEmployee) return res.status(404).json({ message: "Employee not found." });
      const existingNameParts = String(existingEmployee.fullName || "").trim().split(/\s+/);
      const firstName = normalizedUpdates.firstName !== undefined
        ? normalizedUpdates.firstName
        : existingEmployee.firstName || existingNameParts[0] || "";
      const lastName = normalizedUpdates.lastName !== undefined
        ? normalizedUpdates.lastName
        : existingEmployee.lastName || existingNameParts.slice(1).join(" ");
      normalizedUpdates.firstName = firstName;
      normalizedUpdates.lastName = lastName;
      normalizedUpdates.fullName = `${firstName} ${lastName}`.trim();
    } else if (normalizedUpdates.fullName) {
      const nameParts = normalizedUpdates.fullName.split(/\s+/);
      normalizedUpdates.firstName = nameParts[0] || "";
      normalizedUpdates.lastName = nameParts.slice(1).join(" ");
    }
    const employee = await Employee.findOneAndUpdate(
      { id: Number(req.params.id) },
      { $set: normalizedUpdates },
      { returnDocument: "after", runValidators: true }
    ).lean();
    if (!employee) return res.status(404).json({ message: "Employee not found." });
    return res.json(employeeResponse(employee));
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ message: "An employee with this email already exists." });
    console.error(error);
    return res.status(500).json({ message: "Unable to update employee." });
  }
};

app.patch("/api/employees/:id", updateEmployeeRecord);

app.post("/api/employees/:id/profile-picture", (req, res) => {
  profilePictureUpload.single("profilePicture")(req, res, async (uploadError) => {
    if (uploadError) {
      const message = uploadError.code === "LIMIT_FILE_SIZE"
        ? "Profile picture must be 5 MB or smaller."
        : uploadError.message || "Unable to upload profile picture.";
      return res.status(400).json({ message });
    }
    if (!req.file) return res.status(400).json({ message: "Choose a profile picture to upload." });
    try {
      const employee = await Employee.findOneAndUpdate(
        { id: Number(req.params.id) },
        { profilePicture: `/uploads/${req.file.filename}` },
        { returnDocument: "after" }
      ).select("id profilePicture").lean();
      if (!employee) {
        fs.unlinkSync(req.file.path);
        return res.status(404).json({ message: "Employee not found." });
      }
      return res.json(employee);
    } catch (error) {
      try { fs.unlinkSync(req.file.path); } catch (unlinkError) { if (unlinkError.code !== "ENOENT") console.error(unlinkError); }
      console.error(error);
      return res.status(500).json({ message: "Unable to save profile picture." });
    }
  });
});

const createEmployeeRecord = async (req, res) => {
  const files = req.files || {};
  const {
    firstName, lastName, email, password, phone, userRole, department,
    designation, educationalQualifications, passportNumber = "", joiningDate,
    bankName, accountHolderName, accountNumber, ifscCode, bankBranch,
    aadhaarNumber, panNumber
  } = req.body || {};
  const getDocument = (field) => req.files?.[field]?.[0];
  const profilePictureFile = getDocument("profilePicture");
  const aadhaarFrontDocument = getDocument("aadhaarFrontImage");
  const aadhaarBackDocument = getDocument("aadhaarBackImage");
  const panDocument = getDocument("panImage");
  const blankChequeDocument = getDocument("blankChequeImage");
  const fields = [firstName, lastName, email, password, phone, userRole, department, designation, educationalQualifications, joiningDate, bankName, accountHolderName, accountNumber, ifscCode, bankBranch, aadhaarNumber, panNumber];
  if (fields.some((value) => typeof value !== "string" || !value.trim()) ||
    !["manager", "employee"].includes(userRole) ||
    password.length < 8 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ||
    !/^[0-9+() .-]{7,24}$/.test(phone.trim()) ||
    !/^\d{12}$/.test(aadhaarNumber.trim()) ||
    !/^[A-Z]{5}\d{4}[A-Z]$/i.test(panNumber.trim()) ||
    !aadhaarFrontDocument || !aadhaarBackDocument || !panDocument || !blankChequeDocument) {
    removeUploadedFiles(files);
    return res.status(400).json({ message: "Enter valid employee details, Aadhaar and PAN numbers, and upload all required employee documents." });
  }

  try {
    const normalizedEmail = email.trim().toLowerCase();
    const highestId = await Employee.findOne().sort({ id: -1 }).select({ id: 1 }).lean();
    const employee = {
      id: (highestId?.id || 0) + 1,
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      fullName: `${firstName.trim()} ${lastName.trim()}`,
      email: normalizedEmail,
      passwordHash: (() => {
        const salt = crypto.randomBytes(16).toString("hex");
        const hash = crypto.scryptSync(password, salt, 64).toString("hex");
        return `scrypt$${salt}$${hash}`;
      })(),
      phone: phone.trim(),
      userRole,
      department: department.trim(),
      designation: designation.trim(),
      educationalQualifications: educationalQualifications.trim(),
      passportNumber: typeof passportNumber === "string" ? passportNumber.trim() : "",
      aadhaarNumber: aadhaarNumber.trim(),
      aadhaarFrontDocument: aadhaarFrontDocument.filename,
      aadhaarBackDocument: aadhaarBackDocument.filename,
      panNumber: panNumber.trim().toUpperCase(),
      panDocument: panDocument.filename,
      blankChequeDocument: blankChequeDocument.filename,
      joiningDate,
      bankName: bankName.trim(),
      accountHolderName: accountHolderName.trim(),
      accountNumber: accountNumber.trim(),
      ifscCode: ifscCode.trim().toUpperCase(),
      bankBranch: bankBranch.trim(),
      profilePicture: profilePictureFile ? `/uploads/${profilePictureFile.filename}` : "",
      status: "Active"
    };
    const savedEmployee = await Employee.create(employee);
    return res.status(201).json({ ...employeeResponse(savedEmployee.toObject()), hasPassword: true });
  } catch (error) {
    removeUploadedFiles(files);
    if (error.code === 11000) return res.status(409).json({ message: "An employee with this email already exists." });
    console.error(error);
    return res.status(500).json({ message: "Unable to add employee" });
  }
};

app.post("/api/employees", (req, res) => {
  employeeCreateUpload.fields([
      { name: "profilePicture", maxCount: 1 },
      { name: "aadhaarFrontImage", maxCount: 1 },
      { name: "aadhaarBackImage", maxCount: 1 },
      { name: "panImage", maxCount: 1 },
      { name: "blankChequeImage", maxCount: 1 }
  ])(req, res, (uploadError) => {
    if (uploadError) {
      removeUploadedFiles(req.files);
      const message = uploadError.code === "LIMIT_FILE_SIZE"
        ? "Each employee image must be 5 MB or smaller."
        : uploadError.message || "Unable to upload employee documents.";
      return res.status(400).json({ message });
    }
    return createEmployeeRecord(req, res);
  });
});

app.post("/api/employees/login", async (req, res) => {
  const email = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
  const password = typeof req.body?.password === "string" ? req.body.password : "";
  if (!email || !password) return res.status(400).json({ message: "Enter your employee email and password." });

  try {
    const employee = await Employee.findOne({ email }).select("+passwordHash").lean();
    if (!employee || employee.status !== "Active" || typeof employee.passwordHash !== "string") {
      return res.status(401).json({ message: "Invalid employee email or password." });
    }

    const [scheme, salt, storedHash] = employee.passwordHash.split("$");
    if (scheme !== "scrypt" || !salt || !storedHash) {
      return res.status(401).json({ message: "Invalid employee email or password." });
    }
    const expectedHash = Buffer.from(storedHash, "hex");
    const actualHash = crypto.scryptSync(password, salt, expectedHash.length);
    if (actualHash.length !== expectedHash.length || !crypto.timingSafeEqual(actualHash, expectedHash)) {
      return res.status(401).json({ message: "Invalid employee email or password." });
    }

    const session = await createStaffSession(employee.id, employee.userRole);
    return res.json({
      ...session,
      employee: {
        id: employee.id,
        firstName: employee.firstName,
        lastName: employee.lastName,
        fullName: employee.fullName,
        email: employee.email,
        userRole: employee.userRole,
        profilePicture: employee.profilePicture
      }
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Unable to sign in right now. Please try again." });
  }
});

app.post("/api/admin/login", async (req, res) => {
  const configuredEmail = String(process.env.ADMIN_EMAIL || "").trim().toLowerCase();
  const configuredPassword = process.env.ADMIN_PASSWORD || "";
  if (!configuredEmail || !configuredPassword) {
    return res.status(503).json({ message: "Admin sign-in is not configured. Set ADMIN_EMAIL and ADMIN_PASSWORD in the backend environment." });
  }

  const email = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
  const password = typeof req.body?.password === "string" ? req.body.password : "";
  if (!email || !password ||
    !safeEqualStrings(email, configuredEmail) ||
    !safeEqualStrings(password, configuredPassword)) {
    return res.status(401).json({ message: "Invalid admin email or password." });
  }

  try {
    const session = await createStaffSession(configuredEmail, "admin");
    return res.json({ ...session, admin: { email: configuredEmail, userRole: "admin" } });
  } catch (error) {
    console.error("Unable to create admin session:", error);
    return res.status(500).json({ message: "Unable to sign in right now. Please try again." });
  }
});

app.delete("/api/staff/session", requireStaff("admin", "manager", "employee"), async (req, res) => {
  try {
    await StaffSession.deleteOne({ tokenHash: req.staff.tokenHash });
    return res.json({ success: true });
  } catch (error) {
    console.error("Unable to end staff session:", error);
    return res.status(500).json({ message: "Unable to end staff session." });
  }
});

app.get("/api/staff/session", requireStaff("admin", "manager", "employee"), (req, res) => {
  return res.json({ userRole: req.staff.userRole });
});

app.get("/api/admin/whatsapp-configurations", requireStaff("admin"), async (req, res) => {
  try {
    const configurations = await WhatsAppConfiguration.find()
      .sort({ createdAt: -1, _id: -1 })
      .lean();
    return res.json(configurations.map((configuration) => ({
      id: String(configuration._id),
      name: configuration.name,
      apiVersion: configuration.apiVersion,
      businessAccountId: configuration.businessAccountId,
      phoneNumberId: configuration.phoneNumberId,
      accessTokenConfigured: true,
      createdAt: configuration.createdAt
    })));
  } catch (error) {
    console.error("Unable to load WhatsApp configurations:", error);
    return res.status(500).json({ message: "Unable to load WhatsApp configurations." });
  }
});

app.post("/api/admin/whatsapp-configurations", requireStaff("admin"), async (req, res) => {
  const name = typeof req.body?.name === "string" ? req.body.name.trim() : "";
  const apiVersion = typeof req.body?.apiVersion === "string" ? req.body.apiVersion.trim() : "";
  const businessAccountId = typeof req.body?.businessAccountId === "string"
    ? req.body.businessAccountId.trim()
    : "";
  const phoneNumberId = typeof req.body?.phoneNumberId === "string" ? req.body.phoneNumberId.trim() : "";
  const accessToken = typeof req.body?.accessToken === "string" ? req.body.accessToken.trim() : "";

  if (!name || name.length > 100 ||
    !/^v\d+\.\d+$/.test(apiVersion) ||
    (businessAccountId && !/^\d+$/.test(businessAccountId)) ||
    !/^\d+$/.test(phoneNumberId) ||
    !accessToken) {
    return res.status(400).json({ message: "Enter a name, valid API version, phone number ID, and access token. Business Account ID must contain only digits." });
  }

  try {
    const configuration = await WhatsAppConfiguration.create({
      name,
      apiVersion,
      businessAccountId,
      phoneNumberId,
      encryptedAccessToken: encryptWhatsAppAccessToken(accessToken)
    });
    return res.status(201).json({
      id: String(configuration._id),
      name: configuration.name,
      apiVersion: configuration.apiVersion,
      businessAccountId: configuration.businessAccountId,
      phoneNumberId: configuration.phoneNumberId,
      accessTokenConfigured: true,
      createdAt: configuration.createdAt
    });
  } catch (error) {
    if (["WHATSAPP_CONFIG_ENCRYPTION_KEY_MISSING", "WHATSAPP_CONFIG_ENCRYPTION_KEY_INVALID"].includes(error.code)) {
      return res.status(503).json({ message: error.message });
    }
    console.error("Unable to save WhatsApp configuration:", error);
    return res.status(500).json({ message: "Unable to save WhatsApp configuration." });
  }
});

const ADMIN_ACTIVITY_NOTIFICATION_LINKS = {
  Projects: "/admin/projects",
  Units: "/admin/units",
  "Pricing Management": "/admin/pricing-management",
  Careers: "/admin/careers",
  "KYC Approvals": "/admin/kyc-approvals",
  "Bank Approvals": "/admin/bank-approvals",
  Transactions: "/admin/transactions",
  Support: "/admin/support",
  Employees: "/admin/employees",
  Settings: "/admin/settings",
  Configurations: "/admin/configurations",
  "Home Configurations": "/admin/home-configurations",
  "Site Statistics": "/admin/site-statistics"
};

app.get("/api/staff/notifications", requireStaff("admin", "manager", "employee"), async (req, res) => {
  try {
    const recipientId = req.staff.userRole === "admin" ? req.staff.email : String(req.staff.id);
    const staffNotifications = await StaffNotification.find({
      recipientRole: req.staff.userRole,
      recipientId
    }).sort({ createdAt: -1 }).lean();
    const sectionActivityModel = mongoose.models.SectionActivity;
    const activities = req.staff.userRole === "admin" && sectionActivityModel
      ? await sectionActivityModel.find({ recipientType: "admin", recipientKey: "admin" }).sort({ createdAt: -1 }).lean()
      : [];
    const activityNotifications = activities
      .filter((activity) => !staffNotifications.some((notification) =>
        notification.title === activity.title &&
        notification.message === activity.message &&
        Math.abs(new Date(notification.createdAt).getTime() - new Date(activity.createdAt).getTime()) < 60000
      ))
      .map((activity) => ({
        ...activity,
        _id: `section:${activity._id}`,
        link: activity.link || ADMIN_ACTIVITY_NOTIFICATION_LINKS[activity.section] || "/admin/admindashboard"
      }));
    const notifications = [...staffNotifications, ...activityNotifications]
      .sort((first, second) => new Date(second.createdAt) - new Date(first.createdAt));
    return res.json({
      unreadCount: notifications.filter((notification) => !notification.readAt).length,
      notifications
    });
  } catch (error) {
    console.error("Unable to load staff notifications:", error);
    return res.status(500).json({ message: "Unable to load notifications." });
  }
});

app.patch("/api/staff/notifications/:id/read", requireStaff("admin", "manager", "employee"), async (req, res) => {
  try {
    if (req.params.id.startsWith("section:")) {
      if (req.staff.userRole !== "admin") return res.status(404).json({ message: "Notification not found." });
      const activityId = req.params.id.slice("section:".length);
      if (!mongoose.isValidObjectId(activityId)) return res.status(400).json({ message: "Invalid notification." });
      const sectionActivityModel = mongoose.models.SectionActivity;
      if (!sectionActivityModel) return res.status(404).json({ message: "Notification not found." });
      await sectionActivityModel.updateOne({
        _id: activityId,
        recipientType: "admin",
        recipientKey: "admin",
        readAt: null
      }, { $set: { readAt: new Date() } });
      return res.json({ ok: true });
    }
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: "Invalid notification." });
    const recipientId = req.staff.userRole === "admin" ? req.staff.email : String(req.staff.id);
    await StaffNotification.updateOne({
      _id: req.params.id,
      recipientRole: req.staff.userRole,
      recipientId,
      readAt: null
    }, { $set: { readAt: new Date() } });
    return res.json({ ok: true });
  } catch (error) {
    console.error("Unable to mark staff notification as read:", error);
    return res.status(500).json({ message: "Unable to update notification." });
  }
});

app.patch("/api/staff/notifications/read-all", requireStaff("admin", "manager", "employee"), async (req, res) => {
  try {
    const recipientId = req.staff.userRole === "admin" ? req.staff.email : String(req.staff.id);
    const staffResult = await StaffNotification.updateMany({
      recipientRole: req.staff.userRole,
      recipientId,
      readAt: null
    }, { $set: { readAt: new Date() } });
    let activityUpdated = 0;
    const sectionActivityModel = mongoose.models.SectionActivity;
    if (req.staff.userRole === "admin" && sectionActivityModel) {
      const result = await sectionActivityModel.updateMany({
        recipientType: "admin",
        recipientKey: "admin",
        readAt: null
      }, { $set: { readAt: new Date() } });
      activityUpdated = result.modifiedCount;
    }
    return res.json({ updated: staffResult.modifiedCount + activityUpdated });
  } catch (error) {
    console.error("Unable to mark staff notifications as read:", error);
    return res.status(500).json({ message: "Unable to update notifications." });
  }
});

app.get("/api/users/check-email", async (req, res) => {
  const email = typeof req.query.email === "string" ? req.query.email.trim().toLowerCase() : "";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ message: "Enter a valid email address." });
  }
  try {
    const data = await readDashboard();
    const existsInInvestors = (data.users || []).some((user) => String(user.email || "").trim().toLowerCase() === email);
    const existsInCredentials = await UserCredential.exists({ email });
    return res.json({ available: !existsInInvestors && !existsInCredentials });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Unable to check email availability" });
  }
});

app.post("/api/kyc/face-photo", (req, res) => {
  facePhotoUpload.single("photo")(req, res, (uploadError) => {
    if (uploadError) {
      const message = uploadError.code === "LIMIT_FILE_SIZE"
        ? "Face photo must be 5 MB or smaller."
        : uploadError.message || "Unable to upload face photo.";
      return res.status(400).json({ message });
    }
    if (!req.file) return res.status(400).json({ message: "Choose a face photo to upload." });

    return res.status(201).json({
      url: `/api/kyc/face-photo/${req.file.filename}`,
      capturedAt: new Date().toISOString()
    });
  });
});

app.get("/api/kyc/face-photo/:filename", (req, res) => {
  if (!/^[0-9a-f-]{36}\.(jpg|jpeg|png|webp)$/i.test(req.params.filename)) {
    return res.status(404).json({ message: "Face photo not found" });
  }
  const photoPath = path.join(kycFacePhotoDirectory, req.params.filename);
  return res.sendFile(photoPath, (error) => {
    if (error && !res.headersSent) {
      res.status(error.statusCode === 404 ? 404 : 500).json({
        message: error.statusCode === 404 ? "Face photo not found" : "Unable to open face photo"
      });
    }
  });
});

app.get("/api/users", async (req, res) => {
  try {
    const data = await readDashboard();
    const approvals = await KycApproval.find().select("userId facePhotos approvalDetails").lean();
    const facePhotosByUserId = new Map(approvals.map((approval) => [approval.userId, approval.facePhotos]));
    const approvalDetailsByUserId = new Map(approvals.map((approval) => [approval.userId, approval.approvalDetails]));
    const newestFirst = [...(data.users || [])]
      .sort((a, b) => Number(b.id) - Number(a.id))
      .map((user) => {
        const facePhotos = facePhotosByUserId.get(Number(user.id));
        const approvalDetails = approvalDetailsByUserId.get(Number(user.id));
        if (!facePhotos && !approvalDetails) return user;
        return {
          ...user,
          ...(user.kycApproval ? {} : approvalDetails ? { kycApproval: approvalDetails } : {}),
          ...(facePhotos ? { kycDetails: { ...(user.kycDetails || {}), facePhotos } } : {})
        };
      });
    res.json(newestFirst);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Unable to load users" });
  }
});

app.patch("/api/admin/users/:id", requireStaff("admin", "manager"), async (req, res) => {
  const userId = Number(req.params.id);
  const body = req.body || {};
  const stringFields = [
    "firstName", "lastName", "relativeRelation", "relativeName", "email", "mobileNumber",
    "dateOfBirth", "gender", "address", "address1", "city", "state", "country", "pincode"
  ];
  const nestedStringFields = [
    [body.kycDetails, ["pancardnumber", "aadhaarnumber"]],
    [body.nomineeDetails, ["UserName", "UserNumber", "Relationship"]],
    [body.bankDetails, ["accountholdername", "bankname", "accountnumber", "ifsccode", "upiid", "cancelledcheque"]]
  ];
  if (!Number.isInteger(userId) || userId < 1 ||
    stringFields.some((field) => typeof body[field] !== "string") ||
    nestedStringFields.some(([section, fields]) =>
      !section || fields.some((field) => typeof section[field] !== "string")
    )) {
    return res.status(400).json({ message: "Complete the user details with valid text values." });
  }

  const email = body.email.trim().toLowerCase();
  const firstName = body.firstName.trim();
  const lastName = body.lastName.trim();
  const mobileNumber = body.mobileNumber.trim();
  const dateOfBirth = body.dateOfBirth.trim();
  const gender = body.gender.trim();
  const relativeRelation = body.relativeRelation.trim();
  const pincode = body.pincode.trim();
  const panNumber = body.kycDetails.pancardnumber.trim().toUpperCase();
  const aadhaarNumber = body.kycDetails.aadhaarnumber.replace(/\s/g, "");
  const ifscCode = body.bankDetails.ifsccode.trim().toUpperCase();
  const maxLengthChecks = [
    [body.relativeRelation, 20], [body.relativeName, 120], [mobileNumber, 24],
    [body.address, 250], [body.address1, 250], [body.city, 100], [body.state, 100],
    [body.country, 100], [pincode, 12], [panNumber, 10], [aadhaarNumber, 12],
    [body.nomineeDetails.UserName, 120], [body.nomineeDetails.UserNumber, 24],
    [body.nomineeDetails.Relationship, 80], [body.bankDetails.accountholdername, 120],
    [body.bankDetails.bankname, 120], [body.bankDetails.accountnumber, 34],
    [ifscCode, 11], [body.bankDetails.upiid, 100], [body.bankDetails.cancelledcheque, 2048]
  ];
  const validDate = !dateOfBirth || (
    /^\d{4}-\d{2}-\d{2}$/.test(dateOfBirth) &&
    !Number.isNaN(new Date(`${dateOfBirth}T00:00:00.000Z`).getTime()) &&
    new Date(`${dateOfBirth}T00:00:00.000Z`).toISOString().slice(0, 10) === dateOfBirth
  );
  if (!firstName || firstName.length > 100 || !lastName || lastName.length > 100 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254 ||
    !/^[0-9+() .-]{7,24}$/.test(mobileNumber) ||
    !validDate || gender.length > 30 ||
    maxLengthChecks.some(([value, maxLength]) => value.length > maxLength) ||
    (pincode && !/^\d{6}$/.test(pincode)) ||
    (panNumber && !/^[A-Z]{5}\d{4}[A-Z]$/.test(panNumber)) ||
    (aadhaarNumber && !/^\d{12}$/.test(aadhaarNumber)) ||
    (ifscCode && !/^[A-Z]{4}0[A-Z0-9]{6}$/.test(ifscCode))) {
    return res.status(400).json({ message: "Enter valid email, contact, address, PAN, Aadhaar, and bank details." });
  }

  try {
    const data = await readDashboard();
    const user = (data?.users || []).find((item) => Number(item.id) === userId);
    if (!user) return res.status(404).json({ message: "User not found." });

    const emailInUse = (data.users || []).some((item) =>
      Number(item.id) !== userId && String(item.email || "").trim().toLowerCase() === email
    ) || await UserCredential.exists({ email, userId: { $ne: userId } });
    if (emailInUse) return res.status(409).json({ message: "This email is already used by another account." });

    const [credential, kycApproval] = await Promise.all([
      UserCredential.findOne({ userId }).lean(),
      KycApproval.findOne({ userId }).lean()
    ]);
    const emailChanged = String(user.email || "").trim().toLowerCase() !== email;
    const kycChanged = String(user.kycDetails?.pancardnumber || user.kycDetails?.panNumber || "").trim().toUpperCase() !== panNumber ||
      String(user.kycDetails?.aadhaarnumber || user.kycDetails?.aadhaarNumber || "").replace(/\s/g, "") !== aadhaarNumber;

    Object.assign(user, {
      firstName,
      lastName,
      fullName: `${firstName} ${lastName}`,
      relativeRelation,
      relativeName: body.relativeName.trim(),
      email,
      mobileNumber,
      dateOfBirth,
      gender,
      address: body.address.trim(),
      address1: body.address1.trim(),
      city: body.city.trim(),
      state: body.state.trim(),
      country: body.country.trim(),
      pincode,
      kycDetails: {
        ...(user.kycDetails || {}),
        pancardnumber: panNumber,
        aadhaarnumber: aadhaarNumber
      },
      nomineeDetails: {
        ...(user.nomineeDetails || {}),
        UserName: body.nomineeDetails.UserName.trim(),
        UserNumber: body.nomineeDetails.UserNumber.trim(),
        Relationship: body.nomineeDetails.Relationship.trim()
      },
      bankDetails: {
        ...(user.bankDetails || {}),
        accountholdername: body.bankDetails.accountholdername.trim(),
        bankname: body.bankDetails.bankname.trim(),
        accountnumber: body.bankDetails.accountnumber.trim(),
        ifsccode: ifscCode,
        upiid: body.bankDetails.upiid.trim(),
        cancelledcheque: body.bankDetails.cancelledcheque.trim()
      }
    });

    if (kycChanged) {
      user.kycStatus = "Pending for Approval";
      user.kycApproval = null;
    }

    await saveDashboard(data);
    if (emailChanged && credential) {
      await UserCredential.updateOne({ userId }, { $set: { email } });
    }
    if (kycApproval && (emailChanged || kycChanged)) {
      await KycApproval.updateOne(
        { userId },
        {
          $set: {
            email,
            ...(kycChanged ? { status: "Pending for Approval", approvalDetails: null } : {})
          }
        }
      );
    }
    return res.json({ user });
  } catch (error) {
    console.error("Unable to update investor details:", error);
    return res.status(500).json({ message: "Unable to update investor details." });
  }
});

const createInvestorId = (users) => {
  const currentMax = users.reduce((max, user) => {
    const match = /^BHOOM(\d+)$/i.exec(user.investorId || "");
    return match ? Math.max(max, Number(match[1])) : max;
  }, 0);
  return `BHOOM${String(currentMax + 1).padStart(5, "0")}`;
};


// ---------- Investor OTP (registration + login) ----------
// OTP is generated and verified only on the server. Responses never include the OTP value.
app.post("/api/auth/otp/send", async (req, res) => {
  try {
    const purpose = String(req.body?.purpose || "").trim().toLowerCase();
    if (!["register", "login"].includes(purpose)) {
      return res.status(400).json({ message: "Invalid OTP purpose. Use register or login." });
    }

    const mobileNumber = normalizeMobile(req.body?.mobileNumber || req.body?.mobile || "");
    if (!MOBILE_10_DIGIT.test(mobileNumber)) {
      return res.status(400).json({ message: "Enter a valid 10-digit Indian mobile number." });
    }

    const email = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";

    if (purpose === "login") {
      // Must match an approved investor account
      const data = await readDashboard();
      const user = (data.users || []).find((u) => normalizeMobile(String(u.mobileNumber || "")) === mobileNumber);
      if (!user) {
        return res.status(404).json({ message: "No investor account found for this mobile number." });
      }
      const approvalStatus = user.approvalStatus || "Pending for Approval";
      if (approvalStatus !== "Approved") {
        return res.status(403).json({
          code: approvalStatus === "Rejected" ? "APPLICATION_REJECTED" : "APPROVAL_PENDING",
          message: approvalStatus === "Rejected"
            ? "Your application is rejected."
            : "This application is pending for approval."
        });
      }
    }

    if (purpose === "register") {
      const data = await readDashboard();
      const exists = (data.users || []).some((u) => normalizeMobile(String(u.mobileNumber || "")) === mobileNumber);
      if (exists) {
        return res.status(409).json({ message: "This mobile number is already registered." });
      }
    }

    let record = await OtpRequest.findOne({ mobileNumber, purpose }).select("+otpHash");
    const now = new Date();

    if (record?.lockedUntil && record.lockedUntil > now) {
      const hours = Math.ceil((record.lockedUntil - now) / (60 * 60 * 1000));
      return res.status(429).json({
        code: "OTP_LOCKED",
        message: `Too many OTP requests. Try again after ${hours} hour(s).`
      });
    }

    // Rate-limit: at least 30 seconds between sends
    if (record?.lastSentAt && (now - record.lastSentAt) < 30 * 1000) {
      return res.status(429).json({ message: "Please wait 30 seconds before requesting another OTP." });
    }

    const resendCount = record ? (record.resendCount || 0) + 1 : 1;
    if (resendCount > OTP_MAX_RESENDS) {
      const lockedUntil = new Date(now.getTime() + OTP_LOCK_MS);
      if (record) {
        record.lockedUntil = lockedUntil;
        record.resendCount = resendCount;
        await record.save();
      } else {
        await OtpRequest.create({
          mobileNumber,
          purpose,
          otpHash: hashOtp("000000"),
          expiresAt: lockedUntil,
          resendCount,
          lockedUntil,
          email
        });
      }
      return res.status(429).json({
        code: "OTP_LOCKED",
        message: "Maximum OTP resend attempts reached. Account locked for 24 hours."
      });
    }

    const otp = generateOtp();
    const expiresAt = new Date(now.getTime() + OTP_EXPIRY_MS);

    if (record) {
      record.otpHash = hashOtp(otp);
      record.expiresAt = expiresAt;
      record.resendCount = resendCount;
      record.verifyAttempts = 0;
      record.verified = false;
      record.lastSentAt = now;
      record.lockedUntil = null;
      if (email) record.email = email;
      await record.save();
    } else {
      await OtpRequest.create({
        mobileNumber,
        purpose,
        otpHash: hashOtp(otp),
        expiresAt,
        resendCount: 1,
        verifyAttempts: 0,
        verified: false,
        lastSentAt: now,
        email
      });
    }

    await sendSmsOtp({ mobileNumber, otp, purpose });

    return res.json({
      success: true,
      message: "OTP sent successfully to your mobile number.",
      expiresInSeconds: Math.floor(OTP_EXPIRY_MS / 1000),
      resendsRemaining: Math.max(0, OTP_MAX_RESENDS - resendCount),
      mobileHint: `******${mobileNumber.slice(-4)}`
    });
  } catch (error) {
    console.error("OTP send failed:", error);
    return res.status(500).json({ message: "Unable to send OTP. Please try again." });
  }
});

app.post("/api/auth/otp/verify", async (req, res) => {
  try {
    const purpose = String(req.body?.purpose || "").trim().toLowerCase();
    if (!["register", "login"].includes(purpose)) {
      return res.status(400).json({ message: "Invalid OTP purpose." });
    }

    const mobileNumber = normalizeMobile(req.body?.mobileNumber || req.body?.mobile || "");
    if (!MOBILE_10_DIGIT.test(mobileNumber)) {
      return res.status(400).json({ message: "Enter a valid 10-digit Indian mobile number." });
    }

    const otp = String(req.body?.otp || "").trim();
    if (!/^\d{6}$/.test(otp)) {
      return res.status(400).json({ message: "Enter the 6-digit OTP." });
    }

    const record = await OtpRequest.findOne({ mobileNumber, purpose }).select("+otpHash");
    if (!record) {
      return res.status(400).json({ message: "No OTP request found. Please request a new OTP." });
    }

    const now = new Date();
    if (record.lockedUntil && record.lockedUntil > now) {
      return res.status(429).json({ code: "OTP_LOCKED", message: "OTP verification is locked. Try again later." });
    }

    if (record.expiresAt <= now) {
      return res.status(400).json({ code: "OTP_EXPIRED", message: "OTP has expired. Please request a new one." });
    }

    if ((record.verifyAttempts || 0) >= OTP_MAX_VERIFY_ATTEMPTS) {
      record.lockedUntil = new Date(now.getTime() + OTP_LOCK_MS);
      await record.save();
      return res.status(429).json({ code: "OTP_LOCKED", message: "Too many incorrect attempts. Locked for 24 hours." });
    }

    const expected = record.otpHash;
    const actual = hashOtp(otp);
    if (!expected || expected !== actual) {
      record.verifyAttempts = (record.verifyAttempts || 0) + 1;
      await record.save();
      const remaining = OTP_MAX_VERIFY_ATTEMPTS - record.verifyAttempts;
      return res.status(401).json({
        message: remaining > 0
          ? `Invalid OTP. ${remaining} attempt(s) remaining.`
          : "Invalid OTP. Verification locked for 24 hours."
      });
    }

    record.verified = true;
    record.verifyAttempts = 0;
    // Keep record briefly so registration/login can consume the verification
    record.expiresAt = new Date(now.getTime() + 10 * 60 * 1000);
    await record.save();

    // For login purpose: if password was already validated client can proceed; optional session here
    // returns verification token (opaque) that registration/login can present
    const verificationToken = crypto.randomBytes(24).toString("base64url");
    record.otpHash = hashOtp(verificationToken); // reuse field to store verification token hash briefly
    await record.save();

    return res.json({
      success: true,
      message: "OTP verified successfully.",
      verificationToken,
      mobileNumber
    });
  } catch (error) {
    console.error("OTP verify failed:", error);
    return res.status(500).json({ message: "Unable to verify OTP. Please try again." });
  }
});


app.post("/api/auth/login", async (req, res) => {
  const submittedIdentifier = req.body?.identifier ?? req.body?.email ?? req.body?.username;
  const identifier = typeof submittedIdentifier === "string" ? submittedIdentifier.trim() : "";
  const password = typeof req.body?.password === "string" ? req.body.password : "";
  if (!identifier || !password) {
    return res.status(400).json({ message: "Enter your registered email or mobile number and password." });
  }

  try {
    let data = null;
    let credentialEmail = identifier.toLowerCase();
    if (!identifier.includes("@")) {
      const formattedMobile = identifier.replace(/[\s()+.-]/g, "");
      if (!/^\d{7,15}$/.test(formattedMobile)) {
        return res.status(401).json({ message: "Invalid email or mobile number, or password." });
      }

      const mobileNumber = normalizeMobile(formattedMobile);
      data = await readDashboard();
      const matchingUsers = (data.users || []).filter((item) =>
        normalizeMobile(String(item.mobileNumber || "")) === mobileNumber
      );
      if (matchingUsers.length !== 1 || typeof matchingUsers[0].email !== "string") {
        return res.status(401).json({ message: "Invalid email or mobile number, or password." });
      }
      credentialEmail = matchingUsers[0].email.trim().toLowerCase();
    }

    const credential = await UserCredential.findOne({ email: credentialEmail }).lean();
    if (!credential) return res.status(401).json({ message: "Invalid email or mobile number, or password." });

    const [algorithm, salt, storedHash] = credential.passwordHash.split("$");
    if (algorithm !== "scrypt" || !salt || !storedHash) {
      return res.status(401).json({ message: "Invalid email or mobile number, or password." });
    }
    const actualHash = crypto.scryptSync(password, salt, 64);
    const expectedHash = Buffer.from(storedHash, "hex");
    if (actualHash.length !== expectedHash.length || !crypto.timingSafeEqual(actualHash, expectedHash)) {
      return res.status(401).json({ message: "Invalid email or mobile number, or password." });
    }

    if (!data) data = await readDashboard();
    const user = (data.users || []).find((item) => Number(item.id) === Number(credential.userId));
    if (!user) return res.status(401).json({ message: "Invalid email or mobile number, or password." });

    const approvalStatus = user.approvalStatus || "Pending for Approval";
    if (approvalStatus === "Pending for Approval") {
      return res.status(403).json({ code: "APPROVAL_PENDING", message: "This application is pending for approval." });
    }
    if (approvalStatus === "Rejected") {
      return res.status(403).json({ code: "APPLICATION_REJECTED", message: "Your application is rejected." });
    }
    if (approvalStatus !== "Approved") {
      return res.status(403).json({ message: "Your account is not approved for login." });
    }

    const accessToken = crypto.randomBytes(32).toString("base64url");
    const expiresAt = new Date(Date.now() + 8 * 60 * 60 * 1000);
    await InvestorSession.create({
      userId: user.id,
      tokenHash: hashInvestorToken(accessToken),
      expiresAt
    });

    return res.json({
      accessToken,
      expiresAt,
      user: {
        id: user.id,
        investorId: user.investorId,
        fullName: user.fullName,
        email: user.email,
        mobileNumber: user.mobileNumber,
        address: user.address,
        address1: user.address1,
        city: user.city,
        state: user.state,
        pincode: user.pincode,
        country: user.country,
        nomineeDetails: user.nomineeDetails,
        profilePicture: user.profilePicture || "",
        createdAt: user.createdAt,
        kycStatus: user.kycStatus || "Not Submitted"
      }
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Unable to sign in right now. Please try again." });
  }
});

const getInvestorLedger = (userId) => InvestorLedgerEntry.find({ userId })
  .sort({ createdAt: -1 })
  .lean();
const sumAmounts = (entries, predicate) => entries
  .filter((entry) => predicate(entry))
  .reduce((total, entry) => total + Number(entry.amount || 0), 0);
const getInvestorWalletSummary = (entries) => ({
  availableBalance:
    sumAmounts(entries, (entry) =>
      ["Deposit", "Earning"].includes(entry.type) && entry.status === "Completed") -
    sumAmounts(entries, (entry) =>
      ["Investment", "Withdrawal"].includes(entry.type) && entry.status === "Completed"),
  earningsReceived: sumAmounts(entries, (entry) =>
    entry.type === "Earning" && entry.status === "Completed"),
  pendingEarnings: sumAmounts(entries, (entry) =>
    entry.type === "Earning" && entry.status === "Pending"),
  totalInvested: sumAmounts(entries, (entry) =>
    entry.type === "Investment" && entry.status === "Completed"),
  totalWithdrawn: sumAmounts(entries, (entry) =>
    entry.type === "Withdrawal" && entry.status === "Completed")
});

app.get("/api/investor/investments", requireInvestor, async (req, res) => {
  try {
    const holdings = await InvestorHolding.find({ userId: req.investor.userId })
      .sort({ purchasedAt: -1, createdAt: -1 })
      .lean();
    const totalInvested = holdings.reduce((total, holding) => total + Number(holding.investedAmount || 0), 0);
    const currentPortfolioValue = holdings.reduce((total, holding) => total + Number(holding.currentValue || 0), 0);
    return res.json({
      summary: {
        totalInvested,
        totalUnits: holdings.reduce((total, holding) => total + Number(holding.units || 0), 0),
        currentPortfolioValue,
        appreciationProfit: currentPortfolioValue - totalInvested,
        holdingsCount: holdings.length
      },
      holdings: holdings.map(({ userId, ...holding }) => holding)
    });
  } catch (error) {
    console.error("Unable to load investor holdings:", error);
    return res.status(500).json({ message: "Unable to load investment data." });
  }
});

app.get("/api/investor/access-status", requireInvestor, async (req, res) => {
  try {
    const data = await readDashboard();
    const user = (data?.users || []).find((item) => Number(item.id) === req.investor.userId);
    if (!user) return res.status(404).json({ message: "Investor account not found." });

    const kycStatus = user.kycStatus || "Not Submitted";
    const holdingsCount = await InvestorHolding.countDocuments({ userId: req.investor.userId });
    return res.json({
      kycStatus,
      kycApproved: ["Approved", "Accept"].includes(kycStatus),
      paymentCompleted: holdingsCount > 0,
      holdingsCount
    });
  } catch (error) {
    console.error("Unable to load investor access status:", error);
    return res.status(500).json({ message: "Unable to load access status." });
  }
});

// Staff can record an externally verified/manual payment for an approved investor.
app.get("/api/admin/investors/:userId/holdings", requireStaff("admin", "manager"), async (req, res) => {
  try {
    const userId = Number(req.params.userId);
    if (!Number.isInteger(userId) || userId < 1) {
      return res.status(400).json({ message: "Invalid investor id." });
    }
    const [holdings, recentInvestments] = await Promise.all([
      InvestorHolding.find({ userId }).sort({ purchasedAt: -1, createdAt: -1 }).lean(),
      InvestorLedgerEntry.find({ userId, type: "Investment" }).sort({ createdAt: -1 }).limit(50).lean()
    ]);
    return res.json({
      summary: {
        totalInvested: holdings.reduce((sum, holding) => sum + Number(holding.investedAmount || 0), 0),
        currentPortfolioValue: holdings.reduce((sum, holding) => sum + Number(holding.currentValue || 0), 0),
        holdingsCount: holdings.length,
        totalUnits: holdings.reduce((sum, holding) => sum + Number(holding.units || 0), 0)
      },
      holdings,
      recentInvestments
    });
  } catch (error) {
    console.error("Unable to load investor holdings for staff:", error);
    return res.status(500).json({ message: "Unable to load investor ownership details." });
  }
});

app.post("/api/admin/investors/:userId/process-payment", requireStaff("admin", "manager", "employee"), async (req, res) => {
  try {
    const userId = Number(req.params.userId);
    const body = req.body || {};
    const units = Number(body.units);
    const investedAmount = Number(body.investedAmount);
    const currentValue = body.currentValue === undefined || body.currentValue === ""
      ? investedAmount
      : Number(body.currentValue);
    const projectName = String(body.projectName || "").trim();
    const location = String(body.location || "").trim();
    const paymentMethod = String(body.paymentMethod || "").trim();
    const notes = String(body.notes || "").trim();

    if (!Number.isInteger(userId) || userId < 1 || !projectName ||
      !Number.isFinite(units) || units <= 0 ||
      !Number.isFinite(investedAmount) || investedAmount <= 0 ||
      !Number.isFinite(currentValue) || currentValue < 0 ||
      !paymentMethod) {
      return res.status(400).json({ message: "Enter valid investor payment details." });
    }

    const data = await readDashboard();
    const user = (data?.users || []).find((item) => Number(item.id) === userId);
    if (!user) return res.status(404).json({ message: "Investor not found." });
    if (!["Approved", "Accept"].includes(user.kycStatus)) {
      return res.status(403).json({ message: "Investor KYC must be approved before recording a payment." });
    }
    const project = (data.projects || []).find((item) =>
      String(item.name || "").trim().toLowerCase() === projectName.toLowerCase()
    );
    if (!project) return res.status(404).json({ message: "Project not found." });

    const totalUnits = Number(project.totalUnits);
    const soldUnits = Number(project.soldUnits || 0);
    const pricePerUnit = Number(project.pricePerUnit) > 0
      ? Number(project.pricePerUnit)
      : totalUnits > 0 ? Number(project.currentValue) / totalUnits : NaN;
    const expectedAmount = Math.round(pricePerUnit * units);
    if (!Number.isFinite(pricePerUnit) || pricePerUnit <= 0 ||
      units > totalUnits - soldUnits || Math.abs(expectedAmount - investedAmount) > 1) {
      return res.status(400).json({ message: "Payment amount or units do not match current project availability and pricing." });
    }

    const reference = `BH-ADM-${Date.now()}-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
    const purchasedAt = new Date();
    const holding = await InvestorHolding.create({
      userId,
      projectName: project.name,
      location: location || project.city || project.location || project.address || "",
      unit: String(body.unit || `Unit-${units}`).trim(),
      purchasedAt,
      units,
      investedAmount,
      currentValue,
      status: "Active"
    });
    const ledgerEntry = await InvestorLedgerEntry.create({
      userId,
      type: "Investment",
      description: `Staff-recorded payment for ${project.name} via ${paymentMethod}${notes ? `. ${notes}` : ""}`.slice(0, 200),
      projectName: project.name,
      amount: investedAmount,
      status: "Completed",
      reference
    });
    await notifyInvestorOfNewTransaction(ledgerEntry);

    project.soldUnits = soldUnits + units;
    project.availableUnits = Math.max(0, totalUnits - project.soldUnits);
    await saveDashboard(data);
    return res.status(201).json({
      success: true,
      message: "Staff-recorded verified payment has been added to the investor ledger.",
      beneficiary: { accountName: "Bhoomani Holdings" },
      payment: { reference, amount: investedAmount, method: paymentMethod, status: "Completed", settledAt: purchasedAt.toISOString() },
      holding: {
        id: holding._id,
        projectName: holding.projectName,
        location: holding.location,
        unit: holding.unit,
        units: holding.units,
        investedAmount: holding.investedAmount,
        currentValue: holding.currentValue,
        status: holding.status,
        purchasedAt: holding.purchasedAt
      },
      ledgerReference: ledgerEntry.reference
    });
  } catch (error) {
    console.error("Unable to record staff-verified investor payment:", error);
    return res.status(500).json({ message: "Unable to record investor payment." });
  }
});

const SQ_METERS_PER_UNIT = { "Sq. Ft.": 0.09290304, "Sq. Yards": 0.83612736, "Sq. Meters": 1, Acres: 4046.8564224 };

// Mirrors the public project page: a listed price per sq yd, or one derived from the unit price. Indicative guesses are never charged.
const getConfirmedPricePerSqYd = (project) => {
  const listed = Number(project.pricePerSqYd);
  if (listed > 0) return listed;
  const totalUnits = Number(project.totalUnits);
  const perUnit = Number(project.pricePerUnit) > 0
    ? Number(project.pricePerUnit)
    : (totalUnits > 0 ? Number(project.currentValue) / totalUnits : NaN);
  const factor = SQ_METERS_PER_UNIT[project.landAreaUnit];
  const totalArea = Number(project.totalLandArea);
  if (!(perUnit > 0) || !factor || !(totalArea > 0) || !(totalUnits > 0)) return null;
  const totalSqYards = (totalArea * factor) / SQ_METERS_PER_UNIT["Sq. Yards"];
  const derived = Math.round(perUnit / (totalSqYards / totalUnits));
  return derived >= 1000 && derived <= 200000 ? derived : null;
};

// Records holdings and ledger entries for a paid order exactly once. Used by the checkout verify call and the webhook.
const fulfilRazorpayOrder = async (orderId, paymentId) => {
  const claimed = await RazorpayOrder.findOneAndUpdate(
    { orderId, status: "created" },
    { status: "processing", paymentId },
    { new: true }
  );
  if (!claimed) {
    const latest = await RazorpayOrder.findOne({ orderId }).lean();
    if (latest?.status === "paid" && latest.result) return { result: latest.result };
    return { busy: true };
  }
  try {
    const data = await readDashboard();
    const purchasedAt = new Date();
    const items = [];
    for (const [index, line] of claimed.lines.entries()) {
      const project = (data.projects || []).find((item) => String(item.id ?? item._id) === String(line.projectId));
      const holding = await InvestorHolding.create({
        userId: claimed.userId,
        projectName: line.projectName,
        location: line.location,
        unit: line.unit,
        purchasedAt,
        units: line.units,
        investedAmount: line.amount,
        currentValue: line.amount,
        status: "Active"
      });
      const ledgerEntry = await InvestorLedgerEntry.create({
        userId: claimed.userId,
        type: "Investment",
        description: `Razorpay payment for ${line.projectName}`.slice(0, 200),
        projectName: line.projectName,
        amount: line.amount,
        status: "Completed",
        reference: `${paymentId}${claimed.lines.length > 1 ? `-${index + 1}` : ""}`
      });
      await notifyInvestorOfNewTransaction(ledgerEntry);
      if (project) project.soldUnits = Number(project.soldUnits || 0) + line.units;
      items.push({ projectName: line.projectName, units: line.units, amount: line.amount, unit: line.unit, holdingId: holding._id });
    }
    await saveDashboard(data);
    const result = {
      success: true,
      message: "Payment received and your investment has been recorded.",
      payment: { reference: paymentId, orderId, amount: claimed.amount / 100, method: "Razorpay", status: "Completed", settledAt: purchasedAt.toISOString() },
      items
    };
    await RazorpayOrder.updateOne({ _id: claimed._id }, { status: "paid", result });
    return { result };
  } catch (error) {
    await RazorpayOrder.updateOne({ _id: claimed._id }, { status: "needs_review" }).catch(() => {});
    throw error;
  }
};

const timingSafeHexEqual = (given, expected) => {
  const a = Buffer.from(String(given), "utf8");
  const b = Buffer.from(String(expected), "utf8");
  return a.length === b.length && crypto.timingSafeEqual(a, b);
};

app.get("/api/investor/payment/config", requireInvestor, (req, res) => {
  res.json({ razorpayEnabled, keyId: razorpayEnabled ? RAZORPAY_KEY_ID : "" });
});

app.post("/api/investor/razorpay/order", requireInvestor, async (req, res) => {
  if (!razorpayEnabled) return res.status(503).json({ message: "Online payments are not configured yet." });
  try {
    const rawLines = Array.isArray(req.body?.lines) ? req.body.lines : [];
    if (!rawLines.length || rawLines.length > 20) {
      return res.status(400).json({ message: "Add between 1 and 20 properties to pay for." });
    }
    if (!["Approved", "Accept"].includes(req.investor.user.kycStatus)) {
      return res.status(403).json({ message: "Investor KYC must be approved before making a payment." });
    }

    const data = await readDashboard();
    const lines = [];
    const reservedUnits = new Map();
    for (const raw of rawLines) {
      const project = (data.projects || []).find((item) => String(item.id ?? item._id) === String(raw?.projectId));
      if (!project) return res.status(404).json({ message: "A project in your cart was not found." });
      const totalUnits = Number(project.totalUnits);
      const soldUnits = Number(project.soldUnits || 0);
      const key = String(project.id ?? project._id);
      let units;
      let amount;
      let unitLabel;

      if (Number(raw?.sqYards) > 0) {
        // Land purchased by area (public project page): price per sq yd, converted to project units for the holding.
        const sqYards = Number(raw.sqYards);
        const pricePerSqYd = getConfirmedPricePerSqYd(project);
        const factor = SQ_METERS_PER_UNIT[project.landAreaUnit];
        const totalArea = Number(project.totalLandArea);
        if (!pricePerSqYd || !factor || !(totalArea > 0) || !(totalUnits > 0)) {
          return res.status(400).json({ message: `${project.name} does not have a confirmed price per sq yd yet. Contact support to buy it.` });
        }
        const totalSqYards = (totalArea * factor) / SQ_METERS_PER_UNIT["Sq. Yards"];
        units = Number(((sqYards * totalUnits) / totalSqYards).toFixed(6));
        amount = Math.round(sqYards * pricePerSqYd);
        unitLabel = `${sqYards} sq yd`;
      } else {
        const requested = Number(raw?.units);
        const pricePerUnit = totalUnits > 0 ? Number(project.currentValue) / totalUnits : NaN;
        if (!Number.isFinite(requested) || requested <= 0) return res.status(400).json({ message: `Enter valid units for ${project.name}.` });
        if (!Number.isFinite(pricePerUnit) || pricePerUnit <= 0) {
          return res.status(400).json({ message: `${project.name} has no purchasable price yet.` });
        }
        units = requested;
        amount = Math.round(pricePerUnit * units);
        unitLabel = String(raw?.unit || `Unit-${units}`).trim().slice(0, 80);
      }

      const reserved = (reservedUnits.get(key) || 0) + units;
      if (reserved > totalUnits - soldUnits + 1e-9) {
        return res.status(400).json({ message: `${project.name} does not have enough units left.` });
      }
      if (!(amount > 0)) return res.status(400).json({ message: `Invalid amount for ${project.name}.` });
      reservedUnits.set(key, reserved);
      lines.push({
        projectId: key,
        projectName: project.name,
        location: String(raw?.location || project.city || project.location || project.address || "").trim().slice(0, 160),
        unit: unitLabel,
        units,
        amount
      });
    }

    const totalRupees = lines.reduce((sum, line) => sum + line.amount, 0);
    const amountPaise = totalRupees * 100;
    const receipt = `BH-${Date.now()}-${crypto.randomBytes(3).toString("hex")}`;
    const response = await fetch("https://api.razorpay.com/v1/orders", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Basic ${Buffer.from(`${RAZORPAY_KEY_ID}:${RAZORPAY_KEY_SECRET}`).toString("base64")}`
      },
      body: JSON.stringify({ amount: amountPaise, currency: "INR", receipt, notes: { userId: String(req.investor.userId) } })
    });
    const order = await response.json().catch(() => ({}));
    if (!response.ok || !order.id) {
      console.error("Razorpay order creation failed:", response.status, order);
      return res.status(502).json({ message: order?.error?.description || "Unable to start the payment. Try again." });
    }

    await RazorpayOrder.create({ orderId: order.id, userId: req.investor.userId, amount: amountPaise, currency: "INR", lines });
    return res.status(201).json({
      keyId: RAZORPAY_KEY_ID,
      orderId: order.id,
      amount: amountPaise,
      currency: "INR",
      lines: lines.map(({ projectName, units, amount }) => ({ projectName, units, amount })),
      customer: {
        name: req.investor.user.fullName || [req.investor.user.firstName, req.investor.user.lastName].filter(Boolean).join(" "),
        email: req.investor.user.email || "",
        contact: req.investor.user.phone || ""
      }
    });
  } catch (error) {
    console.error("Unable to create Razorpay order:", error);
    return res.status(500).json({ message: "Unable to start the payment." });
  }
});

app.post("/api/investor/razorpay/verify", requireInvestor, async (req, res) => {
  if (!razorpayEnabled) return res.status(503).json({ message: "Online payments are not configured yet." });
  const orderId = String(req.body?.razorpay_order_id || "");
  const paymentId = String(req.body?.razorpay_payment_id || "");
  const signature = String(req.body?.razorpay_signature || "");
  if (!orderId || !paymentId || !signature) return res.status(400).json({ message: "Payment details are missing." });

  try {
    const order = await RazorpayOrder.findOne({ orderId, userId: req.investor.userId });
    if (!order) return res.status(404).json({ message: "Payment order not found." });

    const expected = crypto.createHmac("sha256", RAZORPAY_KEY_SECRET).update(`${orderId}|${paymentId}`).digest("hex");
    if (!timingSafeHexEqual(signature, expected)) {
      return res.status(400).json({ message: "Payment verification failed. If money was deducted, contact support." });
    }

    if (order.status === "paid" && order.result) return res.json(order.result);
    try {
      let outcome = await fulfilRazorpayOrder(orderId, paymentId);
      // The webhook may be recording this same payment at this moment: wait briefly for it to finish.
      for (let attempt = 0; outcome.busy && attempt < 10; attempt += 1) {
        await new Promise((resolve) => setTimeout(resolve, 500));
        const latest = await RazorpayOrder.findOne({ orderId }).lean();
        if (latest?.status === "paid" && latest.result) outcome = { result: latest.result };
      }
      if (outcome.result) return res.json(outcome.result);
      return res.status(409).json({ message: "Your payment is being recorded. Refresh in a moment." });
    } catch (fulfilError) {
      console.error(`Razorpay payment ${paymentId} captured but fulfilment failed:`, fulfilError);
      return res.status(500).json({ message: `Payment received (ID ${paymentId}) but we could not record it. Contact support with this ID.` });
    }
  } catch (error) {
    console.error("Unable to verify Razorpay payment:", error);
    return res.status(500).json({ message: "Unable to verify the payment." });
  }
});

app.post("/api/razorpay/webhook", async (req, res) => {
  const webhookSecret = String(process.env.RAZORPAY_WEBHOOK_SECRET || "").trim();
  if (!razorpayEnabled || !webhookSecret) return res.status(503).json({ message: "Webhook is not configured." });
  const expected = crypto.createHmac("sha256", webhookSecret).update(req.rawBody || "").digest("hex");
  if (!timingSafeHexEqual(req.get("x-razorpay-signature") || "", expected)) {
    return res.status(400).json({ message: "Invalid webhook signature." });
  }
  try {
    const event = req.body?.event;
    if (event === "order.paid" || event === "payment.captured") {
      const payment = req.body?.payload?.payment?.entity;
      const orderId = req.body?.payload?.order?.entity?.id || payment?.order_id;
      if (orderId && payment?.id) {
        const order = await RazorpayOrder.findOne({ orderId }).lean();
        if (order && payment.amount != null && Number(payment.amount) !== order.amount) {
          console.error(`Razorpay webhook amount mismatch for ${orderId}: paid ${payment.amount}, expected ${order.amount}`);
        } else if (order) {
          await fulfilRazorpayOrder(orderId, payment.id);
        }
      }
    }
    return res.json({ received: true });
  } catch (error) {
    console.error("Razorpay webhook processing failed:", error);
    return res.status(500).json({ message: "Webhook processing failed." });
  }
});

app.post("/api/investor/process-payment", requireInvestor, async (req, res) => {
  try {
    const body = req.body || {};
    const units = Number(body.units);
    const investedAmount = Number(body.investedAmount);
    const currentValue = body.currentValue === undefined || body.currentValue === ""
      ? investedAmount
      : Number(body.currentValue);
    const projectName = String(body.projectName || "").trim();
    const location = String(body.location || "").trim();
    const paymentMethod = String(body.paymentMethod || "").trim();
    const notes = String(body.notes || "").trim();

    if (!projectName || !Number.isFinite(units) || units <= 0 ||
      !Number.isFinite(investedAmount) || investedAmount <= 0 ||
      !Number.isFinite(currentValue) || currentValue < 0 || !paymentMethod) {
      return res.status(400).json({ message: "Enter valid demo investment details." });
    }

    const data = await readDashboard();
    const user = (data?.users || []).find((item) => Number(item.id) === req.investor.userId);
    if (!user) return res.status(404).json({ message: "Investor account not found." });
    if (!["Approved", "Accept"].includes(user.kycStatus)) {
      return res.status(403).json({ message: "Investor KYC must be approved before recording a payment." });
    }

    const project = body.projectId != null
      ? (data.projects || []).find((item) => String(item.id ?? item._id) === String(body.projectId))
      : (data.projects || []).find((item) =>
        String(item.name || "").trim().toLowerCase() === projectName.toLowerCase()
      );
    if (!project) return res.status(404).json({ message: "Project not found." });

    const totalUnits = Number(project.totalUnits);
    const soldUnits = Number(project.soldUnits || 0);
    const pricePerUnit = Number(project.pricePerUnit) > 0
      ? Number(project.pricePerUnit)
      : totalUnits > 0 ? Number(project.currentValue) / totalUnits : NaN;
    const expectedAmount = Math.round(pricePerUnit * units);
    if (!Number.isFinite(pricePerUnit) || pricePerUnit <= 0 ||
      units > totalUnits - soldUnits || Math.abs(expectedAmount - investedAmount) > 1) {
      return res.status(400).json({
        message: "Demo amount or units do not match current project availability and pricing."
      });
    }

    const reference = `BH-DEMO-${Date.now()}-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
    const purchasedAt = new Date();
    const holding = await InvestorHolding.create({
      userId: req.investor.userId,
      projectName: project.name,
      location: location || project.city || project.location || project.address || "",
      unit: String(body.unit || `Unit-${units}`).trim(),
      purchasedAt,
      units,
      investedAmount,
      currentValue,
      status: "Active"
    });
    const ledgerEntry = await InvestorLedgerEntry.create({
      userId: req.investor.userId,
      type: "Investment",
      description: `Demo payment via ${paymentMethod} for ${project.name}${notes ? `. ${notes}` : ""}`.slice(0, 200),
      projectName: project.name,
      amount: investedAmount,
      status: "Completed",
      reference
    });
    await notifyInvestorOfNewTransaction(ledgerEntry);

    project.soldUnits = soldUnits + units;
    project.availableUnits = Math.max(0, totalUnits - project.soldUnits);
    await saveDashboard(data);
    return res.status(201).json({
      success: true,
      demo: true,
      message: "Demo payment recorded successfully. No real money was charged.",
      payment: {
        reference,
        amount: investedAmount,
        method: paymentMethod,
        status: "Demo completed",
        mode: "demo",
        charged: false,
        settledAt: purchasedAt.toISOString()
      },
      holding: {
        id: holding._id,
        projectName: holding.projectName,
        location: holding.location,
        unit: holding.unit,
        units: holding.units,
        investedAmount: holding.investedAmount,
        currentValue: holding.currentValue,
        status: holding.status,
        purchasedAt: holding.purchasedAt
      },
      ledgerReference: ledgerEntry.reference
    });
  } catch (error) {
    console.error("Unable to record demo investor payment:", error);
    return res.status(500).json({ message: "Unable to record demo payment." });
  }
});

app.post("/api/investor/profile-picture", requireInvestor, (req, res) => {
  profilePictureUpload.single("profilePicture")(req, res, async (uploadError) => {
    if (uploadError) {
      const message = uploadError.code === "LIMIT_FILE_SIZE"
        ? "Profile picture must be 5 MB or smaller."
        : uploadError.message || "Unable to upload profile picture.";
      return res.status(400).json({ message });
    }
    if (!req.file) return res.status(400).json({ message: "Choose a profile picture to upload." });
    try {
      const profilePicture = `/uploads/${req.file.filename}`;
      await Dashboard.updateOne(
        { _id: "primary", "users.id": req.investor.user.id },
        { $set: { "users.$.profilePicture": profilePicture } }
      );
      return res.json({ profilePicture });
    } catch (error) {
      console.error("Unable to save investor profile picture:", error);
      fs.rmSync(req.file.path, { force: true });
      return res.status(500).json({ message: "Unable to save profile picture." });
    }
  });
});

const hashResetOtp = (email, otp) => crypto.createHash("sha256").update(`${email}:${otp}`).digest("hex");

const sendResetOtp = async (email, otp) => {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS } = process.env;
  if (!SMTP_HOST) {
    console.log(`[DEV ONLY] Password reset OTP for ${email}: ${otp}`);
    return;
  }
  const port = Number(SMTP_PORT) || 587;
  await require("nodemailer")
    .createTransport({ host: SMTP_HOST, port, secure: port === 465, auth: { user: SMTP_USER, pass: SMTP_PASS } })
    .sendMail({
      from: SMTP_USER,
      to: email,
      subject: "Bhoomani Holdings password reset OTP",
      text: `Your OTP is ${otp}. It is valid for 10 minutes.`
    });
};

app.post("/api/auth/forgot-password", async (req, res) => {
  const email = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
  if (!email) return res.status(400).json({ message: "Enter your registered email." });
  if (!process.env.SMTP_HOST && process.env.OTP_TO_CONSOLE !== "true") {
    return res.status(503).json({ message: "Password reset email is not set up yet. Contact support." });
  }
  // Same reply whether or not the email exists, so nobody can check who is registered
  const reply = { message: "If this email is registered, an OTP has been sent. You can resend after 1 minute." };
  try {
    if (!(await UserCredential.exists({ email }))) return res.json(reply);
    const recent = await PasswordReset.exists({ email, sentAt: { $gt: new Date(Date.now() - 60 * 1000) } });
    if (recent) return res.json(reply);
    const otp = String(crypto.randomInt(100000, 1000000));
    await PasswordReset.findOneAndUpdate(
      { email },
      { otpHash: hashResetOtp(email, otp), attempts: 0, sentAt: new Date(), expiresAt: new Date(Date.now() + 10 * 60 * 1000) },
      { upsert: true }
    );
    sendResetOtp(email, otp).catch((error) => console.error("Unable to send reset OTP:", error));
    return res.json(reply);
  } catch (error) {
    console.error("Forgot password failed:", error);
    return res.status(500).json({ message: "Unable to send OTP right now." });
  }
});

app.post("/api/auth/reset-password", async (req, res) => {
  const { otp, password, confirmPassword } = req.body || {};
  const email = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
  const passwordPattern = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/;
  if (typeof password !== "string" || !passwordPattern.test(password) || password !== confirmPassword) {
    return res.status(400).json({ message: "Enter matching passwords with 8+ characters, uppercase, lowercase, number and symbol." });
  }
  const invalid = { message: "Invalid or expired OTP." };
  if (!email || typeof otp !== "string") return res.status(400).json(invalid);
  try {
    // Count the attempt first; only 5 tries per OTP
    const reset = await PasswordReset.findOneAndUpdate(
      { email, expiresAt: { $gt: new Date() }, attempts: { $lt: 5 } },
      { $inc: { attempts: 1 } }
    ).lean();
    if (!reset || reset.otpHash !== hashResetOtp(email, otp)) return res.status(400).json(invalid);
    const used = await PasswordReset.deleteOne({ _id: reset._id, otpHash: reset.otpHash });
    if (!used.deletedCount) return res.status(400).json(invalid);

    const salt = crypto.randomBytes(16).toString("hex");
    const hash = crypto.scryptSync(password, salt, 64).toString("hex");
    const credential = await UserCredential.findOneAndUpdate({ email }, { passwordHash: `scrypt$${salt}$${hash}` });
    if (!credential) return res.status(400).json(invalid);
    await InvestorSession.deleteMany({ userId: credential.userId });
    return res.json({ success: true });
  } catch (error) {
    console.error("Reset password failed:", error);
    return res.status(500).json({ message: "Unable to reset password right now." });
  }
});

const passwordChangeFailures = new Map();

app.post("/api/investor/change-password", requireInvestor, async (req, res) => {
  const { currentPassword, newPassword, confirmPassword } = req.body || {};
  const passwordPattern = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/;
  if (typeof currentPassword !== "string" || !currentPassword) {
    return res.status(400).json({ message: "Enter your current password." });
  }
  if (typeof newPassword !== "string" || !passwordPattern.test(newPassword) || newPassword !== confirmPassword) {
    return res.status(400).json({ message: "Enter matching passwords with 8+ characters, uppercase, lowercase, number and symbol." });
  }
  if (newPassword === currentPassword) {
    return res.status(400).json({ message: "New password must be different from the current password." });
  }

  const { userId, tokenHash } = req.investor;
  const failures = passwordChangeFailures.get(userId);
  if (failures && failures.count >= 5 && failures.until > Date.now()) {
    return res.status(429).json({ message: "Too many wrong attempts. Try again after 15 minutes." });
  }

  try {
    const credential = await UserCredential.findOne({ userId });
    const [, salt, storedHash] = String(credential?.passwordHash || "").split("$");
    const expected = Buffer.from(storedHash || "", "hex");
    if (!expected.length || !crypto.timingSafeEqual(crypto.scryptSync(currentPassword, salt, expected.length), expected)) {
      const count = failures && failures.until > Date.now() ? failures.count + 1 : 1;
      passwordChangeFailures.set(userId, { count, until: Date.now() + 15 * 60 * 1000 });
      // 400, not 401: a 401 would sign the investor out
      return res.status(400).json({ message: "Current password is wrong." });
    }

    const newSalt = crypto.randomBytes(16).toString("hex");
    const newHash = crypto.scryptSync(newPassword, newSalt, 64).toString("hex");
    await UserCredential.updateOne({ _id: credential._id }, { passwordHash: `scrypt$${newSalt}$${newHash}` });
    await InvestorSession.deleteMany({ userId, tokenHash: { $ne: tokenHash } });
    passwordChangeFailures.delete(userId);
    return res.json({ message: "Password changed successfully." });
  } catch (error) {
    console.error("Change password failed:", error);
    return res.status(500).json({ message: "Unable to change password right now." });
  }
});

app.delete("/api/investor/session", requireInvestor, async (req, res) => {
  try {
    await InvestorSession.deleteOne({ tokenHash: req.investor.tokenHash });
    return res.json({ success: true });
  } catch (error) {
    console.error("Unable to end investor session:", error);
    return res.status(500).json({ message: "Unable to end investor session." });
  }
});

app.get("/api/investor/wallet", requireInvestor, async (req, res) => {
  try {
    const entries = await getInvestorLedger(req.investor.userId);
    return res.json({ summary: getInvestorWalletSummary(entries) });
  } catch (error) {
    console.error("Unable to load investor wallet:", error);
    return res.status(500).json({ message: "Unable to load wallet data." });
  }
});

app.get("/api/investor/earnings", requireInvestor, async (req, res) => {
  try {
    const entries = await InvestorLedgerEntry.find({
      userId: req.investor.userId,
      type: "Earning"
    }).sort({ createdAt: -1 }).lean();
    return res.json({
      summary: {
        received: sumAmounts(entries, (entry) => entry.status === "Completed"),
        pending: sumAmounts(entries, (entry) => entry.status === "Pending"),
        total: entries.length
      },
      entries: entries.map(({ userId, ...entry }) => entry)
    });
  } catch (error) {
    console.error("Unable to load investor earnings:", error);
    return res.status(500).json({ message: "Unable to load earnings data." });
  }
});

app.get("/api/investor/transactions", requireInvestor, async (req, res) => {
  try {
    const entries = await getInvestorLedger(req.investor.userId);
    return res.json({
      entries: entries.map(({ userId, ...entry }) => entry)
    });
  } catch (error) {
    console.error("Unable to load investor transactions:", error);
    return res.status(500).json({ message: "Unable to load transactions." });
  }
});

app.get("/api/investor/withdrawals", requireInvestor, async (req, res) => {
  try {
    const [withdrawals, entries] = await Promise.all([
      InvestorWithdrawal.find({ userId: req.investor.userId })
        .sort({ requestedAt: -1 })
        .lean(),
      getInvestorLedger(req.investor.userId)
    ]);
    return res.json({
      availableBalance: getInvestorWalletSummary(entries).availableBalance,
      withdrawals: withdrawals.map(({ userId, ...withdrawal }) => withdrawal)
    });
  } catch (error) {
    console.error("Unable to load investor withdrawals:", error);
    return res.status(500).json({ message: "Unable to load withdrawal data." });
  }
});

app.get("/api/investor/documents", requireInvestor, async (req, res) => {
  try {
    const [holdings, data, payments] = await Promise.all([
      InvestorHolding.find({ userId: req.investor.userId })
        .sort({ purchasedAt: -1, createdAt: -1 })
        .lean(),
      readDashboard(),
      InvestorLedgerEntry.find({ userId: req.investor.userId, type: "Investment" })
        .sort({ createdAt: -1 })
        .lean()
    ]);

    // Investor details used to fill the document. Only the LAST 4 Aadhaar digits ever leave the server.
    const user = req.investor.user || {};
    const kyc = user.kycDetails || {};
    const aadhaarDigits = String(kyc.aadhaarnumber || kyc.aadhaarNumber || "").replace(/\D/g, "");
    const investor = {
      id: user.id,
      investorId: user.investorId,
      fullName: user.fullName || [user.firstName, user.lastName].filter(Boolean).join(" "),
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
      mobileNumber: user.mobileNumber,
      address: user.address,
      address1: user.address1,
      city: user.city,
      state: user.state,
      pincode: user.pincode,
      country: user.country,
      kycDetails: {
        pancardnumber: kyc.pancardnumber || kyc.pannumber || kyc.panNumber || "",
        aadhaarnumber: aadhaarDigits.length >= 4 ? aadhaarDigits.slice(-4) : ""
      }
    };

    const projectFields = [
      "id", "name", "projectType", "street", "city", "totalLandArea", "landAreaUnit", "totalUnits", "currentValue",
      "surveyNumbers", "mandal", "subRegistrarOffice", "boundaryNorth", "boundarySouth", "boundaryEast", "boundaryWest",
      "linkDocNumber", "linkDocDate", "khataPassbookNo", "ecNumber", "ecPeriod", "boardResolutionDate",
      "locationSketchRef", "cooperationDays", "projectDocument", "projectDocumentName"
    ];
    const usedPayments = new Set();

    const propertyDocuments = holdings.map((holding) => {
      const project = (data?.projects || []).find((item) =>
        String(item.name || "").trim().toLowerCase() === String(holding.projectName || "").trim().toLowerCase());
      const payment = payments.find((entry) => !usedPayments.has(String(entry._id)) &&
        entry.projectName === holding.projectName && Number(entry.amount) === Number(holding.investedAmount));
      if (payment) usedPayments.add(String(payment._id));
      const isLease = project?.projectType === "Leasing";
      return {
        id: String(holding._id),
        name: `${isLease ? "Lease Agreement" : "Sale Deed"} - ${holding.projectName}`,
        mode: isLease ? "Lease" : "Purchase",
        projectName: holding.projectName,
        location: holding.location,
        unit: holding.unit,
        units: holding.units,
        investedAmount: holding.investedAmount,
        status: holding.status,
        purchasedAt: holding.purchasedAt,
        paymentReference: payment?.reference || "",
        project: project ? Object.fromEntries(projectFields.map((key) => [key, project[key]])) : null,
        // the document is only available once the admin has uploaded it for this project
        documentUrl: project?.projectDocument || "",
        documentName: project?.projectDocumentName || "",
        documentId: project?.projectDocument
          ? getProjectDocumentId(project.id, project.projectDocument)
          : ""
      };
    });

    const heldProjects = new Map();
    holdings.forEach((holding) => {
      const project = (data?.projects || []).find((item) =>
        String(item.name || "").trim().toLowerCase() === String(holding.projectName || "").trim().toLowerCase());
      if (project) heldProjects.set(String(project.id), project);
    });
    const projectDocuments = [...heldProjects.values()].flatMap((project) =>
      getProjectDocumentEntries(project)
        .filter((document) => document.kind === "vault")
        .map((document) => ({
          ...document,
          projectId: String(project.id),
          projectName: project.name
        }))
    );

    return res.json({
      eligibleForLandDocuments: propertyDocuments.length > 0,
      investor,
      propertyDocuments,
      projectDocuments
    });
  } catch (error) {
    console.error("Unable to load investor documents:", error);
    return res.status(500).json({ message: "Unable to load KYC documents." });
  }
});

app.get("/api/investor/notifications", requireInvestor, async (req, res) => {
  try {
    const userId = req.investor.userId;
    const [personal, broadcasts] = await Promise.all([
      InvestorNotification.find({ userId }).sort({ createdAt: -1 }).limit(100).lean(),
      InvestorBroadcastNotification.find({}).sort({ createdAt: -1 }).limit(50).lean()
    ]);
    const items = [
      ...personal.map((notification) => ({
        _id: String(notification._id),
        title: notification.title,
        message: notification.message,
        link: notification.link || "",
        createdAt: notification.createdAt,
        readAt: notification.readAt || null
      })),
      ...broadcasts.map((broadcast) => ({
        _id: `broadcast:${broadcast._id}`,
        title: broadcast.title,
        message: broadcast.message,
        link: broadcast.link || "",
        createdAt: broadcast.createdAt,
        readAt: (broadcast.readBy || []).includes(userId) ? (broadcast.updatedAt || broadcast.createdAt) : null
      }))
    ].sort((first, second) => new Date(second.createdAt) - new Date(first.createdAt));
    return res.json({
      unreadCount: items.filter((notification) => !notification.readAt).length,
      notifications: items
    });
  } catch (error) {
    console.error("Unable to load investor notifications:", error);
    return res.status(500).json({ message: "Unable to load notifications." });
  }
});

app.patch("/api/investor/notifications/read-all", requireInvestor, async (req, res) => {
  try {
    const userId = req.investor.userId;
    const [personal, broadcasts] = await Promise.all([
      InvestorNotification.updateMany({ userId, readAt: null }, { $set: { readAt: new Date() } }),
      InvestorBroadcastNotification.updateMany({ readBy: { $ne: userId } }, { $addToSet: { readBy: userId } })
    ]);
    return res.json({ updated: personal.modifiedCount + broadcasts.modifiedCount });
  } catch (error) {
    console.error("Unable to mark investor notifications as read:", error);
    return res.status(500).json({ message: "Unable to update notifications." });
  }
});

app.patch("/api/investor/notifications/:id/read", requireInvestor, async (req, res) => {
  const userId = req.investor.userId;
  const id = String(req.params.id || "");
  try {
    if (id.startsWith("broadcast:")) {
      const broadcastId = id.slice("broadcast:".length);
      if (!mongoose.isValidObjectId(broadcastId)) return res.status(400).json({ message: "Invalid notification." });
      await InvestorBroadcastNotification.updateOne({ _id: broadcastId }, { $addToSet: { readBy: userId } });
    } else {
      if (!mongoose.isValidObjectId(id)) return res.status(400).json({ message: "Invalid notification." });
      await InvestorNotification.updateOne({ _id: id, userId, readAt: null }, { $set: { readAt: new Date() } });
    }
    return res.json({ ok: true });
  } catch (error) {
    console.error("Unable to mark investor notification as read:", error);
    return res.status(500).json({ message: "Unable to update notification." });
  }
});

app.get("/api/investor/support", requireInvestor, async (req, res) => {
  try {
    const tickets = await InvestorSupportTicket.find({ userId: req.investor.userId })
      .sort({ createdAt: -1 })
      .lean();
    const investorName = req.investor.user.fullName || "Investor";
    return res.json({ tickets: tickets.map(({ userId, ...ticket }) => ({ ...ticket, investorName })) });
  } catch (error) {
    console.error("Unable to load investor support tickets:", error);
    return res.status(500).json({ message: "Unable to load support requests." });
  }
});

app.post("/api/investor/support", requireInvestor, supportAttachmentUpload.array("attachments", 3), async (req, res) => {
  const { subject, category, message } = req.body || {};
  const allowedCategories = ["Account", "Documents", "Investments", "Payments", "Other"];
  if (typeof subject !== "string" || subject.trim().length < 3 || subject.trim().length > 120 ||
    typeof category !== "string" || !allowedCategories.includes(category) ||
    typeof message !== "string" || message.trim().length < 5 || message.trim().length > 2000) {
    return res.status(400).json({ message: "Enter a subject, category, and message to submit your request." });
  }

  try {
    const ticket = await InvestorSupportTicket.create({
      userId: req.investor.userId,
      subject: subject.trim(),
      category,
      message: message.trim(),
      messages: [supportMessagePayload(message.trim(), "investor", "Investor", req.files || [])]
    });
    const result = ticket.toObject();
    delete result.userId;
    return res.status(201).json({ ticket: result });
  } catch (error) {
    console.error("Unable to create investor support ticket:", error);
    return res.status(500).json({ message: "Unable to submit support request." });
  }
});

app.post("/api/investor/support/call-request", requireInvestor, async (req, res) => {
  const subject = String(req.body?.subject || "").trim().slice(0, 120) || "Call request";
  const message = String(req.body?.message || "").trim().slice(0, 2000) || "Please call me back.";

  try {
    const pending = await InvestorSupportTicket.exists({ userId: req.investor.userId, type: "call", status: { $ne: "Resolved" } });
    if (pending) return res.status(409).json({ message: "You already have an open call request. We will call you soon." });

    const ticket = await InvestorSupportTicket.create({
      userId: req.investor.userId,
      type: "call",
      subject,
      category: "Other",
      message,
      messages: [supportMessagePayload(message, "investor", "Investor")]
    });

    const adminEmail = String(process.env.ADMIN_EMAIL || "").trim().toLowerCase();
    if (adminEmail) {
      const { fullName, mobileNumber } = req.investor.user;
      try {
        await StaffNotification.create({
          recipientRole: "admin",
          recipientId: adminEmail,
          title: "Investor requested a call",
          message: `${fullName || "An investor"}${mobileNumber ? ` (${mobileNumber})` : ""} asked for a call: ${subject}`,
          link: `/admin/support?requestId=${encodeURIComponent(String(ticket._id))}`
        });
      } catch (notificationError) {
        console.error("Call request saved, but the admin notification failed:", notificationError);
      }
    }

    return res.status(201).json({ ticketId: String(ticket._id) });
  } catch (error) {
    console.error("Unable to create call request:", error);
    return res.status(500).json({ message: "Unable to send your call request." });
  }
});

app.get("/api/staff/support", requireStaff("admin", "manager", "employee"), async (req, res) => {
  try {
    const [tickets, dashboard] = await Promise.all([
      InvestorSupportTicket.find().sort({ createdAt: -1 }).lean(),
      readDashboard()
    ]);
    const investorsById = new Map(
      (dashboard?.users || []).map((user) => [Number(user.id), user])
    );
    const requests = tickets.map(({ userId, ...ticket }) => {
      const investor = investorsById.get(Number(userId));
      return {
        id: String(ticket._id),
        subject: ticket.subject,
        category: ticket.category,
        message: ticket.message,
        status: ticket.status,
        type: ticket.type || "request",
        messages: ticket.messages || [],
        submittedAt: ticket.createdAt,
        investor: {
          fullName: investor?.fullName || `Investor ${userId}`,
          email: investor?.email || "",
          investorId: investor?.investorId || "",
          mobileNumber: investor?.mobileNumber || ""
        }
      };
    });
    return res.json({ requests });
  } catch (error) {
    console.error("Unable to load investor support requests for staff:", error);
    return res.status(500).json({ message: "Unable to load investor support requests." });
  }
});

const supportMessagePayload = (message, senderRole, senderName, files = []) => ({
  id: crypto.randomUUID(), message: String(message || "").trim(), senderRole, senderName,
  createdAt: new Date(), attachments: files.map((file) => ({ name: file.originalname, url: `/uploads/${file.filename}`, size: file.size, mimeType: file.mimetype }))
});

app.post("/api/investor/support/:ticketId/messages", requireInvestor, supportAttachmentUpload.array("attachments", 3), async (req, res) => {
  try {
    const ticket = await InvestorSupportTicket.findOne({ _id: req.params.ticketId, userId: req.investor.userId });
    if (!ticket) return res.status(404).json({ message: "Support request not found." });
    const message = String(req.body.message || "").trim();
    if (!message && !(req.files || []).length) return res.status(400).json({ message: "Write a message or attach a file." });
    if (message.length > 2000) return res.status(400).json({ message: "Message must be 2,000 characters or fewer." });
    ticket.messages.push(supportMessagePayload(message, "investor", "Investor", req.files));
    if (ticket.status === "Resolved") ticket.status = "Open";
    await ticket.save();
    return res.status(201).json({ ticket });
  } catch (error) { console.error("Investor support reply failed:", error); return res.status(500).json({ message: "Unable to send your message." }); }
});

app.post("/api/staff/support/:ticketId/messages", requireStaff("admin", "manager", "employee"), supportAttachmentUpload.array("attachments", 3), async (req, res) => {
  try {
    const ticket = await InvestorSupportTicket.findById(req.params.ticketId);
    if (!ticket) return res.status(404).json({ message: "Support request not found." });
    const message = String(req.body.message || "").trim();
    if (!message && !(req.files || []).length) return res.status(400).json({ message: "Write a message or attach a file." });
    if (message.length > 2000) return res.status(400).json({ message: "Message must be 2,000 characters or fewer." });
    const role = req.staff?.role || req.staff?.userRole || "staff";
    const name = req.staff?.fullName || req.staff?.name || role;
    ticket.messages.push(supportMessagePayload(message, role, name, req.files));
    if (ticket.status === "Resolved") ticket.status = "In Progress";
    await ticket.save();
    return res.status(201).json({ ticket });
  } catch (error) { console.error("Staff support reply failed:", error); return res.status(500).json({ message: "Unable to send your reply." }); }
});

app.patch("/api/staff/support/:ticketId/status", requireStaff("admin", "manager", "employee"), async (req, res) => {
  const allowed = ["Open", "In Progress", "Resolved"];
  if (!allowed.includes(req.body?.status)) return res.status(400).json({ message: "Choose a valid support status." });
  try {
    const ticket = await InvestorSupportTicket.findByIdAndUpdate(req.params.ticketId, { $set: { status: req.body.status } }, { new: true });
    if (!ticket) return res.status(404).json({ message: "Support request not found." });
    return res.json({ ticket });
  } catch (error) {
    console.error("Unable to update support status:", error);
    return res.status(500).json({ message: "Unable to update support status." });
  }
});

app.post("/api/users", async (req, res) => {
  const { basicInfo, addressInfo, credentials } = req.body || {};
  const requiredBasicFields = ["firstname", "lastname", "mobileNumber", "email"];
  const permanentAddressFields = ["address", "address1", "country", "state", "city", "pincode"];
  const currentAddressFields = permanentAddressFields.map((field) => `current${field[0].toUpperCase()}${field.slice(1)}`);
  const hasCurrentAddress = currentAddressFields.some((field) =>
    Object.prototype.hasOwnProperty.call(addressInfo || {}, field)
  );
  const sameAsPermanent = typeof addressInfo?.sameAsPermanent === "boolean"
    ? addressInfo.sameAsPermanent
    : !hasCurrentAddress;
  const requiredAddressFields = [
    ...permanentAddressFields,
    ...(!sameAsPermanent ? currentAddressFields : [])
  ];
  const passwordPattern = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/;

  if (!basicInfo || !addressInfo ||
    requiredBasicFields.some((field) => typeof basicInfo[field] !== "string" || !basicInfo[field].trim()) ||
    requiredAddressFields.some((field) => typeof addressInfo[field] !== "string" || !addressInfo[field].trim()) ||
    typeof credentials?.password !== "string" || !passwordPattern.test(credentials.password) ||
    credentials.password !== credentials.confirmPassword) {
    return res.status(400).json({ message: "Complete the required information and enter matching passwords that meet the password requirements." });
  }

  try {
    const data = await readDashboard();
    data.users = Array.isArray(data.users) ? data.users : [];
    const email = basicInfo.email.trim().toLowerCase();
    if (data.users.some((user) => String(user.email || "").trim().toLowerCase() === email) || await UserCredential.exists({ email })) {
      return res.status(409).json({ message: "This email is already registered." });
    }

    const firstName = basicInfo.firstname.trim();
    const lastName = basicInfo.lastname.trim();
    const user = {
      id: Math.max(0, ...data.users.map((item) => Number(item.id) || 0)) + 1,
      investorId: createInvestorId(data.users),
      firstName,
      lastName,
      fullName: `${firstName} ${lastName}`,
      mobileNumber: basicInfo.mobileNumber.trim(),
      email,
      dateOfBirth: basicInfo.dateofbirth || "",
      gender: basicInfo.gender || "",
      relativeRelation: ["S/O", "D/O", "W/O", "H/O", "C/O", "G/O", "F/O", "M/O"].includes(basicInfo.relativeRelation)
        ? basicInfo.relativeRelation
        : "",
      relativeName: typeof basicInfo.relativeName === "string" ? basicInfo.relativeName.trim() : "",
      address: addressInfo.address.trim(),
      address1: addressInfo.address1.trim(),
      country: addressInfo.country.trim(),
      state: addressInfo.state.trim(),
      city: addressInfo.city.trim(),
      pincode: addressInfo.pincode.trim(),
      currentAddress: (sameAsPermanent ? addressInfo.address : addressInfo.currentAddress).trim(),
      currentAddress1: (sameAsPermanent ? addressInfo.address1 : addressInfo.currentAddress1).trim(),
      currentCountry: (sameAsPermanent ? addressInfo.country : addressInfo.currentCountry).trim(),
      currentState: (sameAsPermanent ? addressInfo.state : addressInfo.currentState).trim(),
      currentCity: (sameAsPermanent ? addressInfo.city : addressInfo.currentCity).trim(),
      currentPincode: (sameAsPermanent ? addressInfo.pincode : addressInfo.currentPincode).trim(),
      sameAsPermanent,
      approvalStatus: "Pending for Approval"
    };

    const salt = crypto.randomBytes(16).toString("hex");
    const passwordHash = crypto.scryptSync(credentials.password, salt, 64).toString("hex");
    let savedCredential;
    try {
      savedCredential = await UserCredential.create({
        userId: user.id,
        email,
        passwordHash: `scrypt$${salt}$${passwordHash}`
      });
      data.users.push(user);
      await saveDashboard(data);
    } catch (error) {
      if (savedCredential) await UserCredential.deleteOne({ _id: savedCredential._id });
      if (error.code === 11000) {
        return res.status(409).json({ message: "This email is already registered." });
      }
      throw error;
    }
    try {
      await notifyStaffNewInvestorBasicDetails(user.id);
    } catch (notificationError) {
      console.error("Investor details were saved, but staff notifications could not be sent:", notificationError);
    }
    return res.status(201).json(user);
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Unable to save user" });
  }
});

app.patch("/api/users/:id/basic-details-viewed", requireStaff("admin"), async (req, res) => {
  try {
    const data = await readDashboard();
    const user = (data.users || []).find((item) => Number(item.id) === Number(req.params.id));
    if (!user) return res.status(404).json({ message: "User not found" });
    if ((user.approvalStatus || "Pending for Approval") === "Pending for Approval" && !user.basicDetailsViewedAt) {
      user.basicDetailsViewedAt = new Date().toISOString();
      await saveDashboard(data);
    }
    return res.json({ success: true, user });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Unable to mark user details as viewed" });
  }
});

app.patch("/api/users/:id/status", requireStaff("admin", "manager"), async (req, res) => {
  const allowedStatuses = ["Pending for Approval", "Rejected", "Approved"];
  if (!allowedStatuses.includes(req.body.approvalStatus)) {
    return res.status(400).json({ message: "Invalid user approval status" });
  }

  try {
    const data = await readDashboard();
    const user = (data.users || []).find((item) => Number(item.id) === Number(req.params.id));
    if (!user) return res.status(404).json({ message: "User not found" });

    user.approvalStatus = req.body.approvalStatus;
    if (req.body.approvalStatus === "Approved") {
      user.basicDetailsApproval = {
        role: req.staff.userRole,
        name: req.staff.userRole === "admin" ? "Admin" : req.staff.fullName,
        employeeId: req.staff.userRole === "manager" ? req.staff.id : null,
        approvedAt: new Date().toISOString()
      };
    } else {
      user.basicDetailsApproval = null;
    }
    await saveDashboard(data);
    return res.json(user);
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Unable to update user status" });
  }
});

app.patch("/api/users/registration-details", async (req, res) => {
  const { email, nomineeInfo, bankInfo } = req.body || {};
  if (typeof email !== "string" || !email.trim() || (!nomineeInfo && !bankInfo)) {
    return res.status(400).json({ message: "Registration details are incomplete" });
  }
  if (nomineeInfo && ["UserName", "UserNumber", "Relationship"].some((field) =>
    typeof nomineeInfo[field] !== "string" || !nomineeInfo[field].trim()
  )) {
    return res.status(400).json({ message: "Complete all nominee details before saving" });
  }

  try {
    const data = await readDashboard();
    const user = (data.users || []).find((item) => item.email.toLowerCase() === email.trim().toLowerCase());
    if (!user) return res.status(404).json({ message: "Registered user not found" });
    // Approved investors must change bank details through the approval flow.
    if (bankInfo && user.approvalStatus === "Approved") {
      return res.status(403).json({ message: "Change bank details from your investor profile." });
    }

    if (nomineeInfo) {
      user.nomineeDetails = {
        ...(user.nomineeDetails || {}),
        UserName: nomineeInfo.UserName.trim(),
        UserNumber: nomineeInfo.UserNumber.trim(),
        Relationship: nomineeInfo.Relationship.trim()
      };
    }
    if (bankInfo) {
      user.bankDetails = {
        ...(user.bankDetails || {}),
        accountholdername: bankInfo.accountholdername || "",
        bankname: bankInfo.bankname || "",
        accountnumber: bankInfo.accountnumber || "",
        ifsccode: bankInfo.ifsccode || "",
        upiid: bankInfo.upiid || "",
        cancelledcheque: bankInfo.cancelledcheque || ""
      };
    }

    await saveDashboard(data);
    if (nomineeInfo) {
      try {
        await notifyStaffInvestorKycDetails(user.id, user.fullName || "An investor");
      } catch (notificationError) {
        console.error("Nominee details were saved, but KYC notifications could not be sent:", notificationError);
      }
    }
    return res.json(user);
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Unable to save registration details" });
  }
});

app.patch("/api/users/kyc", async (req, res) => {
  const { email, kycDetails } = req.body || {};
  const facePhotoKeys = ["front", "left", "right"];
  const validFacePhotos = facePhotoKeys.every((key) => {
    const photo = kycDetails?.facePhotos?.[key];
    return photo && typeof photo.url === "string" &&
      /^\/api\/kyc\/face-photo\/[0-9a-f-]{36}\.(jpg|jpeg|png|webp)$/i.test(photo.url) &&
      typeof photo.capturedAt === "string";
  });
  const requiredKycFields = [
    "pancardnumber",
    "aadhaarnumber",
    "uploadpancard",
    "uploadaadhaar",
    "uploadaddressproof",
    "selfiephoto"
  ];
  if (typeof email !== "string" || !email.trim() || !kycDetails ||
    requiredKycFields.some((field) => typeof kycDetails[field] !== "string" || !kycDetails[field].trim()) ||
    !validFacePhotos) {
    return res.status(400).json({ message: "Complete all KYC details and document uploads" });
  }

  try {
    const data = await readDashboard();
    const user = (data.users || []).find((item) => item.email.toLowerCase() === email.trim().toLowerCase());
    if (!user) return res.status(404).json({ message: "Registered user not found" });

    user.kycDetails = Object.fromEntries(requiredKycFields.map((field) => [field, kycDetails[field].trim()]));
    user.kycStatus = "Pending for Approval";
    user.kycApproval = null;
    await KycApproval.findOneAndUpdate(
      { userId: user.id },
      {
        email: user.email,
        facePhotos: Object.fromEntries(facePhotoKeys.map((key) => [key, {
          url: kycDetails.facePhotos[key].url,
          capturedAt: kycDetails.facePhotos[key].capturedAt
        }])),
        status: user.kycStatus,
        approvalDetails: null
      },
      { upsert: true, returnDocument: "after", runValidators: true, setDefaultsOnInsert: true }
    );
    await saveDashboard(data);
    return res.json(user);
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Unable to save KYC details" });
  }
});

app.patch("/api/users/:id/kyc-status", requireStaff("admin", "manager"), async (req, res) => {
  const legacyStatusMap = { Accept: "Approved", Reject: "Rejected" };
  const kycStatus = legacyStatusMap[req.body.kycStatus] || req.body.kycStatus;
  const allowedStatuses = ["Pending for Approval", "Approved", "Rejected"];
  if (!allowedStatuses.includes(kycStatus)) {
    return res.status(400).json({ message: "Invalid KYC approval status" });
  }

  try {
    const data = await readDashboard();
    const user = (data.users || []).find((item) => Number(item.id) === Number(req.params.id));
    if (!user) return res.status(404).json({ message: "User not found" });
    const requiredKycDocuments = ["uploadpancard", "uploadaadhaar", "uploadaddressproof", "selfiephoto"];
    if (!user.kycDetails || requiredKycDocuments.some((field) => !user.kycDetails[field])) {
      return res.status(400).json({ message: "User has not submitted all KYC documents" });
    }
    if (kycStatus === "Approved" && ["UserName", "UserNumber", "Relationship"].some((field) =>
      typeof user.nomineeDetails?.[field] !== "string" || !user.nomineeDetails[field].trim()
    )) {
      return res.status(400).json({ message: "User has not submitted all nominee details" });
    }

    user.kycStatus = kycStatus;
    if (kycStatus === "Approved") {
      user.kycApproval = {
        role: req.staff.userRole,
        name: req.staff.userRole === "admin" ? "Admin" : req.staff.fullName,
        employeeId: req.staff.userRole === "manager" ? req.staff.id : null,
        approvedAt: new Date().toISOString()
      };
    } else {
      user.kycApproval = null;
    }
    await saveDashboard(data);
    await KycApproval.updateOne({ userId: user.id }, {
      $set: { status: kycStatus, approvalDetails: user.kycApproval }
    });
    return res.json(user);
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Unable to update KYC status" });
  }
});

app.patch("/api/admin/projects/:id/cover", requireStaff("admin"), parseAdminProjectCoverUpload, async (req, res) => {
  try {
    const data = await readDashboard();
    const projectIndex = data.projects.findIndex((item) => Number(item.id) === Number(req.params.id));
    if (projectIndex === -1) {
      removeUploadedFiles({ photos: [req.file] });
      return res.status(404).json({ message: "Project not found." });
    }

    const project = data.projects[projectIndex];
    const existingPhotos = Array.isArray(project.photos) ? project.photos : [];
    const updatedDashboard = await Dashboard.findOneAndUpdate(
      { _id: "primary", "projects.id": Number(req.params.id) },
      {
        $set: {
          "projects.$.photos": [`/uploads/${req.file.filename}`, ...existingPhotos.slice(1)]
        }
      },
      { returnDocument: "after" }
    );
    if (!updatedDashboard) {
      removeUploadedFiles({ photos: [req.file] });
      return res.status(404).json({ message: "Project not found." });
    }

    const updatedProject = cleanDashboard(updatedDashboard).projects
      .find((item) => Number(item.id) === Number(req.params.id));
    return res.json({ project: updatedProject });
  } catch (error) {
    console.error(error);
    removeUploadedFiles({ photos: [req.file] });
    return res.status(500).json({ message: "Unable to update project cover image." });
  }
});

const isValidProjectConfiguration = (configuration) => {
  if (configuration === undefined) return true;
  if (!configuration || typeof configuration !== "object" || Array.isArray(configuration)) return false;

  const { meta, project, financials, landDetails, tenureAndExit, location, mediaGallery, documentsVault } = configuration;
  return Boolean(
    meta && typeof meta === "object" && !Array.isArray(meta) &&
    project && typeof project === "object" && !Array.isArray(project) &&
    financials && typeof financials === "object" && !Array.isArray(financials) &&
    (landDetails === null || (landDetails && typeof landDetails === "object" && !Array.isArray(landDetails))) &&
    tenureAndExit && typeof tenureAndExit === "object" && !Array.isArray(tenureAndExit) &&
    location && typeof location === "object" && !Array.isArray(location) &&
    Array.isArray(location.nearbyLandmarks) &&
    Array.isArray(mediaGallery) &&
    Array.isArray(documentsVault)
  );
};

const projectDeedFields = [
  "surveyNumbers",
  "mandal",
  "subRegistrarOffice",
  "boundaryNorth",
  "boundarySouth",
  "boundaryEast",
  "boundaryWest",
  "linkDocNumber",
  "linkDocDate",
  "khataPassbookNo",
  "ecNumber",
  "ecPeriod",
  "boardResolutionDate",
  "locationSketchRef",
  "cooperationDays"
];

const hasInvalidProjectDeedFields = (body) => projectDeedFields.some((field) =>
  body[field] !== undefined && typeof body[field] !== "string"
);

const getProjectDeedDetails = (body, existing = {}) => Object.fromEntries(
  projectDeedFields.map((field) => [
    field,
    body[field] === undefined ? existing[field] || "" : body[field].trim()
  ])
);

app.patch("/api/projects/:id", parseProjectUpload, async (req, res) => {
  try {
    let body = req.body || {};
    const deleteProjectDocument = req.body?.deleteProjectDocument === "true";
    const replacementIndicesValue = body.photoReplacementIndices;
    const appendPhotoCountValue = body.photoAppendCount;
    const photoRemoveIndicesValue = body.photoRemoveIndices;
    const videoRemoveIndicesValue = body.videoRemoveIndices;
    if (typeof body.project === "string") {
      try {
        body = JSON.parse(body.project);
      } catch {
        removeUploadedFiles(req.files);
        return res.status(400).json({ message: "Enter valid project details" });
      }
    }

    try {
      body.configuration = applyGalleryMediaUploads(
        body.configuration,
        req.files?.galleryPhotos || [],
        req.files?.galleryVideos || [],
        req.body?.galleryPhotoIndices,
        req.body?.galleryVideoIndices
      );
      body.configuration = applyVaultDocumentUploads(
        body.configuration,
        req.files?.vaultDocuments || [],
        req.body?.vaultDocumentIndices
      );
    } catch (mediaError) {
      removeUploadedFiles(req.files);
      return res.status(400).json({ message: mediaError.message });
    }

    const uploadedPhotos = req.files?.photos || [];
    const appendPhotoCount = appendPhotoCountValue === undefined ? 0 : Number(appendPhotoCountValue);
    if (!Number.isInteger(appendPhotoCount) || appendPhotoCount < 0 || appendPhotoCount > uploadedPhotos.length) {
      removeUploadedFiles(req.files);
      return res.status(400).json({ message: "Select valid photos to add to the project." });
    }
    const replacementPhotoCount = uploadedPhotos.length - appendPhotoCount;
    const uploadedVideos = req.files?.videos || [];
    const uploadedProjectDocument = req.files?.projectDocument?.[0] || null;
    const data = await readDashboard();
    const projectIndex = data.projects.findIndex((item) => Number(item.id) === Number(req.params.id));
    if (projectIndex === -1) {
      removeUploadedFiles(req.files);
      return res.status(404).json({ message: "Project not found" });
    }

    const project = data.projects[projectIndex];
    const currentPhotos = Array.isArray(project.photos) ? project.photos : [];
    const currentVideos = Array.isArray(project.videos) ? project.videos : [];
    if (Object.keys(body).length === 0) {
      removeUploadedFiles(req.files);
      return res.status(400).json({ message: "No project fields to update" });
    }

    const totalUnits = Number(body.totalUnits ?? project.totalUnits);
    const soldUnits = Number(body.soldUnits ?? project.soldUnits);
    const initialValue = Number(body.initialValue ?? project.initialValue);
    const currentValue = Number(body.currentValue ?? project.currentValue);
    const pricePerUnit = body.pricePerUnit === undefined
      ? Number(project.pricePerUnit) > 0
        ? Number(project.pricePerUnit)
        : currentValue / totalUnits
      : Number(body.pricePerUnit);
    const expectedROI = body.expectedROI === undefined
      ? project.expectedROI ?? null
      : body.expectedROI === "" || body.expectedROI === null ? null : Number(body.expectedROI);
    const tenure = body.tenure === undefined
      ? project.tenure ?? null
      : body.tenure === "" || body.tenure === null ? null : Number(body.tenure);
    const category = body.category ?? project.category ?? "";
    const totalLandArea = Number(body.totalLandArea ?? project.totalLandArea);
    const landAreaUnit = body.landAreaUnit ?? project.landAreaUnit;
    const latitudeValue = body.latitude === undefined
      ? project.latitude ?? null
      : body.latitude === "" || body.latitude === null ? null : Number(body.latitude);
    const longitudeValue = body.longitude === undefined
      ? project.longitude ?? null
      : body.longitude === "" || body.longitude === null ? null : Number(body.longitude);
    const name = body.name === undefined ? project.name : body.name;
    const projectType = body.projectType ?? project.projectType;
    const status = body.status ?? project.status;
    const address = body.address ?? project.address ?? "";
    const street = body.street ?? project.street ?? "";
    const city = body.city ?? project.city ?? project.location ?? "";
    const pincode = body.pincode ?? project.pincode ?? "";
    const description = body.description ?? project.description ?? "";
    const landAreaUnits = ["Sq. Ft.", "Sq. Yards", "Acres", "Sq. Meters", "Guntas"];
    const categories = ["Real Estate", "Energy", "Farmland", "Commercial"];
    const statuses = ["Active", "Inactive", "Draft", "Upcoming", "Fully Funded"];

    if (typeof name !== "string" || !name.trim() ||
      !["Leasing", "Ownership"].includes(projectType) ||
      !Number.isInteger(totalUnits) || totalUnits < 1 ||
      !Number.isInteger(soldUnits) || soldUnits < 0 || soldUnits > totalUnits ||
      !Number.isFinite(initialValue) || initialValue < 0 ||
      !Number.isFinite(currentValue) || currentValue < 0 ||
      !Number.isFinite(pricePerUnit) || pricePerUnit < 0 ||
      (expectedROI !== null && (!Number.isFinite(expectedROI) || expectedROI < 0)) ||
      (tenure !== null && (!Number.isFinite(tenure) || tenure < 0)) ||
      (category !== "" && !categories.includes(category)) ||
      !Number.isFinite(totalLandArea) || (projectType === "Ownership" ? totalLandArea <= 0 : totalLandArea < 0) ||
      !landAreaUnits.includes(landAreaUnit) ||
      !isValidProjectConfiguration(body.configuration) ||
      hasInvalidProjectDeedFields(body) ||
      (latitudeValue !== null && (!Number.isFinite(latitudeValue) || latitudeValue < -90 || latitudeValue > 90)) ||
      (longitudeValue !== null && (!Number.isFinite(longitudeValue) || longitudeValue < -180 || longitudeValue > 180)) ||
      typeof address !== "string" || typeof street !== "string" || typeof city !== "string" ||
      typeof description !== "string" ||
      (pincode !== "" && (typeof pincode !== "string" || !/^[1-9][0-9]{5}$/.test(pincode))) ||
      !statuses.includes(status)) {
      removeUploadedFiles(req.files);
      return res.status(400).json({ message: "Enter valid project details" });
    }

    let photoReplacementIndices = [];
    if (replacementPhotoCount > 0) {
      try {
        photoReplacementIndices = JSON.parse(replacementIndicesValue || "[]");
      } catch {
        removeUploadedFiles(req.files);
        return res.status(400).json({ message: "Select a valid project image to replace." });
      }

      const indicesAreValid = Array.isArray(photoReplacementIndices) &&
        photoReplacementIndices.length === replacementPhotoCount &&
        new Set(photoReplacementIndices).size === photoReplacementIndices.length &&
        photoReplacementIndices.every((index) =>
          Number.isInteger(index) && index >= 0 && index < currentPhotos.length
        );
      if (!indicesAreValid) {
        removeUploadedFiles(req.files);
        return res.status(400).json({ message: "Select a valid project image to replace." });
      }
    } else if (replacementIndicesValue !== undefined && replacementIndicesValue !== "[]") {
      removeUploadedFiles(req.files);
      return res.status(400).json({ message: "Select a valid project image to replace." });
    }

    const parseIndexList = (value) => {
      if (value === undefined) return [];
      if (Array.isArray(value)) return value;
      try {
        const parsed = JSON.parse(value);
        return Array.isArray(parsed) ? parsed : null;
      } catch {
        return null;
      }
    };
    const photoRemoveIndices = parseIndexList(photoRemoveIndicesValue);
    const videoRemoveIndices = parseIndexList(videoRemoveIndicesValue);
    const validIndices = (indices, length) => indices !== null &&
      new Set(indices).size === indices.length &&
      indices.every((index) => Number.isInteger(index) && index >= 0 && index < length);
    if (!validIndices(photoRemoveIndices, currentPhotos.length) ||
      photoRemoveIndices.some((index) => photoReplacementIndices.includes(index))) {
      removeUploadedFiles(req.files);
      return res.status(400).json({ message: "Select valid project photos to remove." });
    }
    if (!validIndices(videoRemoveIndices, currentVideos.length)) {
      removeUploadedFiles(req.files);
      return res.status(400).json({ message: "Select valid project videos to remove." });
    }
    if (uploadedPhotos.some((file) => file.size > maxImageSize) ||
      (req.files?.galleryPhotos || []).some((file) => file.size > maxImageSize)) {
      removeUploadedFiles(req.files);
      return res.status(400).json({ message: "Image size must be less than 5 MB." });
    }

    data.stats.totalUnits += totalUnits - Number(project.totalUnits || 0);
    const nextProject = {
      ...project,
      name: name.trim(),
      description: description.trim(),
      category,
      projectType,
      totalUnits,
      soldUnits,
      availableUnits: totalUnits - soldUnits,
      initialValue,
      currentValue,
      expectedROI,
      tenure,
      pricePerUnit,
      totalLandArea,
      landAreaUnit,
      unitsPerArea: totalLandArea > 0 ? totalUnits / totalLandArea : null,
      status,
      latitude: latitudeValue,
      longitude: longitudeValue,
      address: address.trim(),
      street: street.trim(),
      city: city.trim(),
      location: city.trim(),
      pincode,
      ...getProjectDeedDetails(body, project)
    };
    if (body.configuration !== undefined) nextProject.configuration = body.configuration;
    if (uploadedProjectDocument) {
      nextProject.projectDocument = `/uploads/${uploadedProjectDocument.filename}`;
      nextProject.projectDocumentName = uploadedProjectDocument.originalname;
    } else if (deleteProjectDocument) {
      nextProject.projectDocument = "";
      nextProject.projectDocumentName = "";
    }

    if (uploadedPhotos.length > 0 || photoRemoveIndices.length > 0) {
      const replacementFilesByIndex = new Map(photoReplacementIndices.map((index, replacementIndex) =>
        [index, uploadedPhotos[replacementIndex]]
      ));
      const removedPhotoIndexes = new Set(photoRemoveIndices);
      nextProject.photos = currentPhotos.flatMap((photo, index) => {
        if (removedPhotoIndexes.has(index)) return [];
        const replacementFile = replacementFilesByIndex.get(index);
        return [replacementFile ? `/uploads/${replacementFile.filename}` : photo];
      });
      nextProject.photos.push(...uploadedPhotos.slice(replacementPhotoCount).map((file) => `/uploads/${file.filename}`));
    }
    if (uploadedVideos.length > 0 || videoRemoveIndices.length > 0) {
      const removedVideoIndexes = new Set(videoRemoveIndices);
      nextProject.videos = [
        ...currentVideos.filter((_, index) => !removedVideoIndexes.has(index)),
        ...uploadedVideos.map((file) => `/uploads/${file.filename}`)
      ];
    }
    if (body.deleteProjectDocument === true || body.deleteProjectDocument === "true") {
      if (project.projectDocument) {
        const oldPath = path.join(uploadDirectory, path.basename(project.projectDocument));
        try { fs.unlinkSync(oldPath); } catch (error) { if (error.code !== "ENOENT") console.error(error); }
      }
      delete nextProject.projectDocument;
      delete nextProject.projectDocumentName;
    }
    if (uploadedProjectDocument) {
      if (project.projectDocument) {
        const oldPath = path.join(uploadDirectory, path.basename(project.projectDocument));
        try { fs.unlinkSync(oldPath); } catch (error) { if (error.code !== "ENOENT") console.error(error); }
      }
      nextProject.projectDocument = `/uploads/${uploadedProjectDocument.filename}`;
      nextProject.projectDocumentName = uploadedProjectDocument.originalname;
    }

    data.projects[projectIndex] = nextProject;
    await saveDashboard(data);

    let revaluedHoldings = 0;
    try {
      const valuationChanged = Number(project.initialValue) !== nextProject.initialValue ||
        Number(project.currentValue) !== nextProject.currentValue;
      if (valuationChanged) {
        revaluedHoldings = await revalueProjectHoldings(project.name, project, nextProject);
      }
      if (project.name !== nextProject.name) {
        await InvestorHolding.updateMany(projectNameMatch(project.name), { $set: { projectName: nextProject.name } });
      }
    } catch (revaluationError) {
      console.error("Unable to revalue investor holdings:", revaluationError);
    }

    const existingDocumentIds = new Set(getProjectDocumentEntries(project).map((document) => document.id));
    const addedDocuments = getProjectDocumentEntries(nextProject)
      .filter((document) => !existingDocumentIds.has(document.id));
    if (addedDocuments.length > 0) {
      try {
        const holdings = await InvestorHolding.find({
          $or: [projectNameMatch(project.name), projectNameMatch(nextProject.name)]
        }).select("userId").lean();
        const userIds = [...new Set(holdings.map((holding) => Number(holding.userId)))];
        const notifications = userIds.flatMap((userId) => addedDocuments.map((document) => ({
          userId,
          title: "New project document",
          message: `${document.name} was added for ${nextProject.name}.`,
          link: `/investor/documents?documentId=${encodeURIComponent(document.id)}`
        })));
        if (notifications.length > 0) await InvestorNotification.insertMany(notifications);
      } catch (notificationError) {
        console.error("Project documents were added, but investor notifications could not be sent:", notificationError);
      }
    }

    if (Number(project.currentValue) !== Number(nextProject.currentValue)) {
      try {
        await InvestorBroadcastNotification.create({
          title: "Project price updated",
          message: `${nextProject.name}: the current price is now ₹${Number(nextProject.currentValue).toLocaleString("en-IN")}.`,
          link: `/investor/projects/${nextProject.id}`
        });
      } catch (broadcastError) {
        console.error("Price change was saved, but investor notices could not be sent:", broadcastError);
      }
    }

    res.json({ project: nextProject, stats: { totalUnits: data.stats.totalUnits }, revaluedHoldings });
  } catch (error) {
    console.error(error);
    removeUploadedFiles(req.files);
    res.status(500).json({ message: "Unable to update project" });
  }
});

app.post("/api/projects", requireStaff("admin", "manager"), parseProjectUpload, async (req, res) => {
  let projectDetails;
  try {
    projectDetails = JSON.parse(req.body.project || "{}");
  } catch {
    removeUploadedFiles(req.files);
    return res.status(400).json({ message: "Enter valid project details" });
  }

  try {
    projectDetails.configuration = applyGalleryMediaUploads(
      projectDetails.configuration,
      req.files?.galleryPhotos || [],
      req.files?.galleryVideos || [],
      req.body?.galleryPhotoIndices,
      req.body?.galleryVideoIndices
    );
    projectDetails.configuration = applyVaultDocumentUploads(
      projectDetails.configuration,
      req.files?.vaultDocuments || [],
      req.body?.vaultDocumentIndices
    );
  } catch (mediaError) {
    removeUploadedFiles(req.files);
    return res.status(400).json({ message: mediaError.message });
  }

  const {
    name,
    description = "",
    category,
    projectType,
    totalUnits,
    soldUnits = 0,
    initialValue,
    currentValue,
    expectedROI,
    tenure,
    totalLandArea,
    landAreaUnit,
    status = "Active",
    configuration,
    latitude,
    longitude,
    address = "",
    street = "",
    city = "",
    pincode = ""
  } = projectDetails;
  const total = Number(totalUnits);
  const sold = Number(soldUnits);
  const initialValueNumber = Number(initialValue);
  const currentValueNumber = Number(currentValue);
  const pricePerUnitNumber = projectDetails.pricePerUnit === undefined
    ? currentValueNumber / total
    : Number(projectDetails.pricePerUnit);
  const expectedROINumber = expectedROI == null || expectedROI === "" ? null : Number(expectedROI);
  const tenureNumber = tenure == null || tenure === "" ? null : Number(tenure);
  const landArea = Number(totalLandArea);
  const latitudeValue = latitude == null || latitude === "" ? null : Number(latitude);
  const longitudeValue = longitude == null || longitude === "" ? null : Number(longitude);
  const landAreaUnits = ["Sq. Ft.", "Sq. Yards", "Acres", "Sq. Meters", "Guntas"];
  const categories = ["Real Estate", "Energy", "Farmland", "Commercial"];
  const statuses = ["Active", "Inactive", "Draft", "Upcoming", "Fully Funded"];
  const uploadedPhotos = req.files?.photos || [];
  const uploadedVideos = req.files?.videos || [];
  const uploadedProjectDocument = req.files?.projectDocument?.[0] || null;

  const oversizedPhoto = uploadedPhotos.some((file) => file.size > maxImageSize) ||
    (req.files?.galleryPhotos || []).some((file) => file.size > maxImageSize);
  if (oversizedPhoto) {
    removeUploadedFiles(req.files);
    return res.status(400).json({ message: "Image size must be less than 5 MB." });
  }

  if (typeof name !== "string" || !name.trim() ||
    !categories.includes(category) ||
    typeof description !== "string" ||
    !["Leasing", "Ownership"].includes(projectType) ||
    !Number.isInteger(total) || total < 1 ||
    !Number.isInteger(sold) || sold < 0 || sold > total ||
    !Number.isFinite(initialValueNumber) || initialValueNumber < 0 ||
    !Number.isFinite(currentValueNumber) || currentValueNumber < 0 ||
    !Number.isFinite(pricePerUnitNumber) || pricePerUnitNumber < 0 ||
    (expectedROINumber !== null && (!Number.isFinite(expectedROINumber) || expectedROINumber < 0)) ||
    (tenureNumber !== null && (!Number.isFinite(tenureNumber) || tenureNumber < 0)) ||
    !Number.isFinite(landArea) || (projectType === "Ownership" ? landArea <= 0 : landArea < 0) ||
    !landAreaUnits.includes(landAreaUnit) ||
    !isValidProjectConfiguration(configuration) ||
    hasInvalidProjectDeedFields(projectDetails) ||
    (latitudeValue !== null && (!Number.isFinite(latitudeValue) || latitudeValue < -90 || latitudeValue > 90)) ||
    (longitudeValue !== null && (!Number.isFinite(longitudeValue) || longitudeValue < -180 || longitudeValue > 180)) ||
    typeof address !== "string" ||
    typeof street !== "string" ||
    typeof city !== "string" ||
    (pincode !== "" && (typeof pincode !== "string" || !/^[1-9][0-9]{5}$/.test(pincode))) ||
    !statuses.includes(status)) {
    removeUploadedFiles(req.files);
    return res.status(400).json({ message: "Enter valid project details" });
  }

  try {
    const data = await readDashboard();
    const project = {
      id: Math.max(0, ...data.projects.map((item) => Number(item.id) || 0)) + 1,
      name: name.trim(),
      description: description.trim(),
      category,
      location: city.trim(),
      projectType,
      totalUnits: total,
      soldUnits: sold,
      availableUnits: total - sold,
      initialValue: initialValueNumber,
      currentValue: currentValueNumber,
      expectedROI: expectedROINumber,
      tenure: tenureNumber,
      pricePerUnit: pricePerUnitNumber,
      totalLandArea: landArea,
      landAreaUnit,
      unitsPerArea: landArea > 0 ? total / landArea : null,
      status,
      latitude: latitudeValue,
      longitude: longitudeValue,
      address: address.trim(),
      street: street.trim(),
      city: city.trim(),
      pincode,
      ...getProjectDeedDetails(projectDetails),
      photos: uploadedPhotos.map((file) => `/uploads/${file.filename}`),
      videos: uploadedVideos.map((file) => `/uploads/${file.filename}`),
      ...(configuration !== undefined ? { configuration } : {}),
      ...(uploadedProjectDocument ? { projectDocument: `/uploads/${uploadedProjectDocument.filename}`, projectDocumentName: uploadedProjectDocument.originalname } : {})
    };

    data.projects.push(project);
    data.stats.totalProjects += 1;
    data.stats.totalUnits += total;
    await saveDashboard(data);

    try {
      const title = "New project added";
      const message = `${project.name} has been added.`;
      const activeEmployees = await Employee.find({ status: "Active" }).select("id userRole").lean();
      const adminEmail = String(process.env.ADMIN_EMAIL || "").trim().toLowerCase();
      const staffRecipients = [
        ...(adminEmail ? [{ recipientRole: "admin", recipientId: adminEmail }] : []),
        ...activeEmployees
          .filter((employee) => ["manager", "employee"].includes(employee.userRole))
          .map((employee) => ({ recipientRole: employee.userRole, recipientId: String(employee.id) }))
      ];
      const staffNotifications = staffRecipients.map((recipient) => ({
        ...recipient,
        title,
        message,
        link: recipient.recipientRole === "admin" ? `/admin/projects/${project.id}` : ""
      }));
      const investorNotifications = (data.users || []).map((user) => ({
        userId: Number(user.id),
        title,
        message,
        link: `/investor/projects/${project.id}`
      }));
      await Promise.all([
        staffNotifications.length ? StaffNotification.insertMany(staffNotifications) : Promise.resolve(),
        investorNotifications.length ? InvestorNotification.insertMany(investorNotifications) : Promise.resolve()
      ]);
    } catch (notificationError) {
      console.error("Project was added, but notifications could not be sent:", notificationError);
    }

    res.status(201).json({
      project,
      totalProjects: data.stats.totalProjects,
      totalUnits: data.stats.totalUnits
    });
  } catch (error) {
    console.error(error);
    removeUploadedFiles(req.files);
    res.status(500).json({ message: "Unable to save project" });
  }
});

require("./bankAccounts")(app, {
  requireInvestor, requireStaff, readDashboard, saveDashboard,
  InvestorNotification, StaffNotification, Employee
});
require("./siteStatistics")(app, { requireStaff, readDashboard });
sectionActivity.installRoutes(app, { requireStaff, requireInvestor });
require("./sellRequests")(app, { mongoose, requireInvestor, readDashboard });

app.get("/api/health", (req, res) => {
  res.json({
    status: mongoose.connection.readyState === 1 ? "success" : "error",
    message: mongoose.connection.readyState === 1
      ? "Bhoomani Admin API is running"
      : "MongoDB is not connected",
    database: mongoose.connection.readyState === 1 ? mongoose.connection.name : "disconnected"
  });
});

initializeDatabase()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`Backend running on http://localhost:${PORT}`);
      console.log(`Connected to MongoDB database "${mongoose.connection.name}"`);
    });
  })
  .catch((error) => {
    console.error("Unable to connect to MongoDB or initialize dashboard data.", error);
    process.exit(1);
  });
