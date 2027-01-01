// Section activity feeds both per-element badges and individual admin notifications.
// Users are tracked separately.

const escapeRegex = (value) => String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

module.exports = function createSectionActivity({ mongoose, readDashboard }) {
  const schema = new mongoose.Schema({
    recipientType: { type: String, enum: ["admin", "investor"], required: true },
    recipientKey: { type: String, required: true, trim: true, maxlength: 60 },
    section: { type: String, required: true, trim: true, maxlength: 80 },
    title: { type: String, required: true, trim: true, maxlength: 160 },
    message: { type: String, required: true, trim: true, maxlength: 500 },
    link: { type: String, default: "", maxlength: 300 },
    readAt: { type: Date, default: null }
  }, { collection: "sectionactivities", timestamps: true, versionKey: false });
  schema.index({ recipientType: 1, recipientKey: 1, section: 1, readAt: 1 });
  const SectionActivity = mongoose.models.SectionActivity || mongoose.model("SectionActivity", schema);

  const adminSectionLinks = {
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
  const forAdmin = (section, title, message, link = adminSectionLinks[section] || "/admin") => ({
    recipientType: "admin", recipientKey: "admin", section, title, message, link
  });
  const forInvestor = (userId, section, title, message) => ({
    recipientType: "investor", recipientKey: String(userId), section, title, message
  });

  const record = async (items) => {
    const rows = items.filter((item) => item && item.recipientKey && item.recipientKey !== "undefined");
    if (!rows.length) return;
    try {
      await SectionActivity.insertMany(rows);
    } catch (error) {
      console.error("Unable to record section activity:", error);
    }
  };

  const countsFor = async (recipientType, recipientKey) => {
    const rows = await SectionActivity.aggregate([
      { $match: { recipientType, recipientKey, readAt: null } },
      { $group: { _id: "$section", count: { $sum: 1 } } }
    ]);
    return Object.fromEntries(rows.map((row) => [row._id, row.count]));
  };

  const markRead = (recipientType, recipientKey, section) =>
    SectionActivity.updateMany(
      { recipientType, recipientKey, section, readAt: null },
      { $set: { readAt: new Date() } }
    );

  const parsePath = (req) => req.path || "";
  const matchId = (path, pattern) => {
    const match = pattern.exec(path);
    return match ? match[1] : null;
  };

  const holdersOf = async (projectName) => {
    const InvestorHolding = mongoose.models.InvestorHolding;
    if (!InvestorHolding) return [];
    const holdings = await InvestorHolding.find({
      projectName: { $regex: `^${escapeRegex(String(projectName).trim())}$`, $options: "i" }
    }).select("userId").lean();
    return [...new Set(holdings.map((holding) => holding.userId))];
  };

  const paymentRecords = (userId, body, source) => {
    const projectName = String(body?.projectName || "").trim() || "a project";
    const units = Number(body?.units) || 0;
    const amount = Number(body?.investedAmount ?? body?.amount) || 0;
    const amountText = amount ? `₹${amount.toLocaleString("en-IN")}` : "A payment";
    return [
      forAdmin("Transactions", "Payment recorded", `${amountText} recorded for ${projectName}${source ? ` (${source})` : ""}.`),
      forAdmin("Reports", "New investment recorded", `${units || "New"} unit(s) in ${projectName} added to the reports.`),
      forInvestor(userId, "Wallet", "Payment recorded", `${amountText} was recorded for ${projectName}.`),
      forInvestor(userId, "Transactions", "New transaction", `${amountText} for ${projectName} is now in your transactions.`),
      forInvestor(userId, "My Investments", "Investment updated", `${units || "New"} unit(s) in ${projectName} are now in your portfolio.`)
    ];
  };

  // Rules: which request feeds which element. `prepare` runs before the request (to keep a
  // "before" copy), `map` runs after a successful response and returns the entries to record.
  const rules = [
    {
      method: "POST", path: /^\/api\/projects$/,
      map: (req, body) => [forAdmin("Projects", "New project added", `${body?.project?.name || "A project"} has been added.`)]
    },
    {
      method: "PATCH", path: /^\/api\/projects\/[^/]+$/,
      prepare: async (req) => {
        const id = matchId(parsePath(req), /^\/api\/projects\/([^/]+)$/);
        const data = await readDashboard();
        const project = (data?.projects || []).find((item) => String(item.id) === String(id));
        return project ? { ...project } : null;
      },
      map: async (req, body, before) => {
        const after = body?.project;
        if (!after || !before) return [];
        const changed = (keys) => keys.some((key) => String(before[key] ?? "") !== String(after[key] ?? ""));
        const out = [];
        const name = after.name || before.name || "A project";
        if (changed(["name", "status", "description", "category", "location", "city", "address", "projectType", "expectedROI", "tenure", "totalLandArea", "landAreaUnit"])) {
          out.push(forAdmin("Projects", "Project updated", `${name} details were updated.`));
        }
        if (changed(["initialValue", "currentValue", "pricePerUnit"])) {
          out.push(forAdmin("Pricing Management", "Pricing updated", `${name}: pricing was changed.`));
        }
        if (changed(["totalUnits", "soldUnits", "availableUnits"])) {
          out.push(forAdmin("Units", "Units updated", `${name}: unit availability changed.`));
        }
        if (changed(["initialValue", "currentValue"])) {
          for (const userId of await holdersOf(before.name)) {
            out.push(forInvestor(userId, "My Investments", "Valuation updated", `${name} valuation changed; your holding was revalued.`));
            out.push(forInvestor(userId, "Earnings", "Appreciation updated", `Your appreciation on ${name} has changed.`));
          }
        }
        return out;
      }
    },
    {
      method: "POST", path: /^\/api\/employees$/,
      map: () => [forAdmin("Employees", "New employee added", "A new employee account was created.")]
    },
    {
      method: "PATCH", path: /^\/api\/employees\/[^/]+$/,
      map: () => [forAdmin("Employees", "Employee updated", "An employee's details were updated.")]
    },
    {
      method: "POST", path: /^\/api\/careers$/,
      map: (req, body) => [forAdmin("Careers", "New career posted", `${body?.title || "A new position"} has been posted.`)]
    },
    {
      method: "POST", path: /^\/api\/careers\/[^/]+\/applications$/,
      map: () => [forAdmin("Careers", "New application", "A new career application was received.")]
    },
    {
      method: "PATCH", path: /^\/api\/users\/kyc$/,
      map: (req, body) => [
        forAdmin("KYC Approvals", "KYC submitted", `${body?.fullName || "An investor"} submitted KYC details.`),
        ...(body?.id ? [forInvestor(body.id, "Documents", "KYC submitted", "Your KYC documents were submitted for review.")] : [])
      ]
    },
    {
      method: "PATCH", path: /^\/api\/users\/[^/]+\/kyc-status$/,
      map: (req, body) => body?.id
        ? [forInvestor(body.id, "Documents", "KYC decision", `Your KYC status is now ${body.kycStatus || "updated"}.`)]
        : []
    },
    {
      method: "PATCH", path: /^\/api\/users\/[^/]+\/status$/,
      map: (req, body) => body?.id
        ? [forInvestor(body.id, "Profile", "Basic details decision", `Your basic details are ${String(body.approvalStatus || "updated").toLowerCase()}.`)]
        : []
    },
    {
      method: "POST", path: /^\/api\/admin\/whatsapp-configurations$/,
      map: () => [forAdmin("Configurations", "Configuration saved", "A WhatsApp configuration was saved.")]
    },
    {
      method: "PUT", path: /^\/api\/admin\/home-media\/[^/]+$/,
      map: () => [forAdmin("Home Configurations", "Homepage media updated", "A homepage media slot was updated.")]
    },
    {
      method: "DELETE", path: /^\/api\/admin\/home-media\/[^/]+$/,
      map: () => [forAdmin("Home Configurations", "Homepage media removed", "A homepage media slot was removed.")]
    },
    {
      method: "PATCH", path: /^\/api\/admin\/site-stats(\/[^/]+|-automation)$/,
      map: () => [forAdmin("Site Statistics", "Statistics updated", "Homepage statistics were changed.")]
    },
    {
      method: "POST", path: /^\/api\/admin\/investors\/[^/]+\/process-payment$/,
      map: (req, body) => {
        const userId = matchId(parsePath(req), /^\/api\/admin\/investors\/([^/]+)\/process-payment$/);
        return userId ? paymentRecords(userId, body, "staff recorded") : [];
      }
    },
    {
      method: "POST", path: /^\/api\/investor\/process-payment$/,
      map: (req, body) => req.investor?.userId ? paymentRecords(req.investor.userId, body, "online") : []
    },
    {
      method: "POST", path: /^\/api\/investor\/razorpay\/verify$/,
      map: (req, body) => req.investor?.userId ? paymentRecords(req.investor.userId, body, "online") : []
    },
    {
      method: "POST", path: /^\/api\/staff\/support\/[^/]+\/messages$/,
      map: async (req) => {
        const ticketId = matchId(parsePath(req), /^\/api\/staff\/support\/([^/]+)\/messages$/);
        const Ticket = mongoose.models.InvestorSupportTicket;
        const ticket = ticketId && Ticket ? await Ticket.findById(ticketId).select("userId").lean() : null;
        return ticket ? [forInvestor(ticket.userId, "Support", "New reply", "Our team replied to your support request.")] : [];
      }
    },
    {
      method: "PATCH", path: /^\/api\/staff\/support\/[^/]+\/status$/,
      map: async (req, body) => {
        const ticketId = matchId(parsePath(req), /^\/api\/staff\/support\/([^/]+)\/status$/);
        const Ticket = mongoose.models.InvestorSupportTicket;
        const ticket = ticketId && Ticket ? await Ticket.findById(ticketId).select("userId").lean() : null;
        return ticket
          ? [forInvestor(ticket.userId, "Support", "Request status changed", `Your request is now ${body?.status || "updated"}.`)]
          : [];
      }
    },
    {
      method: "POST", path: /^\/api\/investor\/sell-requests$/,
      map: (req, body) => [forAdmin("Transactions", "Sell request received",
        `${body?.request?.projectName || "A project"}: ${body?.request?.units || ""} unit(s) offered for sale.`)]
    },
    {
      method: "POST", path: /^\/api\/investor\/support$/,
      map: (req, body) => {
        const ticket = body?.ticket;
        if (!ticket?._id) return [];
        const investorName = req.investor?.user?.fullName || "An investor";
        return [forAdmin(
          "Support",
          "New support request",
          `${investorName} submitted a support request: ${ticket.subject || "Support request"}.`,
          `/admin/support?requestId=${encodeURIComponent(String(ticket._id))}`
        )];
      }
    },
    {
      method: "POST", path: /^\/api\/investor\/profile-picture$/,
      map: (req) => req.investor?.userId ? [forInvestor(req.investor.userId, "Profile", "Profile photo updated", "Your profile photo was changed.")] : []
    },
    {
      method: "POST", path: /^\/api\/investor\/change-password$/,
      map: (req) => req.investor?.userId ? [forInvestor(req.investor.userId, "Profile", "Password changed", "Your password was changed.")] : []
    },
    {
      method: "POST", path: /^\/api\/investor\/bank-accounts$/,
      map: (req) => [forAdmin("Bank Approvals", "New bank account", `${req.investor?.user?.fullName || "An investor"} added a bank account for review.`)]
    },
    {
      method: "PATCH", path: /^\/api\/staff\/bank-accounts\/[^/]+$/,
      map: async (req, body) => {
        const accountId = matchId(parsePath(req), /^\/api\/staff\/bank-accounts\/([^/]+)$/);
        const Account = mongoose.models.InvestorBankAccount;
        const account = accountId && Account ? await Account.findById(accountId).select("userId").lean() : null;
        return account
          ? [forInvestor(account.userId, "Profile", "Bank account decision", `Your bank account was ${String(body?.status || "reviewed").toLowerCase()}.`)]
          : [];
      }
    }
  ];

  // Records activity after a successful response. Failures never affect the request.
  const track = (req, res, next) => {
    const rule = rules.find((item) => item.method === req.method && item.path.test(req.path));
    if (!rule) return next();

    let before = null;
    const prepared = rule.prepare
      ? rule.prepare(req).then((value) => { before = value; }).catch(() => {})
      : Promise.resolve();

    let responseBody;
    const originalJson = res.json.bind(res);
    res.json = (payload) => {
      responseBody = payload;
      return originalJson(payload);
    };

    res.on("finish", () => {
      if (res.statusCode < 200 || res.statusCode >= 300) return;
      prepared
        .then(() => rule.map(req, responseBody, before))
        .then(record)
        .catch((error) => console.error("Section activity skipped:", error));
    });
    return next();
  };

  const installRoutes = (app, { requireStaff, requireInvestor }) => {
    app.get("/api/section-activity/admin", requireStaff("admin"), async (req, res) => {
      try {
        return res.json({ counts: await countsFor("admin", "admin") });
      } catch (error) {
        console.error(error);
        return res.status(500).json({ message: "Unable to load section activity." });
      }
    });

    app.patch("/api/section-activity/admin/:section/read", requireStaff("admin"), async (req, res) => {
      try {
        await markRead("admin", "admin", req.params.section);
        return res.json({ counts: await countsFor("admin", "admin") });
      } catch (error) {
        console.error(error);
        return res.status(500).json({ message: "Unable to update section activity." });
      }
    });

    app.get("/api/investor/section-activity", requireInvestor, async (req, res) => {
      try {
        return res.json({ counts: await countsFor("investor", String(req.investor.userId)) });
      } catch (error) {
        console.error(error);
        return res.status(500).json({ message: "Unable to load section activity." });
      }
    });

    app.patch("/api/investor/section-activity/:section/read", requireInvestor, async (req, res) => {
      try {
        const key = String(req.investor.userId);
        await markRead("investor", key, req.params.section);
        return res.json({ counts: await countsFor("investor", key) });
      } catch (error) {
        console.error(error);
        return res.status(500).json({ message: "Unable to update section activity." });
      }
    });
  };

  return { track, installRoutes, record, SectionActivity };
};
