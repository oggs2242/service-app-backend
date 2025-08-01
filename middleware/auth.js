const jwt = require("jsonwebtoken");
require("dotenv").config();
const User = require("../models/User");
const Operator = require("../models/Operator");

module.exports = async function (req, res, next) {
  const token = req.header("x-auth-token");

  if (!token) {
    return res.status(401).json({ msg: "No token, autorización denegada" });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.user.id).select("-password");
    if (!user) {
      return res
        .status(401)
        .json({ msg: "Invalid token: user not found" });
    }

    req.user = { id: user.id, role: user.role };

    if (user.role === "Operatore") {
      const operator = await Operator.findOne({ user: user.id });
      if (!operator) {
        return res
          .status(404)
          .json({ msg: "Operator profile not found for this user." });
      }
      req.user.operatorId = operator._id;
    }
    next();
  } catch (err) {
    console.error("Authentication middleware error: ", err.message);
    res.status(401).json({ msg: "Invalid token" });
  }
};
