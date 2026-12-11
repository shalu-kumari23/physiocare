import jwt from "jsonwebtoken";
import env from "../config/env.js";

export function generateToken(user) {
  const payload = {
    sub: user._id.toString(),
    role: user.role
  };

  return jwt.sign(payload, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN
  });
}

export function verifyToken(token) {
  return jwt.verify(token, env.JWT_SECRET);
}

export default generateToken;
