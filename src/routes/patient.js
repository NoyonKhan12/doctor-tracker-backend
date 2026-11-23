const express = require("express");
const { body, param, query } = require("express-validator");
const { auth, admin } = require("../middleware/auth");
const validate = require("../middleware/validate");
const {
  createPatient,
  getPatients,
  getPatientById,
  updatePatient,
  deletePatient,
} = require("../controllers/patientController");

const router = express.Router();

const idParam = param("id").isMongoId().withMessage("Invalid patient id");

router.get(
  "/",
  auth,
  [
    query("search").optional().isString().trim(),
    query("condition").optional().isString().trim(),
    query("doctor").optional({ values: "falsy" }).isMongoId().withMessage("Invalid doctor id"),
    query("gender").optional().isIn(["Male", "Female", "Other"]),
    query("from").optional().isISO8601().withMessage("Invalid 'from' date"),
    query("to").optional().isISO8601().withMessage("Invalid 'to' date"),
    query("page").optional().isInt({ min: 1 }),
    query("limit").optional().isInt({ min: 1, max: 100 }),
  ],
  validate,
  getPatients
);
router.get("/:id", auth, idParam, validate, getPatientById);

router.post(
  "/",
  auth,
  admin,
  [
    body("name").trim().notEmpty().withMessage("Name is required"),
    body("age").isInt({ min: 0, max: 130 }).withMessage("Enter a valid age"),
    body("gender")
      .isIn(["Male", "Female", "Other"])
      .withMessage("Select a valid gender"),
    body("condition").trim().notEmpty().withMessage("Condition is required"),
    body("phone")
      .trim()
      .matches(/^(?:\+?880|0)1[3-9]\d{8}$/)
      .withMessage("Enter a valid Bangladeshi mobile number (e.g. +8801712345678)"),
    body("email")
      .optional({ values: "falsy" })
      .isEmail()
      .withMessage("A valid email is required")
      .normalizeEmail(),
    body("doctor").isMongoId().withMessage("A valid doctor is required"),
  ],
  validate,
  createPatient
);
router.put(
  "/:id",
  auth,
  admin,
  [
    idParam,
    body("name").optional().trim().notEmpty().withMessage("Name cannot be empty"),
    body("age").optional().isInt({ min: 0, max: 130 }).withMessage("Enter a valid age"),
    body("gender").optional().isIn(["Male", "Female", "Other"]),
    body("condition")
      .optional()
      .trim()
      .notEmpty()
      .withMessage("Condition cannot be empty"),
    body("phone")
      .optional()
      .trim()
      .matches(/^(?:\+?880|0)1[3-9]\d{8}$/)
      .withMessage("Enter a valid Bangladeshi mobile number (e.g. +8801712345678)"),
    body("email")
      .optional({ values: "falsy" })
      .isEmail()
      .withMessage("A valid email is required")
      .normalizeEmail(),
    body("doctor").optional().isMongoId().withMessage("Invalid doctor id"),
  ],
  validate,
  updatePatient
);
router.delete("/:id", auth, admin, idParam, validate, deletePatient);

module.exports = router;
