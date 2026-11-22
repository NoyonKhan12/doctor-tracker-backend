const mongoose = require("mongoose");

const patientSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, "Name is required"], trim: true },
    age: {
      type: Number,
      required: [true, "Age is required"],
      min: [0, "Age cannot be negative"],
      max: [130, "Age looks invalid"],
    },
    gender: {
      type: String,
      enum: { values: ["Male", "Female", "Other"], message: "{VALUE} is not a valid gender" },
      required: [true, "Gender is required"],
    },
    condition: {
      type: String,
      required: [true, "Condition is required"],
      trim: true,
    },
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
      trim: true,
      lowercase: true,
      default: undefined,
      match: [/^\S+@\S+\.\S+$/, "Please provide a valid email"],
    },
    doctor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Doctor",
      required: [true, "A doctor is required"],
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  { timestamps: true }
);

patientSchema.index({ name: 1 });
patientSchema.index({ doctor: 1, createdAt: -1 });
patientSchema.index({ condition: 1, createdAt: -1 });
patientSchema.index({ createdAt: -1 });
patientSchema.index({ gender: 1 });

module.exports = mongoose.model("Patient", patientSchema);
