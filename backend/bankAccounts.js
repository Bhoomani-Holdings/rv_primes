const crypto = require("crypto");

module.exports = (app, dependencies) => {
  const { requireInvestor, readDashboard, saveDashboard } = dependencies;

  const normalizeAccount = (account, index = 0) => ({
    id: String(account.id || account._id || crypto.randomUUID()),
    bankName: String(account.bankName || account.bankname || "").trim(),
    accountHolderName: String(account.accountHolderName || account.accountholdername || "").trim(),
    accountNumber: String(account.accountNumber || account.accountnumber || "").trim(),
    ifscCode: String(account.ifscCode || account.ifsccode || "").trim().toUpperCase(),
    bankBranch: String(account.bankBranch || account.branchName || account.bankbranch || "").trim(),
    upiId: String(account.upiId || account.upiid || "").trim(),
    priority: account.priority === "Primary" || account.priority === true || Number(account.priority) === 1
      ? "Primary"
      : index === 0 ? "Primary" : "Secondary"
  });

  app.get("/api/investor/bank-accounts", requireInvestor, async (req, res) => {
    try {
      const data = await readDashboard();
      const user = (data?.users || []).find((item) => Number(item.id) === req.investor.userId);
      if (!user) return res.status(404).json({ message: "Investor not found." });
      const accounts = (Array.isArray(user.bankAccounts) ? user.bankAccounts : []).map(normalizeAccount);
      return res.json({ accounts });
    } catch (error) {
      console.error("Unable to load investor bank accounts:", error);
      return res.status(500).json({ message: "Unable to load bank accounts." });
    }
  });

  app.post("/api/investor/bank-accounts", requireInvestor, async (req, res) => {
    try {
      const data = await readDashboard();
      const user = (data?.users || []).find((item) => Number(item.id) === req.investor.userId);
      if (!user) return res.status(404).json({ message: "Investor not found." });

      const body = req.body || {};
      const account = normalizeAccount(body);
      if (!account.bankName || !account.accountHolderName || !account.accountNumber ||
        !account.ifscCode || !/^[A-Z]{4}0[A-Z0-9]{6}$/.test(account.ifscCode)) {
        return res.status(400).json({ message: "Enter valid bank account details." });
      }

      user.bankAccounts = Array.isArray(user.bankAccounts) ? user.bankAccounts : [];
      if (account.priority === "Primary") {
        user.bankAccounts = user.bankAccounts.map((item) => ({ ...item, priority: "Secondary" }));
      }
      if (user.bankAccounts.length === 0) account.priority = "Primary";
      user.bankAccounts.push(account);
      await saveDashboard(data);
      return res.status(201).json({ account });
    } catch (error) {
      console.error("Unable to add investor bank account:", error);
      return res.status(500).json({ message: "Unable to add bank account." });
    }
  });

  app.patch("/api/investor/bank-accounts/:id", requireInvestor, async (req, res) => {
    try {
      const data = await readDashboard();
      const user = (data?.users || []).find((item) => Number(item.id) === req.investor.userId);
      if (!user) return res.status(404).json({ message: "Investor not found." });
      user.bankAccounts = Array.isArray(user.bankAccounts) ? user.bankAccounts : [];
      const index = user.bankAccounts.findIndex((item) => String(item.id || item._id) === req.params.id);
      if (index === -1) return res.status(404).json({ message: "Bank account not found." });

      const account = normalizeAccount({ ...user.bankAccounts[index], ...req.body }, index);
      if (!account.bankName || !account.accountHolderName || !account.accountNumber ||
        !account.ifscCode || !/^[A-Z]{4}0[A-Z0-9]{6}$/.test(account.ifscCode)) {
        return res.status(400).json({ message: "Enter valid bank account details." });
      }
      user.bankAccounts[index] = account;
      await saveDashboard(data);
      return res.json({ account });
    } catch (error) {
      console.error("Unable to update investor bank account:", error);
      return res.status(500).json({ message: "Unable to update bank account." });
    }
  });

  app.patch("/api/investor/bank-accounts/:id/priority", requireInvestor, async (req, res) => {
    try {
      const data = await readDashboard();
      const user = (data?.users || []).find((item) => Number(item.id) === req.investor.userId);
      if (!user) return res.status(404).json({ message: "Investor not found." });
      user.bankAccounts = Array.isArray(user.bankAccounts) ? user.bankAccounts : [];
      const account = user.bankAccounts.find((item) => String(item.id || item._id) === req.params.id);
      if (!account) return res.status(404).json({ message: "Bank account not found." });

      user.bankAccounts = user.bankAccounts.map((item) => ({
        ...item,
        priority: String(item.id || item._id) === req.params.id ? "Primary" : "Secondary"
      }));
      await saveDashboard(data);
      return res.json({ accounts: user.bankAccounts.map(normalizeAccount) });
    } catch (error) {
      console.error("Unable to update bank priority:", error);
      return res.status(500).json({ message: "Unable to update bank priority." });
    }
  });

  app.delete("/api/investor/bank-accounts/:id", requireInvestor, async (req, res) => {
    try {
      const data = await readDashboard();
      const user = (data?.users || []).find((item) => Number(item.id) === req.investor.userId);
      if (!user) return res.status(404).json({ message: "Investor not found." });
      user.bankAccounts = Array.isArray(user.bankAccounts) ? user.bankAccounts : [];
      const index = user.bankAccounts.findIndex((item) => String(item.id || item._id) === req.params.id);
      if (index === -1) return res.status(404).json({ message: "Bank account not found." });

      const removedPrimary = (user.bankAccounts[index].priority === "Primary");
      user.bankAccounts.splice(index, 1);
      if (removedPrimary && user.bankAccounts.length > 0) user.bankAccounts[0].priority = "Primary";
      await saveDashboard(data);
      return res.json({ accounts: user.bankAccounts.map(normalizeAccount) });
    } catch (error) {
      console.error("Unable to delete investor bank account:", error);
      return res.status(500).json({ message: "Unable to delete bank account." });
    }
  });
};
