// Investor bank accounts: max 3 per investor, staff approval, locked primary.
const mongoose = require("mongoose");

const schema = new mongoose.Schema({
  userId: { type: Number, required: true },
  // 1 = primary, 2 = secondary, 3 = third
  priority: { type: Number, required: true, min: 1, max: 3 },
  accountHolderName: { type: String, required: true, trim: true, maxlength: 100 },
  bankName: { type: String, default: "", trim: true, maxlength: 100 },
  branchName: { type: String, default: "", trim: true, maxlength: 100 },
  bankAddress: { type: String, default: "", trim: true, maxlength: 250 },
  accountNumber: { type: String, required: true, trim: true },
  ifscCode: { type: String, required: true, trim: true, uppercase: true },
  status: { type: String, enum: ["Pending", "Approved", "Rejected"], default: "Pending" },
  revision: { type: Number, default: 1 },
  review: { type: mongoose.Schema.Types.Mixed, default: null }
}, { collection: "investorbankaccounts", timestamps: true, versionKey: false });
// One account per slot, so an investor can never have more than three.
schema.index({ userId: 1, priority: 1 }, { unique: true });
const BankAccount = mongoose.model("InvestorBankAccount", schema);

const STAFF_ROLES = ["admin", "manager", "employee"];
const text = (value) => (typeof value === "string" ? value.trim() : "");
// Primary details are fixed once sent; only a rejected one can be corrected.
const isLocked = (account) => account.priority === 1 && account.status !== "Rejected";

const parseInput = (body = {}) => {
  const value = {
    accountHolderName: text(body.accountHolderName),
    bankName: text(body.bankName),
    branchName: text(body.branchName),
    bankAddress: text(body.bankAddress),
    accountNumber: text(body.accountNumber),
    ifscCode: text(body.ifscCode).toUpperCase()
  };
  if (!value.accountHolderName || value.accountHolderName.length > 100) return { error: "Enter the account holder name." };
  if (!value.bankName || value.bankName.length > 100) return { error: "Enter the bank name." };
  if (!value.branchName || value.branchName.length > 100) return { error: "Enter the branch name." };
  if (!value.bankAddress || value.bankAddress.length > 250) return { error: "Enter the bank address." };
  if (!/^\d{9,18}$/.test(value.accountNumber)) return { error: "Account number must be 9 to 18 digits." };
  if (!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(value.ifscCode)) return { error: "Enter a valid IFSC code, for example SBIN0001234." };
  return { value };
};

module.exports = (app, {
  requireInvestor, requireStaff, readDashboard, saveDashboard,
  InvestorNotification, StaffNotification, Employee
}) => {
  const listFor = (userId) => BankAccount.find({ userId }).sort({ priority: 1 }).lean();

  // Keep user.bankDetails (used by the existing admin/KYC screens) equal to the approved primary.
  const syncPrimary = async (userId) => {
    const primary = await BankAccount.findOne({ userId, priority: 1, status: "Approved" }).lean();
    if (!primary) return;
    const data = await readDashboard();
    const user = (data.users || []).find((item) => Number(item.id) === userId);
    if (!user) return;
    user.bankDetails = {
      ...(user.bankDetails || {}),
      accountholdername: primary.accountHolderName,
      bankname: primary.bankName,
      accountnumber: primary.accountNumber,
      ifsccode: primary.ifscCode
    };
    await saveDashboard(data);
  };

  // Move an account to a slot, swapping with whatever is there.
  const moveTo = async (account, priority) => {
    const other = await BankAccount.findOne({ userId: account.userId, priority }).lean();
    const set = (_id, slot) => ({ updateOne: { filter: { _id }, update: { $set: { priority: slot } } } });
    await BankAccount.bulkWrite(other
      ? [set(account._id, 0), set(other._id, account.priority), set(account._id, priority)]
      : [set(account._id, priority)]);
  };

  const notifyStaff = async (investorName) => {
    try {
      const employees = await Employee.find({ status: "Active" }).select("id userRole").lean();
      const recipients = employees.map((item) => ({ recipientRole: item.userRole, recipientId: String(item.id) }));
      const adminEmail = String(process.env.ADMIN_EMAIL || "").trim().toLowerCase();
      if (adminEmail) recipients.push({ recipientRole: "admin", recipientId: adminEmail });
      await StaffNotification.insertMany(recipients.map((recipient) => ({
        ...recipient,
        title: "Bank account approval",
        message: `${investorName} submitted a bank account for approval.`
      })));
    } catch (error) {
      console.error("Bank account saved, but staff notifications failed:", error);
    }
  };

  const handle = (fn) => async (req, res) => {
    try {
      await fn(req, res);
    } catch (error) {
      if (error.code === 11000) return res.status(409).json({ message: "Accounts changed. Refresh and try again." });
      if (error.name === "CastError") return res.status(404).json({ message: "Bank account not found." });
      console.error(error);
      return res.status(500).json({ message: "Unable to process the bank account request." });
    }
  };

  app.get("/api/investor/bank-accounts", requireInvestor, handle(async (req, res) => {
    const { userId, user } = req.investor;
    let accounts = await listFor(userId);
    // First visit: bring in the account given at registration.
    const old = user.bankDetails;
    if (!accounts.length && old?.accountnumber && old?.ifsccode) {
      try {
        await BankAccount.create({
          userId,
          priority: 1,
          accountHolderName: old.accountholdername || user.fullName,
          bankName: old.bankname || "",
          accountNumber: old.accountnumber,
          ifscCode: old.ifsccode,
          status: user.kycStatus === "Approved" ? "Approved" : "Pending"
        });
      } catch (error) {
        if (error.code !== 11000) throw error;
      }
      accounts = await listFor(userId);
    }
    res.json(accounts);
  }));

  app.post("/api/investor/bank-accounts", requireInvestor, handle(async (req, res) => {
    const { userId, user } = req.investor;
    const { value, error } = parseInput(req.body);
    if (error) return res.status(400).json({ message: error });
    const accounts = await listFor(userId);
    if (accounts.length >= 3) return res.status(400).json({ message: "You can add a maximum of 3 bank accounts." });
    if (accounts.some((item) => item.accountNumber === value.accountNumber)) {
      return res.status(409).json({ message: "This account number is already added." });
    }
    const used = (slot) => accounts.some((item) => item.priority === slot);
    const priority = req.body?.priority === undefined
      ? [1, 2, 3].find((slot) => !used(slot))
      : Number(req.body.priority);
    if (![1, 2, 3].includes(priority) || used(priority)) return res.status(400).json({ message: "Choose a free account type." });
    if (priority !== 1 && !used(1)) return res.status(400).json({ message: "Add the primary account first." });
    await BankAccount.create({ ...value, userId, priority });
    await notifyStaff(user.fullName || "An investor");
    res.status(201).json(await listFor(userId));
  }));

  app.patch("/api/investor/bank-accounts/:id", requireInvestor, handle(async (req, res) => {
    const { userId, user } = req.investor;
    const account = await BankAccount.findOne({ _id: req.params.id, userId }).lean();
    if (!account) return res.status(404).json({ message: "Bank account not found." });
    // A locked primary from registration has no branch or address: those blanks can be filled once.
    const fillOnly = isLocked(account) && (!account.branchName || !account.bankAddress);
    if (isLocked(account) && !fillOnly) return res.status(403).json({ message: "The primary account cannot be edited." });
    const { value, error } = parseInput(fillOnly ? {
      ...account,
      branchName: account.branchName || req.body?.branchName,
      bankAddress: account.bankAddress || req.body?.bankAddress
    } : req.body);
    if (error) return res.status(400).json({ message: error });
    const accounts = await listFor(userId);
    if (accounts.some((item) => String(item._id) !== String(account._id) && item.accountNumber === value.accountNumber)) {
      return res.status(409).json({ message: "This account number is already added." });
    }
    // Any edit needs a fresh approval.
    await BankAccount.updateOne(
      { _id: account._id },
      { $set: { ...value, status: "Pending", review: null }, $inc: { revision: 1 } }
    );
    await notifyStaff(user.fullName || "An investor");
    res.json(await listFor(userId));
  }));

  app.patch("/api/investor/bank-accounts/:id/priority", requireInvestor, handle(async (req, res) => {
    const { userId } = req.investor;
    const priority = Number(req.body?.priority);
    if (![1, 2, 3].includes(priority)) return res.status(400).json({ message: "Invalid priority." });
    const account = await BankAccount.findOne({ _id: req.params.id, userId }).lean();
    if (!account) return res.status(404).json({ message: "Bank account not found." });
    // The primary moves only by choosing another approved account as primary (the two swap places).
    if (account.priority === 1) {
      return res.status(403).json({ message: "To change the primary, make another approved account primary." });
    }
    if (priority === 1 && account.status !== "Approved") {
      return res.status(400).json({ message: "Only an approved account can be primary." });
    }
    if (account.priority !== priority) {
      await moveTo(account, priority);
      await syncPrimary(userId);
    }
    res.json(await listFor(userId));
  }));

  app.delete("/api/investor/bank-accounts/:id", requireInvestor, handle(async (req, res) => {
    const { userId } = req.investor;
    const account = await BankAccount.findOne({ _id: req.params.id, userId }).lean();
    if (!account) return res.status(404).json({ message: "Bank account not found." });
    if (isLocked(account)) return res.status(403).json({ message: "The primary account cannot be deleted." });
    await BankAccount.deleteOne({ _id: account._id });
    res.json(await listFor(userId));
  }));

  app.get("/api/staff/bank-accounts", requireStaff(...STAFF_ROLES), handle(async (req, res) => {
    const status = ["Pending", "Approved", "Rejected"].includes(req.query.status) ? req.query.status : "Pending";
    const accounts = await BankAccount.find({ status }).sort({ updatedAt: -1 }).lean();
    const data = await readDashboard();
    const users = new Map((data.users || []).map((user) => [Number(user.id), user]));
    res.json(accounts.map((account) => ({
      ...account,
      investorName: users.get(account.userId)?.fullName || "Unknown",
      investorId: users.get(account.userId)?.investorId || ""
    })));
  }));

  // All bank accounts of one investor, for the staff user-details page.
  app.get("/api/staff/users/:id/bank-accounts", requireStaff(...STAFF_ROLES), handle(async (req, res) => {
    const userId = Number(req.params.id);
    if (!Number.isInteger(userId)) return res.status(400).json({ message: "Invalid user." });
    const accounts = await listFor(userId);
    if (accounts.length) return res.json(accounts);
    // Not opened the profile yet: show the account given at registration.
    const data = await readDashboard();
    const user = (data.users || []).find((item) => Number(item.id) === userId);
    const old = user?.bankDetails;
    if (!old?.accountnumber) return res.json([]);
    res.json([{
      priority: 1,
      accountHolderName: old.accountholdername || user.fullName,
      bankName: old.bankname || "",
      branchName: "",
      bankAddress: "",
      accountNumber: old.accountnumber,
      ifscCode: old.ifsccode || "",
      status: user.kycStatus === "Approved" ? "Approved" : "Pending",
      review: null
    }]);
  }));

  app.patch("/api/staff/bank-accounts/:id", requireStaff(...STAFF_ROLES), handle(async (req, res) => {
    const status = req.body?.status;
    if (!["Approved", "Rejected"].includes(status)) return res.status(400).json({ message: "Invalid status." });
    const reason = text(req.body?.reason).slice(0, 300);
    // revision check: staff can only approve the exact details they were shown.
    const account = await BankAccount.findOneAndUpdate(
      { _id: req.params.id, status: "Pending", revision: Number(req.body?.revision) },
      { $set: { status, review: {
        role: req.staff.userRole,
        name: req.staff.userRole === "admin" ? "Admin" : req.staff.fullName,
        reason: status === "Rejected" ? reason : "",
        at: new Date()
      } } },
      { returnDocument: "after" }
    ).lean();
    if (!account) return res.status(409).json({ message: "This request was changed or already reviewed. Refresh the list." });

    if (status === "Approved") {
      // If the primary slot is empty, this one becomes primary.
      const hasPrimary = await BankAccount.exists({ userId: account.userId, priority: 1 });
      if (!hasPrimary && account.priority !== 1) await moveTo(account, 1);
      await syncPrimary(account.userId);
    }
    try {
      await InvestorNotification.create({
        userId: account.userId,
        title: `Bank account ${status.toLowerCase()}`,
        message: `Your account ending ${account.accountNumber.slice(-4)} was ${status.toLowerCase()}.${reason && status === "Rejected" ? ` Reason: ${reason}` : ""}`
      });
    } catch (error) {
      console.error("Review saved, but investor notification failed:", error);
    }
    res.json({ success: true });
  }));
};
