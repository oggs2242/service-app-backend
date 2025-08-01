const express = require("express");
const router = express.Router();
const { check, validationResult } = require("express-validator");
const Ticket = require("../models/Ticket");
const Operator = require("../models/Operator");
const auth = require("../middleware/auth");
const assignOperator = require("../utils/assignOperator");

// @route POST /api/tickets
// @desc Create a new ticket and assign it
// @access Public (accessible by the client without authentication)
router.post(
  "/",
  [
    check("type", "The request type is required").not().isEmpty(),
    check("userEmail", "Please include a valid email").isEmail(),
    check("description", "The description is required").not().isEmpty(),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { type, userEmail, description } = req.body;

    try {
      const assignedOperator = await assignOperator(type);

      if (!assignedOperator) {
        return res.status(404).json({
          msg: "No operators are currently available to assign the ticket.",
        });
      }

      const newTicket = new Ticket({
        type,
        userEmail,
        description,
        assignedTo: assignedOperator._id,
      });

      const ticket = await newTicket.save();
      res.status(201).json(ticket);
    } catch (err) {
      console.error(err.message);
      res.status(500).send("Server Error");
    }
  }
);

// @route GET /api/tickets
// @desc Get all tickets (Admin) or tickets assigned to an operator
// @access Private (requires authentication)
router.get("/", auth, async (req, res) => {
  try {
    let tickets;
    if (req.user.role === "Administrator") {
      tickets = await Ticket.find()
        .populate("assignedTo", "name lastName")
        .sort({ createdAt: -1 });
    } else if (req.user.role === "Operatore") {
      tickets = await Ticket.find({ assignedTo: req.user.operatorId })
        .populate("assignedTo", "name lastName")
        .sort({ createdAt: -1 });
    } else {
      return res.status(403).json({ msg: "Acceso no autorizado" });
    }
    res.json(tickets);
  } catch (err) {
    console.error(err.message);
    res.status(500).send("Server Error");
  }
});

// @route GET /api/tickets/:id
// @desc Get a ticket by ID
// @access Private
router.get("/:id", auth, async (req, res) => {
  try {
    const ticket = await Ticket.findById(req.params.id).populate(
      "assignedTo",
      "name lastName"
    );

    if (!ticket) {
      return res.status(404).json({ msg: "Ticket not found" });
    }

    if (
      req.user.role === "Operatore" &&
      ticket.assignedTo &&
      ticket.assignedTo._id.toString() !== req.user.operatorId._id.toString()
    ) {
      return res
        .status(403)
        .json({ msg: "Not authorized to view this ticket" });
    }

    res.json(ticket);
  } catch (err) {
    console.error(err.message);
    if (err.kind === "ObjectId") {
      return res.status(404).json({ msg: "Ticket not found" });
    }
    res.status(500).send("Server Error");
  }
});

// @route PUT /api/tickets/:id
// @desc Update the status or response of a ticket
// @access Private
router.put(
  "/:id",
  auth,
  [
    check("status", "The status is invalid")
      .optional()
      .isIn(["Aperto", "In Lavorazione", "Chiuso"]),
    check("response", "The response must be a text string")
      .optional()
      .isString(),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { status, response } = req.body;
    try {
      let ticket = await Ticket.findById(req.params.id);
      if (!ticket) {
        return res.status(404).json({ msg: "Ticket not found" });
      }

      if (
        req.user.role === "Operatore" &&
        ticket.assignedTo &&
        ticket.assignedTo._id.toString() !== req.user.operatorId._id.toString()
      ) {
        return res
          .status(403)
          .json({ msg: "Not authorized to update this ticket" });
      }

      if (status) ticket.status = status;
      if (response !== undefined) ticket.response = response;

      await ticket.save();
      res.json(ticket);
    } catch (err) {
      console.error(err.message);
      if (err.kind === "ObjectId") {
        return res.status(404).json({ msg: "Ticket not found" });
      }
      res.status(500).send("Server Error");
    }
  }
);

// @route GET /api/tickets/operator
// @desc Get tickets assigned to the logged-in operator
// @access Private (Operator and Admin)
router.get("/operator", auth, async (req, res) => {
  try {
    const operator = await Operator.findOne({ user: req.user.id });

    if (!operator) {
      return res.status(404).json({ msg: "Operator not found." });
    }

    const tickets = await Ticket.find({
      assignedTo: operator._id,
      status: { $in: ["Aperto", "In Lavorazione"] },
    }).sort({ createdAt: -1 });

    res.json(tickets);
  } catch (err) {
    console.error(err.message);
    res.status(500).send("Server Error");
  }
});

module.exports = router;
