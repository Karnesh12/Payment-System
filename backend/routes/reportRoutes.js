const express = require("express");
const { getReportData, getReportSummary, getReportTrend, getTopCustomers, getTopItems } = require("../controllers/reportController");
const router = express.Router();

// Route to fetch filtered transactions list
router.get("/", getReportData);

// Route to fetch summary metrics for KPI cards
router.get("/summary", getReportSummary);

// Route to fetch daily revenue trend data for chart
router.get("/trend", getReportTrend);

// **new** top 5 customers
router.get("/top-customers", getTopCustomers);

// **new** top 5 items
router.get("/top-items", getTopItems);

module.exports = router;
