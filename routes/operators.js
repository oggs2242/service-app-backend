const express = require("express");
const router = express.Router();
const { check, validationResult } = require("express-validator");
const Operator = require("../models/Operator");
const Ticket = require("../models/Ticket");
const User = require("../models/User");
const auth = require("../middleware/auth");
const bcrypt = require("bcryptjs");

// @route POST /api/operators
// @desc Create a new operator (and their access user)
// @access Private (only Admin)
router.post(
  "/",
  [
    auth,
    [
      check("name", "The name is required").not().isEmpty(),
      check("lastName", "The last name is required").not().isEmpty(),
      check("email", "Please include a valid email").isEmail(),
      check(
        "password",
        "Please enter a password with 6 or more characters"
      ).isLength({ min: 6 }),
      check(
        "manageableRequestTypes",
        "The request types are required and must be an array"
      )
        .isArray()
        .notEmpty(),
      check(
        "availabilityHours.start",
        "The availability start time is required"
      )
        .not()
        .isEmpty(),
      check("availabilityHours.end", "The availability end time is required")
        .not()
        .isEmpty(),
    ],
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    if (req.user.role !== "Administrator") {
      return res.status(403).json({
        msg: "Access denied. Only administrators can create operators.",
      });
    }

    const {
      name,
      lastName,
      email,
      password,
      manageableRequestTypes,
      availabilityHours,
    } = req.body;

    try {
      let user = await User.findOne({ email });
      if (user) {
        return res
          .status(400)
          .json({ msg: "A user with that email already exists." });
      }

      user = new User({
        email,
        password,
        role: "Operatore",
      });

      const salt = await bcrypt.genSalt(10);
      user.password = await bcrypt.hash(password, salt);
      await user.save();

      const operator = new Operator({
        name,
        lastName,
        user: user.id,
        manageableRequestTypes,
        availabilityHours,
      });

      await operator.save();

      res.json({
        msg: "Operator and user created successfully",
        operatorId: operator.id,
        userId: user.id,
      });
    } catch (err) {
      console.error(err.message);
      res.status(500).send("Server Error");
    }
  }
);

// @route GET /api/operators
// @desc Get all operators, including active ticket count
// @access Private (only Admin)
router.get("/", auth, async (req, res) => {
  if (req.user.role !== "Administrator") {
    return res
      .status(403)
      .json({ msg: "Access denied. Only administrators can view operators." });
  }
  try {
    const operators = await Operator.find().populate("user", "email");

    const operatorsWithData = await Promise.all(
      operators.map(async (operator) => {
        const activeTicketsCount = await Ticket.countDocuments({
          assignedTo: operator._id,
          status: { $in: ["Aperto", "In Lavorazione"] },
        });

        return {
          ...operator.toObject(),
          userEmail: operator.user ? operator.user.email : "N/A",
          activeTicketsCount,
        };
      })
    );

    res.json(operatorsWithData);
  } catch (err) {
    console.error(err.message);
    res.status(500).send("Server Error");
  }
});

// @route PUT /api/operators/:id
// @desc Update the details of an existing operator
// @access Private (Admin only)
router.put(
  "/:id",
  [
    auth,
    [
      check("name", "The name is required").not().isEmpty(),
      check("lastName", "The last name is required").not().isEmpty(),
      check(
        "manageableRequestTypes",
        "The request types are required and must be an array"
      )
        .isArray()
        .notEmpty(),
      check(
        "availabilityHours.start",
        "The availability start time is required"
      )
        .not()
        .isEmpty(),
      check("availabilityHours.end", "The availability end time is required")
        .not()
        .isEmpty(),
    ],
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    if (req.user.role !== "Administrator") {
      return res.status(403).json({
        msg: "Access denied. Only administrators can update operators.",
      });
    }

    const { name, lastName, manageableRequestTypes, availabilityHours } =
      req.body;

    const operatorFields = {
      name,
      lastName,
      manageableRequestTypes,
      availabilityHours: {
        start: availabilityHours.start,
        end: availabilityHours.end,
      },
    };

    try {
      let operator = await Operator.findById(req.params.id);

      if (!operator) {
        return res.status(404).json({ msg: "Operator not found" });
      }

      operator = await Operator.findByIdAndUpdate(
        req.params.id,
        { $set: operatorFields },
        { new: true }
      );

      res.json(operator);
    } catch (err) {
      if (err.kind === "ObjectId") {
        return res.status(400).json({ msg: "Invalid operator ID" });
      }
      res.status(500).send("Server Error");
    }
  }
);

module.exports = router;
