// backend/routes/transaction.js
const express = require("express");
const router = express.Router();
const mongoose = require("mongoose");
const Transaction = require("../models/Transaction");
const Notification = require("../models/Notification");

// Create Transaction (POS Checkout)
router.post("/", async (req, res) => {
  const io = req.app.get("io");
  try {
    const { customer, items, total, discount, finalAmount, cashGiven, change, status } = req.body;
    if (!customer || total == null || cashGiven == null) {
      return res.status(400).json({ error: "Customer, total, and cashGiven are required fields" });
    }

    const saved = await new Transaction({
      customer,
      items,
      total,
      discount: discount || 0,
      finalAmount,
      cashGiven,
      change,
      status: status || "Completed"
    }).save();

    // Emit to real-time clients
    io.emit("transaction-created", saved);

    // In-app notification
    const notif = await Notification.create({
      recipientRole: "payment-manager",
      type: "transaction-created",
      message: `New transaction by ${saved.customer}: $${saved.finalAmount.toFixed(2)}`,
      url: `/transactions/${saved._id}`,
      relatedId: saved._id,
      relatedModel: "Transaction"
    });
    io.emit("notification", notif);

    res.status(201).json({ message: "Transaction saved successfully", transaction: saved });
  } catch (error) {
    console.error("Error saving transaction:", error);
    res.status(500).json({ error: "Error saving transaction", details: error.message });
  }
});

// Get All Transactions (with filtering)
router.get("/", async (req, res) => {
  try {
    const {
      startDate,
      endDate,
      customer,
      status = "All",
      minAmount,
      maxAmount
    } = req.query;

    const query = {};

    // Date range
    if (startDate) {
      const s = new Date(startDate);
      s.setHours(0,0,0,0);
      query.createdAt = { ...query.createdAt, $gte: s };
    }
    if (endDate) {
      const e = new Date(endDate);
      e.setHours(23,59,59,999);
      query.createdAt = { ...query.createdAt, $lte: e };
    }

    // Customer partial match
    if (customer) {
      query.customer = { $regex: customer, $options: "i" };
    }

    // Status filtering
    if (status !== "All") {
      query.status = status;
    }

    // Amount range on finalAmount
    if (minAmount != null) {
      query.finalAmount = { ...query.finalAmount, $gte: parseFloat(minAmount) };
    }
    if (maxAmount != null) {
      query.finalAmount = { ...query.finalAmount, $lte: parseFloat(maxAmount) };
    }

    const transactions = await Transaction.find(query).sort({ createdAt: -1 });
    res.json(transactions);
  } catch (error) {
    console.error("Error fetching transactions:", error);
    res.status(500).json({ error: "Error fetching transactions", details: error.message });
  }
});

// Get a Single Transaction by ID
router.get("/:id", async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: "Invalid transaction ID format" });
    }
    const tx = await Transaction.findById(id);
    if (!tx) return res.status(404).json({ error: "Transaction not found" });
    res.json(tx);
  } catch (error) {
    console.error("Error retrieving transaction:", error);
    res.status(500).json({ error: "Error retrieving transaction", details: error.message });
  }
});

// Update Transaction
router.put("/:id", async (req, res) => {
  const io = req.app.get("io");
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: "Invalid transaction ID format" });
    }
    const updatedTx = await Transaction.findByIdAndUpdate(id, req.body, { new: true });
    if (!updatedTx) return res.status(404).json({ error: "Transaction not found" });

    // Emit update
    io.emit("transaction-updated", updatedTx);

    // Notification for update
    const notif = await Notification.create({
      recipientRole: "payment-manager",
      type: "transaction-updated",
      message: `Transaction ${updatedTx._id} was updated.`,
      url: `/transactions/${updatedTx._id}`,
      relatedId: updatedTx._id,
      relatedModel: "Transaction"
    });
    io.emit("notification", notif);

    res.json({ message: "Transaction updated", updatedTransaction: updatedTx });
  } catch (error) {
    console.error("Error updating transaction:", error);
    res.status(500).json({ error: "Error updating transaction", details: error.message });
  }
});

// Delete (Cancel) Transaction
router.delete("/:id", async (req, res) => {
  const io = req.app.get("io");
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: "Invalid transaction ID format" });
    }
    await Transaction.findByIdAndDelete(id);

    // Emit deletion
    io.emit("transaction-deleted", id);

    // Notification for cancellation
    const notif = await Notification.create({
      recipientRole: "payment-manager",
      type: "transaction-canceled",
      message: `Transaction ${id} was canceled.`,
      url: `/transactions/${id}`,
      relatedId: id,
      relatedModel: "Transaction"
    });
    io.emit("notification", notif);

    res.json({ message: "Transaction canceled successfully" });
  } catch (error) {
    console.error("Error deleting transaction:", error);
    res.status(500).json({ error: "Error deleting transaction", details: error.message });
  }
});

module.exports = router;
