require("dotenv").config();
const mongoose = require("mongoose");
const connectDB = require("./config/db");
const User = require("./models/User");
const Doctor = require("./models/Doctor");
const Patient = require("./models/Patient");

const FRESH = process.argv.includes("--fresh");

const DOCTORS = [
  ["Dr. Rahim Uddin", "Cardiology", "Square Hospital, Dhaka"],
  ["Dr. Fahmida Rahman", "Neurology", "United Hospital, Gulshan"],
  ["Dr. Tanvir Ahmed", "Pediatrics", "Dhaka Shishu Hospital"],
  ["Dr. Nusrat Jahan", "Orthopedics", "Square Hospital, Dhaka"],
  ["Dr. Arif Hossain", "Dermatology", "Labaid Specialized Hospital"],
  ["Dr. Sadia Islam", "Cardiology", "Evercare Hospital Dhaka"],
  ["Dr. Mahmudul Hasan", "General Medicine", "Dhaka Medical College Hospital"],
  ["Dr. Farhana Akter", "Neurology", "Square Hospital, Dhaka"],
  ["Dr. Imran Chowdhury", "Pediatrics", "Evercare Hospital Dhaka"],
  ["Dr. Ratna Das", "Orthopedics", "United Hospital, Gulshan"],
  ["Dr. Sabbir Rahman", "General Medicine", "Labaid Specialized Hospital"],
  ["Dr. Mita Roy", "Dermatology", "Dhaka Medical College Hospital"],
];

const FIRST_NAMES = [
  "Rakib", "Ayesha", "Tanha", "Sabbir", "Nusrat", "Rafi", "Sumaiya",
  "Jubayer", "Farzana", "Arman", "Lamia", "Shakib", "Priya", "Naeem",
  "Rima", "Zahid", "Tuli", "Mehedi", "Orin", "Sajid", "Puja", "Nahid",
];
const LAST_NAMES = [
  "Hossain", "Islam", "Khan", "Akter", "Rahman", "Chowdhury", "Sarker",
  "Das", "Roy", "Miah", "Uddin", "Sultana",
];

const CONDITIONS = [
  "Hypertension", "Type 2 Diabetes", "Asthma", "Migraine", "Arthritis",
  "Dengue Fever", "Typhoid", "Fracture Recovery", "Arrhythmia", "Anemia",
  "Allergic Rhinitis", "Chronic Back Pain",
];

const GENDERS = ["Male", "Female"];

const rand = (() => {
  let state = 42;
  return () => {
    state = (state * 1103515245 + 12345) % 2147483648;
    return state / 2147483648;
  };
})();

const pick = (arr) => arr[Math.floor(rand() * arr.length)];
const randInt = (min, max) => Math.floor(rand() * (max - min + 1)) + min;

const phoneFor = () =>
  `+8801${randInt(3, 9)}${randInt(10000000, 99999999)}`;

const seed = async () => {
  await connectDB();

  const adminEmail = process.env.SEED_ADMIN_EMAIL || "admin@example.com";
  const adminPassword = process.env.SEED_ADMIN_PASSWORD || "Admin@123";

  if (FRESH) {
    await Promise.all([
      User.deleteMany({}),
      Doctor.deleteMany({}),
      Patient.deleteMany({}),
    ]);
    console.log("Cleared existing users, doctors and patients");
  }

  let admin = await User.findOne({ email: adminEmail });
  if (!admin) {
    admin = await User.create({
      name: "Administrator",
      email: adminEmail,
      password: adminPassword,
      role: "admin",
    });
    console.log("Seeded admin user:");
    console.log(`  Email:    ${adminEmail}`);
    console.log(`  Password: ${adminPassword}`);
  } else {
    console.log(`Admin user already exists: ${adminEmail}`);
  }

  let viewer = await User.findOne({ email: "viewer@example.com" });
  if (!viewer) {
    viewer = await User.create({
      name: "Demo Viewer",
      email: "viewer@example.com",
      password: "Viewer@123",
      role: "user",
    });
    console.log("Seeded read-only viewer: viewer@example.com / Viewer@123");
  }

  const doctorCount = await Doctor.countDocuments();
  if (doctorCount === 0) {
    const doctors = await Doctor.create(
      DOCTORS.map(([name, specialization, hospital], i) => ({
        name,
        specialization,
        hospital,
        phone: phoneFor(i),
        email: `${name.toLowerCase().replace(/[^a-z]+/g, ".")}@hospital.com.bd`,
        createdBy: admin._id,
        createdAt: new Date(Date.now() - randInt(20, 90) * 24 * 60 * 60 * 1000),
      }))
    );
    console.log(`Seeded ${doctors.length} doctors`);

    const PATIENT_TOTAL = 64;
    const patients = Array.from({ length: PATIENT_TOTAL }, (_, i) => {
      const first = pick(FIRST_NAMES);
      const last = pick(LAST_NAMES);
      const doctor = pick(doctors);
      const daysAgo = randInt(0, 29);
      const createdAt = new Date();
      createdAt.setDate(createdAt.getDate() - daysAgo);
      createdAt.setHours(randInt(8, 18), randInt(0, 59), 0, 0);
      return {
        name: `${first} ${last}`,
        age: randInt(3, 88),
        gender: rand() > 0.12 ? pick(GENDERS) : "Other",
        condition: pick(CONDITIONS),
        phone: phoneFor(i),
        email: `${first.toLowerCase()}.${last.toLowerCase()}${i}@mail.com`,
        doctor: doctor._id,
        createdBy: admin._id,
        createdAt,
        updatedAt: createdAt,
      };
    });
    await Patient.insertMany(patients, { ordered: false });
    console.log(`Seeded ${PATIENT_TOTAL} patients across the last 30 days`);
  } else {
    console.log(`Doctors already present (${doctorCount}); skipping demo data`);
  }

  await mongoose.connection.close();
  console.log("Seed complete");
  process.exit(0);
};

seed().catch(async (err) => {
  console.error("Seed failed:", err.message);
  await mongoose.connection.close().catch(() => {});
  process.exit(1);
});
