const mongoose = require("mongoose");

const defaults = [
  { key: "years", label: "Years of Excellence", source: "Calendar years since the founding year", baseValue: 11 },
  { key: "assets", label: "Assets Managed", source: "Current value across listed projects, in Crores", baseValue: 500 },
  { key: "investors", label: "Satisfied Investors", source: "Approved investor accounts", baseValue: 2500 },
  { key: "projects", label: "Active Projects", source: "Projects with Active status", baseValue: 25 }
];

const schema = new mongoose.Schema({
  key: { type: String, required: true, unique: true, enum: defaults.map(({ key }) => key) },
  label: { type: String, required: true },
  source: { type: String, required: true },
  baseValue: { type: Number, required: true, min: 0 },
  automation: { type: Boolean, default: false },
  foundingYear: { type: Number, default: 2015 }
}, { collection: "sitestatistics", timestamps: true, versionKey: false });

const SiteStatistic = mongoose.models.SiteStatistic || mongoose.model("SiteStatistic", schema);

const ensureStats = async () => {
  const records = [];
  for (const item of defaults) {
    const record = await SiteStatistic.findOneAndUpdate(
      { key: item.key },
      { $setOnInsert: item },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    ).lean();
    records.push(record);
  }
  return records;
};

const getLiveValues = (data, stats) => {
  const projects = Array.isArray(data.projects) ? data.projects : [];
  const users = Array.isArray(data.users) ? data.users : [];
  return {
    years: Math.max(0, new Date().getFullYear() - stats.years.foundingYear),
    assets: Math.round(projects.reduce((total, project) => total + Math.max(0, Number(project.currentValue) || 0), 0) / 10000000),
    investors: users.filter((user) => String(user.approvalStatus || "").toLowerCase() === "approved").length,
    projects: projects.filter((project) => String(project.status || "").toLowerCase() === "active").length
  };
};

const displayValue = (key, value) => {
  const formatted = Number(value).toLocaleString("en-IN");
  return key === "assets" ? `₹${formatted}Cr+` : `${formatted}+`;
};

const getStatistics = async (readDashboard) => {
  const [records, data] = await Promise.all([ensureStats(), readDashboard()]);
  const byKey = Object.fromEntries(records.map((record) => [record.key, record]));
  const liveValues = getLiveValues(data, byKey);
  return Object.fromEntries(defaults.map(({ key }) => {
    const record = byKey[key];
    const liveSource = liveValues[key];
    const displayedValue = record.automation ? liveSource : record.baseValue;
    return [key, {
      key,
      label: record.label,
      source: record.source,
      baseValue: record.baseValue,
      automation: record.automation,
      foundingYear: record.foundingYear,
      liveSource,
      display: displayValue(key, displayedValue)
    }];
  }));
};

module.exports = (app, { requireStaff, readDashboard }) => {
  app.get("/api/site-stats", async (_req, res) => {
    try {
      return res.json({ stats: await getStatistics(readDashboard) });
    } catch (error) {
      console.error("Unable to load public site statistics:", error);
      return res.status(500).json({ message: "Unable to load website statistics." });
    }
  });

  app.get("/api/admin/site-stats", requireStaff("admin"), async (_req, res) => {
    try {
      return res.json({ stats: await getStatistics(readDashboard) });
    } catch (error) {
      console.error("Unable to load admin site statistics:", error);
      return res.status(500).json({ message: "Unable to load website statistics." });
    }
  });

  app.patch("/api/admin/site-stats/:key", requireStaff("admin"), async (req, res) => {
    const key = req.params.key;
    if (!defaults.some((item) => item.key === key)) {
      return res.status(404).json({ message: "Website statistic not found." });
    }

    const changes = {};
    if (req.body?.automation !== undefined) {
      if (typeof req.body.automation !== "boolean") {
        return res.status(400).json({ message: "Automation must be enabled or disabled." });
      }
      changes.automation = req.body.automation;
    }
    if (req.body?.value !== undefined) {
      const value = Number(req.body.value);
      if (!Number.isFinite(value) || value < 0) {
        return res.status(400).json({ message: "Enter a valid statistic value." });
      }
      changes.baseValue = value;
    }
    if (req.body?.foundingYear !== undefined) {
      const foundingYear = Number(req.body.foundingYear);
      if (key !== "years" || !Number.isInteger(foundingYear) ||
        foundingYear < 1990 || foundingYear > new Date().getFullYear()) {
        return res.status(400).json({ message: "Enter a valid founding year." });
      }
      changes.foundingYear = foundingYear;
    }
    if (Object.keys(changes).length === 0) {
      return res.status(400).json({ message: "No valid statistic changes were provided." });
    }

    try {
      await ensureStats();
      const stat = await SiteStatistic.findOneAndUpdate(
        { key },
        { $set: changes },
        { new: true, runValidators: true }
      ).lean();
      return res.json({ stat });
    } catch (error) {
      console.error("Unable to update site statistic:", error);
      return res.status(500).json({ message: "Unable to update website statistics." });
    }
  });

  app.patch("/api/admin/site-stats-automation", requireStaff("admin"), async (req, res) => {
    if (typeof req.body?.automation !== "boolean") {
      return res.status(400).json({ message: "Automation must be enabled or disabled." });
    }

    try {
      await ensureStats();
      await SiteStatistic.updateMany({}, { $set: { automation: req.body.automation } });
      return res.json({ stats: await getStatistics(readDashboard) });
    } catch (error) {
      console.error("Unable to update site statistics automation:", error);
      return res.status(500).json({ message: "Unable to update automation." });
    }
  });
};
