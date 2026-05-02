import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";

// extend Request type to include customer data
export interface AuthRequest extends Request {
  customer?: {
    id: string;
    email: string;
    firstName: string;
  };
}

export const protect = (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): void => {
  try {
    // ── STEP 1: Check if token exists ──
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      res.status(401).json({ message: "No token provided. Please login." });
      return;
    }

    // ── STEP 2: Extract token ──
    // Authorization: "Bearer eyJhbGci..."
    //                          ↑ we want this part
    const token = authHeader.split(" ")[1];

    // ── STEP 3: Verify token ──
    const decoded = jwt.verify(token, process.env.JWT_SECRET as string) as {
      id: string;
      email: string;
      firstName: string;
    };

    // ── STEP 4: Attach customer to request ──
    req.customer = {
      id: decoded.id,
      email: decoded.email,
      firstName: decoded.firstName,
    };

    // ── STEP 5: Move to next function ──
    next();
  } catch (error: any) {
    // token is invalid or expired
    if (error.name === "TokenExpiredError") {
      res.status(401).json({ message: "Token expired. Please login again." });
      return;
    }
    res.status(401).json({ message: "Invalid token. Please login." });
  }
};
