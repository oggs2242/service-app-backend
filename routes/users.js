const express = require("express");
const router = express.Router();
const { check, validationResult } = require("express-validator");
const bcrypt = require("bcryptjs");
const auth = require("../middleware/auth");
const User = require("../models/User");

// @route PUT /api/users/reset-password/:id
// @desc Allow an Admin to reset a user's password
// @access Private (Admin only)
router.put(
  "/reset-password/:id",
  [
    auth,
    [
      check(
        "password",
        "The new password must have 6 or more characters"
      ).isLength({ min: 6 }),
    ],
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    if (req.user.role !== "Administrator") {
      return res
        .status(403)
        .json({ msg: "Access denied. Administrators only." });
    }

    const { password } = req.body;

    try {
      let user = await User.findById(req.params.id);

      if (!user) {
        return res.status(404).json({ msg: "User not found" });
      }

      const salt = await bcrypt.genSalt(10);
      user.password = await bcrypt.hash(password, salt);

      await user.save();

      res.json({ msg: "Password updated successfully" });
    } catch (err) {
      console.error(err.message);
      if (err.kind === "ObjectId") {
        return res.status(400).json({ msg: "Invalid user ID" });
      }
      res.status(500).send("Server Error");
    }
  }
);

module.exports = router;
