const express = require("express");
const { body, param, query } = require("express-validator");
const { auth, admin } = require("../middleware/auth");
const validate = require("../middleware/validate");
const {
  createDoctor,
  getDoctors,
  getDoctorById,
  updateDoctor,
  deleteDoctor,
  getDoctorPatients,
  getDoctorMeta,
} = require("../controllers/doctorController");

const router = express.Router();

const idParam = param("id").isMongoId().withMessage("Invalid doctor id");

router.get(
  "/",
  auth,
  [
    query("search").optional().isString().trim(),
    query("specialization").optional().isString().trim(),
    query("hospital").optional().isString().trim(),
    query("from").optional().isISO8601().withMessage("Invalid 'from' date"),
    query("to").optional().isISO8601().withMessage("Invalid 'to' date"),
    query("page").optional().isInt({ min: 1 }),
    query("limit").optional().isInt({ min: 1, max: 100 }),
  ],
  validate,
  getDoctors
);
router.get("/meta", auth, getDoctorMeta);
router.get("/:id", auth, idParam, validate, getDoctorById);
router.get(
  "/:id/patients",
  auth,
  [
    idParam,
    query("search").optional().isString().trim(),
    query("condition").optional().isString().trim(),
    query("from").optional().isISO8601(),
    query("to").optional().isISO8601(),
  ],
  validate,
  getDoctorPatients
);

router.post(
  "/",
  auth,
  admin,
  [
    body("name").trim().notEmpty().withMessage("Name is required"),
    body("specialization")
      .trim()
      .notEmpty()
      .withMessage("Specialization is required"),
    body("hospital").trim().notEmpty().withMessage("Hospital is required"),
    body("phone")
      .trim()
      .matches(/^(?:\+?880|0)1[3-9]\d{8}$/)
      .withMessage("Enter a valid Bangladeshi mobile number (e.g. +8801712345678)"),
    body("email").isEmail().withMessage("A valid email is required").normalizeEmail(),
  ],
  validate,
  createDoctor
);
router.put(
  "/:id",
  auth,
  admin,
  [
    idParam,
    body("name").optional().trim().notEmpty().withMessage("Name cannot be empty"),
    body("specialization")
      .optional()
      .trim()
      .notEmpty()
      .withMessage("Specialization cannot be empty"),
    body("hospital")
      .optional()
      .trim()
      .notEmpty()
      .withMessage("Hospital cannot be empty"),
    body("phone")
      .optional()
      .trim()
      .matches(/^(?:\+?880|0)1[3-9]\d{8}$/)
      .withMessage("Enter a valid Bangladeshi mobile number (e.g. +8801712345678)"),
    body("email")
      .optional()
      .isEmail()
      .withMessage("A valid email is required")
      .normalizeEmail(),
  ],
  validate,
  updateDoctor
);
router.delete("/:id", auth, admin, idParam, validate, deleteDoctor);

module.exports = router;
