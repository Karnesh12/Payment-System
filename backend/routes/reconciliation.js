const express = require("express");
const router = express.Router();

const Reconciliation = require("../models/Reconciliation");
const Notification   = require("../models/Notification");
const Transaction    = require("../models/Transaction");

// GET today’s reconciliation
router.get("/today", async (req, res) => {
  const todayStart = new Date();
  todayStart.setHours(0,0,0,0);
  const rec = await Reconciliation.findOne({ date: todayStart });
  res.json(rec || null);
});

// POST new reconciliation
router.post("/", async (req, res) => {
  const io = req.app.get("io");
  try {
    const { openingCash, countedCash, processedBy } = req.body;
    const todayStart = new Date(); todayStart.setHours(0,0,0,0);
    const todayEnd   = new Date(); todayEnd.setHours(23,59,59,999);

    // Sum up today’s completed sales
    const salesAgg = await Transaction.aggregate([
      { $match: {
          status: 'Completed',
          createdAt: { $gte: todayStart, $lte: todayEnd }
        }},
      { $group: { _id: null, total: { $sum: '$finalAmount' } } }
    ]);
    const totalSales = (salesAgg[0] && salesAgg[0].total) || 0;
    const variance   = countedCash - (openingCash + totalSales);

    const rec = await new Reconciliation({
      date: todayStart,
      openingCash,
      totalSales,
      countedCash,
      variance,
      processedBy
    }).save();

    // Emit reconciliation complete
    io.emit("reconciliation-complete", rec);

    // Create in-app notification
    const notif = await Notification.create({
      type: "reconciliation-complete",
      message: `Reconciliation done: variance $${variance.toFixed(2)}`,
      url: "/reconciliation/today",
      relatedId: rec._id,
      relatedModel: "Reconciliation"
    });
    io.emit("notification", notif);

    res.status(201).json(rec);
  } catch (error) {
    console.error("Error in reconciliation:", error);
    res.status(500).json({ error: "Error performing reconciliation", details: error.message });
  }
});

module.exports = router;
