const Patient = require("../models/Patient");
const { ApiError, asyncHandler } = require("../utils/ApiError");
const cache = require("../utils/cache");
const {
  parsePagination,
  parseSort,
  parseDateRange,
  buildSearch,
  escapeRegex,
} = require("../utils/query");

const SORTABLE = ["createdAt", "name", "age"];

const getPatients = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query);
  const sort = parseSort(req.query.sort, SORTABLE);
  const createdAt = parseDateRange(req.query);

  const query = {};
  const search = buildSearch(req.query.search, ["name", "condition", "phone"]);
  if (search) Object.assign(query, search);
  if (req.query.condition) {
    query.condition = new RegExp(escapeRegex(req.query.condition.trim()), "i");
  }
  if (req.query.gender) query.gender = req.query.gender;
  if (req.query.doctor && req.query.doctor !== "all") query.doctor = req.query.doctor;
  if (createdAt) query.createdAt = createdAt;

  const [total, patients] = await Promise.all([
    Patient.countDocuments(query),
    Patient.find(query)
      .populate("doctor", "name specialization")
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .select("name age gender condition phone email doctor createdAt")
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

const getPatientById = asyncHandler(async (req, res) => {
  const patient = await Patient.findById(req.params.id)
    .populate("doctor", "name specialization hospital")
    .lean();
  if (!patient) throw ApiError.notFound("Patient not found");
  res.json(patient);
});

const createPatient = asyncHandler(async (req, res) => {
  const { name, age, gender, condition, phone, email, doctor } = req.body;
  const patient = await Patient.create({
    name,
    age,
    gender,
    condition,
    phone,
    email,
    doctor,
    createdBy: req.user.id,
  });
  cache.invalidate("stats");
  res.status(201).json(patient);
});

const updatePatient = asyncHandler(async (req, res) => {
  const patient = await Patient.findByIdAndUpdate(
    req.params.id,
    { $set: req.body },
    { new: true, runValidators: true, context: "query" }
  ).populate("doctor", "name specialization");
  if (!patient) throw ApiError.notFound("Patient not found");
  cache.invalidate("stats");
  res.json(patient);
});

const deletePatient = asyncHandler(async (req, res) => {
  const patient = await Patient.findByIdAndDelete(req.params.id);
  if (!patient) throw ApiError.notFound("Patient not found");
  cache.invalidate("stats");
  res.json({ message: "Patient was deleted" });
});

module.exports = {
  createPatient,
  getPatients,
  getPatientById,
  updatePatient,
  deletePatient,
};
