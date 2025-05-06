const mongoose = require("mongoose");

const notificationSchema = new mongoose.Schema({
  recipientRole: { type: String, default: "payment-manager" },
  type: {
    type: String,
    enum: [
      "transaction-created",
      "transaction-updated",
      "transaction-canceled",
      "reconciliation-complete"
    ],
    required: true
  },
  message:   { type: String, required: true },
  url:       { type: String, default: "" },
  relatedId: { type: mongoose.Schema.Types.ObjectId, refPath: "relatedModel" },
  relatedModel: { type: String, enum: ["Transaction","Reconciliation"] },
  isRead:    { type: Boolean, default: false }
}, {
  timestamps: true
});

module.exports = mongoose.model("Notification", notificationSchema);
