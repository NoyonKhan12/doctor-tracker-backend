const mongoose = require("mongoose");
const { ApiError } = require("../utils/ApiError");

const errorHandler = (err, req, res, next) => {
  let error = err;

  if (err instanceof mongoose.Error.ValidationError) {
    const errors = Object.fromEntries(
      Object.entries(err.errors).map(([field, e]) => [field, e.message])
    );
    error = ApiError.badRequest("Validation failed", errors);
  } else if (err instanceof mongoose.Error.CastError) {
    error = ApiError.badRequest(`Invalid value for ${err.path}`);
  } else if (err.code === 11000) {
    const field = Object.keys(err.keyValue || {})[0] || "field";
    error = ApiError.conflict(`Duplicate value for ${field}`);
  }

  const statusCode = error.statusCode || 500;
  const isOperational = error.isOperational || false;

  if (!isOperational && process.env.NODE_ENV !== "test") {
    console.error("[unhandled error]", err);
  }

  res.status(statusCode).json({
    message: isOperational ? error.message : "Internal server error",
    ...(error.errors ? { errors: error.errors } : {}),
    ...(process.env.NODE_ENV !== "production" && !isOperational
      ? { stack: err.stack }
      : {}),
  });
};

module.exports = errorHandler;
