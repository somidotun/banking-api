import { Request, Response } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
// import Account from "../models/account.model";
// import {
//   createBvn,
//   createNin,
//   validateBvn,
//   validateNin,
//   createNibssAccount,
// } from "../services/nibssServices.js";
import { CustomerModel } from "../models/customerModel.js";

// export const loginCustomer = async (
//   req: Request,
//   res: Response,
// ): Promise<void> => {
//   try {
//     const { email, password } = req.body;

//     // ── STEP 1: Check fields ──
//     if (!email || !password) {
//       res.status(400).json({ message: "Email and password are required" });
//       return;
//     }

//     // ── STEP 2: Find customer ──
//     const customer = await CustomerModel.findOne({ email });
//     if (!customer) {
//       res.status(404).json({ message: "Customer not found" });
//       return;
//     }

//     // ── STEP 3: Check password ──
//     const isMatch = await bcrypt.compare(password, customer.password);
//     if (!isMatch) {
//       res.status(401).json({ message: "Invalid credentials" });
//       return;
//     }

//     // ── STEP 4: Generate JWT token ──
//     const token = jwt.sign(
//       {
//         id: customer._id,
//         email: customer.email,
//         firstName: customer.firstName,
//       },
//       process.env.JWT_SECRET as string,
//       { expiresIn: "24h" },
//     );

//     // ── STEP 5: Send response ──
//     res.status(200).json({
//       message: "Login successful",
//       token,
//       customer: {
//         id: customer._id,
//         firstName: customer.firstName,
//         lastName: customer.lastName,
//         email: customer.email,
//       },
//     });
//   } catch (error: any) {
//     console.error("Login error:", error.message);
//     res
//       .status(500)
//       .json({ message: "Something went wrong", error: error.message });
//   }
// };

export const loginCustomer = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const { email, password } = req.body;

    // ── STEP 1: Check fields ──
    if (!email || !password) {
      res.status(400).json({ message: "Email and password are required" });
      return;
    }

    // ── STEP 2: Find customer ──
    const customer = await CustomerModel.findOne({ email });
    if (!customer) {
      res.status(404).json({ message: "Customer not found" });
      return;
    }

    // ── STEP 3: Check password ──
    const isMatch = await bcrypt.compare(password, customer.password);
    if (!isMatch) {
      res.status(401).json({ message: "Invalid credentials" });
      return;
    }

    // ── STEP 4: Generate JWT token ──
    const token = jwt.sign(
      {
        id: customer._id,
        email: customer.email,
        firstName: customer.firstName,
      },
      process.env.JWT_SECRET as string,
      { expiresIn: "24h" },
    );

    // ── STEP 5: Send response ──
    res.status(200).json({
      message: "Login successful",
      token,
      customer: {
        id: customer._id,
        firstName: customer.firstName,
        lastName: customer.lastName,
        middleName: customer.middleName,
        email: customer.email,
        phone: customer.phone,
      },
    });
  } catch (error: any) {
    console.error("❌ Login error:", error.message);
    res
      .status(500)
      .json({ message: "Something went wrong", error: error.message });
  }
};
