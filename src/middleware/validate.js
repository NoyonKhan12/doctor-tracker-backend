const { validationResult } = require("express-validator");
const { ApiError } = require("../utils/ApiError");

const validate = (req, res, next) => {
  const result = validationResult(req);
  if (result.isEmpty()) return next();

  const errors = {};
  for (const issue of result.array()) {
    if (!errors[issue.path]) errors[issue.path] = issue.msg;
  }

  next(ApiError.badRequest("Validation failed", errors));
};

module.exports = validate;
