const jwt = require("jsonwebtoken");
const { ApiError, asyncHandler } = require("../utils/ApiError");

const auth = asyncHandler(async (req, res, next) => {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) {
    throw ApiError.unauthorized("Authentication required");
  }

  let decoded;
  try {
    decoded = jwt.verify(header.split(" ")[1], process.env.JWT_SECRET);
  } catch {
    throw ApiError.unauthorized("Invalid or expired token");
  }

  req.user = { id: decoded.id, email: decoded.email, role: decoded.role };
  next();
});

const admin = (req, res, next) => {
  if (req.user && req.user.role === "admin") return next();
  next(ApiError.forbidden("Admin privileges required for this action"));
};

module.exports = { auth, admin };
