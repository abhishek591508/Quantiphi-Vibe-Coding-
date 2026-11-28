import { Router } from "express";
import bcrypt from "bcryptjs";
import { User, presentUser } from "../models/User.js";
import { registerSchema, loginSchema } from "../validation.js";
import { asyncHandler, fail } from "../errors.js";
import { cookieOptions, requireAuth, signToken } from "../middleware/auth.js";

const router = Router();

function setSession(res, userId) {
  res.cookie("token", signToken(userId), cookieOptions);
}

router.post("/register", asyncHandler(async (req, res) => {
  const input = registerSchema.parse(req.body);
  const passwordHash = await bcrypt.hash(input.password, 10);
  const user = await User.create({
    name: input.name,
    email: input.email,
    passwordHash,
  });
  setSession(res, user._id);
  res.status(201).json({ user: presentUser(user) });
}));

router.post("/login", asyncHandler(async (req, res) => {
  const input = loginSchema.parse(req.body);
  const user = await User.findOne({ email: input.email });
  const matches = user ? await bcrypt.compare(input.password, user.passwordHash) : false;
  // Same message for a missing email and a wrong password, so the form does not reveal which.
  if (!user || !matches) {
    throw fail(401, "UNAUTHORIZED", "The email or password is incorrect.");
  }
  setSession(res, user._id);
  res.json({ user: presentUser(user) });
}));

router.post("/logout", (req, res) => {
  res.clearCookie("token", {
    httpOnly: cookieOptions.httpOnly,
    sameSite: cookieOptions.sameSite,
    secure: cookieOptions.secure,
    path: cookieOptions.path,
  });
  res.json({ ok: true });
});

router.get("/me", requireAuth, asyncHandler(async (req, res) => {
  const user = await User.findById(req.userId);
  if (!user) throw fail(401, "UNAUTHORIZED", "Log in to continue.");
  res.json({ user: presentUser(user) });
}));

export default router;
