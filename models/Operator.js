const mongoose = require("mongoose");

const OperatorSchema = mongoose.Schema({
  name: {
    type: String,
    required: true,
  },
  lastName: {
    type: String,
    required: true,
  },
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
    unique: true,
  },
  manageableRequestTypes: [
    {
      type: String,
      enum: ["Installazione", "Configurazione", "Aggiornamento"],
      required: true,
    },
  ],
  availabilityHours: {
    start: {
      type: String,
      required: true,
      match: /^(?:2[0-3]|[01]?[0-9]):(?:[0-5]?[0-9])$/,
    },
    end: {
      type: String,
      required: true,
      match: /^(?:2[0-3]|[01]?[0-9]):(?:[0-5]?[0-9])$/,
    },
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

module.exports = mongoose.model("Operator", OperatorSchema);
