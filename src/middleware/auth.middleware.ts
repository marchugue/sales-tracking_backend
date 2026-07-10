import { NextFunction, Request, Response } from "express";
import { HttpError } from "../utils/HttpError";
import { verifyToken } from "../utils/jwt";

// Protects routes by requiring a valid `Authorization: Bearer <token>` header.
export function requireAuth(req: Request, _res: Response, next: NextFunction) {
  const header = req.headers.authorization;

  if (!header || !header.startsWith("Bearer ")) {
    return next(new HttpError(401, "Missing or invalid Authorization header"));
  }

  const token = header.slice("Bearer ".length);

  try {
    req.user = verifyToken(token);
    next();
  } catch {
    next(new HttpError(401, "Invalid or expired token"));
  }
}
