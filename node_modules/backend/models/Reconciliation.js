const mongoose = require('mongoose');

const reconciliationSchema = new mongoose.Schema({
  // The business day, normalized to midnight
  date: {
    type: Date,
    default: () => {
      const d = new Date();
      d.setHours(0,0,0,0);
      return d;
    },
    required: true
  },
  openingCash:   { type: Number, required: true, min: 0 },
  totalSales:    { type: Number, required: true, min: 0 },
  countedCash:   { type: Number, required: true, min: 0 },
  variance:      { type: Number, required: true },      // countedCash – (openingCash + totalSales)
  processedBy:   { type: String, required: true },
}, {
  timestamps: true  // adds createdAt, updatedAt
});

module.exports = mongoose.model('Reconciliation', reconciliationSchema);
