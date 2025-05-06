const Transaction = require("../models/Transaction");

// Fetch filtered transactions list
const getReportData = async (req, res) => {
  try {
    let { startDate, endDate, customer } = req.query;
    const query = {};

    if (startDate) {
      const start = new Date(startDate);
      start.setHours(0, 0, 0, 0);
      query.createdAt = { ...query.createdAt, $gte: start };
    }

    if (endDate) {
      const end = new Date(endDate);
      end.setHours(23, 59, 59, 999);
      query.createdAt = { ...query.createdAt, $lte: end };
    }

    if (customer && customer !== "All") {
      query.customer = customer;
    }

    const transactions = await Transaction.find(query).sort({ createdAt: -1 });
    res.json(transactions);
  } catch (error) {
    console.error("Error fetching report data:", error);
    res.status(500).json({ message: "Server Error" });
  }
};

// Fetch summary metrics for KPI cards
const getReportSummary = async (req, res) => {
  try {
    const { startDate, endDate, customer } = req.query;
    const match = {};

    if (startDate) {
      const s = new Date(startDate);
      s.setHours(0, 0, 0, 0);
      match.createdAt = { ...match.createdAt, $gte: s };
    }
    if (endDate) {
      const e = new Date(endDate);
      e.setHours(23, 59, 59, 999);
      match.createdAt = { ...match.createdAt, $lte: e };
    }
    if (customer && customer !== "All") {
      match.customer = customer;
    }

    const agg = await Transaction.aggregate([
      { $match: match },
      { $group: {
          _id: null,
          totalRevenue:   { $sum: "$finalAmount" },
          count:          { $sum: 1 },
          totalDiscounts: { $sum: { $subtract: ["$total", "$finalAmount"] } },
          canceledCount:  { $sum: { $cond: [{ $eq: ["$status", "Canceled"] }, 1, 0] } }
      } }
    ]);

    const summary = agg[0] || {
      totalRevenue: 0,
      count: 0,
      totalDiscounts: 0,
      canceledCount: 0
    };
    summary.avgSale = summary.count > 0 ? (summary.totalRevenue / summary.count) : 0;

    res.json(summary);
  } catch (error) {
    console.error("Error computing report summary:", error);
    res.status(500).json({ message: "Server Error", details: error.message });
  }
};

// Fetch daily revenue trend for chart
const getReportTrend = async (req, res) => {
  try {
    const { startDate, endDate, customer } = req.query;
    const match = {};

    if (startDate) {
      const s = new Date(startDate);
      s.setHours(0, 0, 0, 0);
      match.createdAt = { ...match.createdAt, $gte: s };
    }
    if (endDate) {
      const e = new Date(endDate);
      e.setHours(23, 59, 59, 999);
      match.createdAt = { ...match.createdAt, $lte: e };
    }
    if (customer && customer !== "All") {
      match.customer = customer;
    }

    const trend = await Transaction.aggregate([
      { $match: match },
      { $group: {
          _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
          dailyRevenue: { $sum: "$finalAmount" }
      }},
      { $sort: { _id: 1 } }
    ]);

    res.json(trend.map(d => ({ date: d._id, revenue: d.dailyRevenue })));
  } catch (error) {
    console.error("Error computing report trend:", error);
    res.status(500).json({ message: "Server Error", details: error.message });
  }
};

// Top 5 customers by revenue (and transaction count)
const getTopCustomers = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    const match = {};

    if (startDate) {
      const s = new Date(startDate);
      s.setHours(0, 0, 0, 0);
      match.createdAt = { ...match.createdAt, $gte: s };
    }
    if (endDate) {
      const e = new Date(endDate);
      e.setHours(23, 59, 59, 999);
      match.createdAt = { ...match.createdAt, $lte: e };
    }

    // Only count completed sales
    match.status = "Completed";

    const agg = await Transaction.aggregate([
      { $match: match },
      {
        $group: {
          _id: "$customer",
          revenue: { $sum: "$finalAmount" },
          transactions: { $sum: 1 }
        }
      },
      { $sort: { revenue: -1 } },
      { $limit: 5 }
    ]);

    // shape output
    const top = agg.map(({ _id, revenue, transactions }) => ({
      customer: _id,
      revenue,
      transactions
    }));

    res.json(top);
  } catch (err) {
    console.error("Error fetching top customers:", err);
    res.status(500).json({ message: "Server Error", details: err.message });
  }
};

// Top 5 items by quantity sold
const getTopItems = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    const match = {};

    if (startDate) {
      const s = new Date(startDate);
      s.setHours(0, 0, 0, 0);
      match.createdAt = { ...match.createdAt, $gte: s };
    }
    if (endDate) {
      const e = new Date(endDate);
      e.setHours(23, 59, 59, 999);
      match.createdAt = { ...match.createdAt, $lte: e };
    }

    match.status = "Completed";

    const agg = await Transaction.aggregate([
      { $match: match },
      { $unwind: "$items" },
      {
        $group: {
          _id: "$items.name",
          quantity: { $sum: "$items.quantity" },
          revenue: { $sum: { $multiply: ["$items.price", "$items.quantity"] } }
        }
      },
      { $sort: { quantity: -1 } },
      { $limit: 5 }
    ]);

    const top = agg.map(({ _id, quantity, revenue }) => ({
      item: _id,
      quantity,
      revenue
    }));

    res.json(top);
  } catch (err) {
    console.error("Error fetching top items:", err);
    res.status(500).json({ message: "Server Error", details: err.message });
  }
};


module.exports = {
  getReportData,
  getReportSummary,
  getReportTrend,
  getTopCustomers,
  getTopItems
};
