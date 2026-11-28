import jwt from "jsonwebtoken";
import { config } from "../config.js";
import { fail } from "../errors.js";

export function signToken(userId) {
  return jwt.sign({ userId: String(userId) }, config.jwtSecret, { expiresIn: "7d" });
}

export const cookieOptions = {
  httpOnly: true,
  sameSite: "lax",
  secure: config.nodeEnv === "production",
  path: "/",
  maxAge: 7 * 24 * 60 * 60 * 1000,
};

export function requireAuth(req, res, next) {
  const token = req.cookies?.token;
  if (!token) {
    next(fail(401, "UNAUTHORIZED", "Log in to continue."));
    return;
  }
  try {
    const payload = jwt.verify(token, config.jwtSecret);
    req.userId = payload.userId;
    next();
  } catch {
    next(fail(401, "UNAUTHORIZED", "Your session expired. Log in again."));
  }
}
