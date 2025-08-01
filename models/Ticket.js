const mongoose = require("mongoose");

const TicketSchema = new mongoose.Schema({
  type: {
    type: String,
    required: true,
    enum: ["Installazione", "Configurazione", "Aggiornamento"],
  },
  userEmail: {
    type: String,
    required: true,
    match: /^\S+@\S+\.\S+$/,
  },
  description: {
    type: String,
    required: true,
    maxlength: 1000,
  },
  status: {
    type: String,
    default: "Aperto",
    enum: ["Aperto", "In Lavorazione", "Chiuso"],
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
  assignedTo: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Operator",
    default: null,
  },
  response: {
    type: String,
    default: "",
  },
});

module.exports = mongoose.model("Ticket", TicketSchema);
