const mongoose = require("mongoose");

const doctorSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, "Name is required"], trim: true },
    specialization: {
      type: String,
      required: [true, "Specialization is required"],
      trim: true,
    },
    hospital: { type: String, required: [true, "Hospital is required"], trim: true },
    phone: {
      type: String,
      required: [true, "Phone is required"],
      trim: true,
      match: [
        /^(?:\+?880|0)1[3-9]\d{8}$/,
        "Enter a valid Bangladeshi mobile number (e.g. +8801712345678)",
      ],
    },
    email: {
      type: String,
      required: [true, "Email is required"],
      trim: true,
      lowercase: true,
      match: [/^\S+@\S+\.\S+$/, "Please provide a valid email"],
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  { timestamps: true }
);

doctorSchema.index({ name: 1 });
doctorSchema.index({ specialization: 1, createdAt: -1 });
doctorSchema.index({ hospital: 1, createdAt: -1 });
doctorSchema.index({ createdAt: -1 });
doctorSchema.index({ email: 1 }, { unique: true });

module.exports = mongoose.model("Doctor", doctorSchema);
