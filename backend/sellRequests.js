// Investor sell requests. An investor who holds units in a project can ask to sell some of them.
// The request is stored as Pending for the admin. No money moves here.

const escapeRegex = (value) => String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// A project can be sold from only when it has units and is not a lease-type project.
const isSellableProject = (project) =>
  Number(project?.totalUnits) > 0 && String(project?.projectType || "").trim().toLowerCase() !== "leasing";

const unitPriceOf = (project) =>
  Number(project?.totalUnits) > 0 ? Math.round(Number(project.currentValue || 0) / Number(project.totalUnits)) : 0;

module.exports = function installSellRequests(app, { mongoose, requireInvestor, readDashboard }) {
  const schema = new mongoose.Schema({
    userId: { type: Number, required: true, index: true },
    projectId: { type: String, required: true, index: true },
    projectName: { type: String, required: true, trim: true, maxlength: 160 },
    units: { type: Number, required: true, min: 1 },
    unitPrice: { type: Number, required: true, min: 0 },
    estimatedAmount: { type: Number, required: true, min: 0 },
    status: { type: String, enum: ["Pending", "Approved", "Rejected"], default: "Pending" },
    requestedAt: { type: Date, default: Date.now }
  }, { collection: "investorsellrequests", timestamps: true, versionKey: false });
  schema.index({ userId: 1, projectId: 1, status: 1 });
  const SellRequest = mongoose.models.InvestorSellRequest || mongoose.model("InvestorSellRequest", schema);

  const ownedUnits = async (userId, projectName) => {
    const holdings = await mongoose.models.InvestorHolding.find({
      userId,
      status: { $ne: "Closed" },
      projectName: { $regex: `^${escapeRegex(String(projectName).trim())}$`, $options: "i" }
    }).select("units").lean();
    return holdings.reduce((total, holding) => total + Number(holding.units || 0), 0);
  };

  app.get("/api/investor/sell-requests", requireInvestor, async (req, res) => {
    try {
      const requests = await SellRequest.find({ userId: req.investor.userId }).sort({ requestedAt: -1 }).lean();
      return res.json({ requests: requests.map(({ _id, __v, ...rest }) => ({ id: String(_id), ...rest })) });
    } catch (error) {
      console.error("Unable to load sell requests:", error);
      return res.status(500).json({ message: "Unable to load sell requests." });
    }
  });

  app.post("/api/investor/sell-requests", requireInvestor, async (req, res) => {
    try {
      const projectId = String(req.body?.projectId ?? "").trim();
      const units = Number(req.body?.units);
      if (!projectId) return res.status(400).json({ message: "Choose a project to sell from." });
      if (!Number.isInteger(units) || units < 1) return res.status(400).json({ message: "Enter a whole number of units to sell." });

      const data = await readDashboard();
      const project = (data?.projects || []).find((item) => String(item.id) === projectId);
      if (!project) return res.status(404).json({ message: "Project not found." });
      if (!isSellableProject(project)) return res.status(400).json({ message: "Selling is not available for this project." });

      const owned = await ownedUnits(req.investor.userId, project.name);
      if (owned < 1) return res.status(403).json({ message: "You do not hold units in this project." });
      if (units > owned) return res.status(400).json({ message: `You can sell up to ${owned} unit${owned === 1 ? "" : "s"} in this project.` });

      const pending = await SellRequest.exists({ userId: req.investor.userId, projectId, status: "Pending" });
      if (pending) return res.status(409).json({ message: "You already have a sell request pending for this project." });

      const unitPrice = unitPriceOf(project);
      const request = await SellRequest.create({
        userId: req.investor.userId,
        projectId,
        projectName: project.name,
        units,
        unitPrice,
        estimatedAmount: units * unitPrice
      });
      return res.status(201).json({
        request: { id: String(request._id), projectId, projectName: project.name, units, unitPrice,
          estimatedAmount: request.estimatedAmount, status: request.status, requestedAt: request.requestedAt }
      });
    } catch (error) {
      console.error("Unable to create sell request:", error);
      return res.status(500).json({ message: "Unable to send your sell request. Please try again." });
    }
  });
};
