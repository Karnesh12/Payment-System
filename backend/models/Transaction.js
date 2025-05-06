const mongoose = require("mongoose");

const transactionSchema = new mongoose.Schema(
  {
    customer: { type: String, default: "Guest" }, // Can store name or "Guest"
    items: [
      {
        name: { type: String, required: true },
        price: { type: Number, required: true },
        quantity: { type: Number, required: true },
      }
    ],
    total: { type: Number, required: true },
    discount: { type: Number, default: 0 },
    finalAmount: { type: Number, required: true },
    cashGiven: { type: Number, required: true },
    change: { type: Number, required: true },
    status: { type: String, enum: ["Completed", "Canceled"], default: "Completed" },
  },
  {
    timestamps: true // Automatically adds createdAt and updatedAt
  }
);

module.exports = mongoose.model("Transaction", transactionSchema);
