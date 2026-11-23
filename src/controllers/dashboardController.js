const Doctor = require("../models/Doctor");
const Patient = require("../models/Patient");
const { asyncHandler } = require("../utils/ApiError");
const cache = require("../utils/cache");

const STATS_CACHE_TTL = 30 * 1000;

const STAT_DAYS = 30;

const dayKey = (date) => date.toISOString().slice(0, 10);

const utcDay = (offsetDays) => {
  const now = new Date();
  return new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - offsetDays)
  );
};

const getStats = asyncHandler(async (req, res) => {
  const cached = cache.get("stats");
  if (cached) {
    res.set("Cache-Control", "private, max-age=10");
    return res.json(cached);
  }

  const since = utcDay(STAT_DAYS - 1);

  const weekAgo = new Date();
  weekAgo.setDate(weekAgo.getDate() - 7);

  const [
    totalDoctors,
    totalPatients,
    patientsPerDoctor,
    dailyCounts,
    doctorsBySpecialization,
    genderDist,
    newPatientsLast7Days,
  ] = await Promise.all([
    Doctor.countDocuments(),
    Patient.countDocuments(),

    Patient.aggregate([
      { $group: { _id: "$doctor", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 8 },
      {
        $lookup: {
          from: "doctors",
          localField: "_id",
          foreignField: "_id",
          as: "doctor",
        },
      },
      { $unwind: { path: "$doctor", preserveNullAndEmptyArrays: true } },
      {
        $project: {
          _id: 0,
          doctorId: "$_id",
          doctor: { $ifNull: ["$doctor.name", "Unknown"] },
          specialization: { $ifNull: ["$doctor.specialization", "—"] },
          count: 1,
        },
      },
    ]),

    Patient.aggregate([
      { $match: { createdAt: { $gte: since } } },
      {
        $group: {
          _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
          count: { $sum: 1 },
        },
      },
    ]),

    Doctor.aggregate([
      { $group: { _id: "$specialization", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $project: { _id: 0, name: "$_id", count: 1 } },
    ]),

    Patient.aggregate([
      { $group: { _id: "$gender", count: { $sum: 1 } } },
      { $project: { _id: 0, name: "$_id", count: 1 } },
    ]),

    Patient.countDocuments({ createdAt: { $gte: weekAgo } }),
  ]);

  const countByDay = new Map(dailyCounts.map((d) => [d._id, d.count]));
  const dailyStats = [];
  for (let i = 0; i < STAT_DAYS; i += 1) {
    const key = dayKey(utcDay(STAT_DAYS - 1 - i));
    dailyStats.push({ date: key, count: countByDay.get(key) || 0 });
  }

  const avgPatientsPerDoctor =
    totalDoctors > 0 ? Math.round((totalPatients / totalDoctors) * 10) / 10 : 0;

  const payload = {
    totalDoctors,
    totalPatients,
    avgPatientsPerDoctor,
    newPatientsLast7Days,
    patientsPerDoctor,
    doctorsBySpecialization,
    genderDist,
    dailyStats,
    generatedAt: new Date().toISOString(),
  };

  cache.set("stats", payload, STATS_CACHE_TTL);
  res.set("Cache-Control", "private, max-age=10");
  res.json(payload);
});

module.exports = { getStats };
