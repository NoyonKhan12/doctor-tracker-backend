const mongoose = require("mongoose");
const Doctor = require("../models/Doctor");
const Patient = require("../models/Patient");
const { ApiError, asyncHandler } = require("../utils/ApiError");
const cache = require("../utils/cache");
const {
  parsePagination,
  parseSort,
  parseDateRange,
  buildSearch,
} = require("../utils/query");

const SORTABLE = ["createdAt", "name", "specialization", "hospital"];

const getDoctors = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query);
  const sort = parseSort(req.query.sort, SORTABLE);
  const createdAt = parseDateRange(req.query);

  const query = {};
  const search = buildSearch(req.query.search, [
    "name",
    "email",
    "hospital",
    "specialization",
  ]);
  if (search) Object.assign(query, search);
  if (req.query.specialization) query.specialization = req.query.specialization.trim();
  if (req.query.hospital) query.hospital = req.query.hospital.trim();
  if (createdAt) query.createdAt = createdAt;

  const [total, doctors] = await Promise.all([
    Doctor.countDocuments(query),
    Doctor.find(query)
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .select("name specialization hospital phone email createdAt")
      .lean(),
  ]);

  res.json({
    doctors,
    page,
    limit,
    pages: Math.max(1, Math.ceil(total / limit)),
    total,
  });
});

const getDoctorById = asyncHandler(async (req, res) => {
  const doctor = await Doctor.findById(req.params.id).lean();
  if (!doctor) throw ApiError.notFound("Doctor not found");

  const patientCount = await Patient.countDocuments({ doctor: doctor._id });
  res.json({ ...doctor, patientCount });
});

const createDoctor = asyncHandler(async (req, res) => {
  const { name, specialization, hospital, phone, email } = req.body;
  const doctor = await Doctor.create({
    name,
    specialization,
    hospital,
    phone,
    email,
    createdBy: req.user.id,
  });
  cache.invalidate("stats");
  res.status(201).json(doctor);
});

const updateDoctor = asyncHandler(async (req, res) => {
  const doctor = await Doctor.findByIdAndUpdate(
    req.params.id,
    { $set: req.body },
    { new: true, runValidators: true, context: "query" }
  );
  if (!doctor) throw ApiError.notFound("Doctor not found");
  cache.invalidate("stats");
  res.json(doctor);
});

const deleteDoctor = asyncHandler(async (req, res) => {
  const doctor = await Doctor.findByIdAndDelete(req.params.id);
  if (!doctor) throw ApiError.notFound("Doctor not found");

  await Patient.deleteMany({ doctor: doctor._id });
  cache.invalidate("stats");
  res.json({ message: "Doctor and their patients were deleted" });
});

const getDoctorPatients = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    throw ApiError.badRequest("Invalid doctor id", { id: "Invalid doctor id" });
  }

  const { page, limit, skip } = parsePagination(req.query);
  const sort = parseSort(req.query.sort, ["createdAt", "name", "age"]);
  const createdAt = parseDateRange(req.query);

  const query = { doctor: req.params.id };
  const search = buildSearch(req.query.search, ["name", "condition"]);
  if (search) Object.assign(query, search);
  if (req.query.condition) query.condition = req.query.condition.trim();
  if (req.query.gender) query.gender = req.query.gender;
  if (createdAt) query.createdAt = createdAt;

  const [total, patients] = await Promise.all([
    Patient.countDocuments(query),
    Patient.find(query)
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .select("name age gender condition phone email createdAt")
      .lean(),
  ]);

  res.json({
    patients,
    page,
    limit,
    pages: Math.max(1, Math.ceil(total / limit)),
    total,
  });
});

const getDoctorMeta = asyncHandler(async (req, res) => {
  const [specializations, hospitals] = await Promise.all([
    Doctor.distinct("specialization"),
    Doctor.distinct("hospital"),
  ]);
  res.set("Cache-Control", "public, max-age=60");
  res.json({
    specializations: specializations.sort(),
    hospitals: hospitals.sort(),
  });
});

module.exports = {
  createDoctor,
  getDoctors,
  getDoctorById,
  updateDoctor,
  deleteDoctor,
  getDoctorPatients,
  getDoctorMeta,
};
