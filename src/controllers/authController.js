const jwt = require("jsonwebtoken");
const User = require("../models/User");
const { ApiError, asyncHandler } = require("../utils/ApiError");

const TOKEN_TTL = "7d";

const signToken = (user) =>
  jwt.sign(
    { id: user._id, email: user.email, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: TOKEN_TTL }
  );

const publicUser = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  createdAt: user.createdAt,
});

const register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;

  const existing = await User.findOne({ email }).lean();
  if (existing) {
    throw ApiError.conflict("An account with this email already exists");
  }

  const user = await User.create({ name, email, password, role: "user" });
  res.status(201).json({ token: signToken(user), user: publicUser(user) });
});

const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email: String(email).toLowerCase() }).select(
    "+password"
  );
  const isMatch = user ? await user.comparePassword(password) : false;

  if (!user || !isMatch) {
    throw ApiError.unauthorized("Invalid email or password");
  }

  res.json({ token: signToken(user), user: publicUser(user) });
});

const me = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.id).lean();
  if (!user) throw ApiError.unauthorized("Account no longer exists");
  res.json({ user: publicUser(user) });
});

const updateProfile = asyncHandler(async (req, res) => {
  const { name, email } = req.body;

  const user = await User.findById(req.user.id);
  if (!user) throw ApiError.unauthorized("Account no longer exists");

  if (email && email.toLowerCase() !== user.email) {
    const taken = await User.findOne({ email }).lean();
    if (taken) throw ApiError.conflict("This email is already in use");
    user.email = email;
  }
  if (name) user.name = name;

  await user.save();
  res.json({ user: publicUser(user) });
});

const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  const user = await User.findById(req.user.id).select("+password");
  if (!user) throw ApiError.unauthorized("Account no longer exists");

  const isMatch = await user.comparePassword(currentPassword);
  if (!isMatch) {
    throw ApiError.badRequest("Validation failed", {
      currentPassword: "Current password is incorrect",
    });
  }
  if (await user.comparePassword(newPassword)) {
    throw ApiError.badRequest("Validation failed", {
      newPassword: "New password must be different from the current one",
    });
  }

  user.password = newPassword;
  await user.save();
  res.json({ message: "Password updated" });
});

module.exports = { register, login, me, updateProfile, changePassword };
