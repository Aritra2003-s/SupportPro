/**
 * Ticket ID Generator
 * Generates sequential ticket IDs in the format TKT-00001.
 * Uses a dedicated Counter collection for atomic increments.
 */

const mongoose = require('mongoose');

// Counter schema — stores the last-used sequence number per entity
const counterSchema = new mongoose.Schema({
  _id: { type: String, required: true }, // e.g. "ticket"
  seq: { type: Number, default: 0 },
});

const Counter = mongoose.model('Counter', counterSchema);

/**
 * Generate the next sequential ticket ID.
 * @returns {Promise<string>} Ticket ID like "TKT-00001"
 */
const generateTicketId = async () => {
  const counter = await Counter.findByIdAndUpdate(
    'ticket',
    { $inc: { seq: 1 } },
    { new: true, upsert: true }
  );

  const padded = String(counter.seq).padStart(5, '0');
  return `TKT-${padded}`;
};

module.exports = generateTicketId;
