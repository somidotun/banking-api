import { Request, Response } from "express";
import bcrypt from "bcryptjs";
import { CustomerModel } from "../models/customerModel.js";
import accountModel from "../models/accountModel.js";
import {
  createAccount,
  createBvn,
  createNin,
  validateBvn,
  validateNin,
} from "../services/nibssServices.js";

// ─── Check if KYC validation passed ─────────────────────────────
const isKycValid = (validation: any): boolean => {
  // check boolean valid fields
  if (validation?.valid === true) return true;
  if (validation?.isValid === true) return true;
  if (validation?.data?.valid === true) return true;
  if (validation?.data?.isValid === true) return true;

  // check message string (what NIBSS actually returns)
  const message = validation?.message || validation?.data?.message || "";

  if (typeof message === "string") {
    const lower = message.toLowerCase();
    if (lower.includes("success")) return true;
    if (lower.includes("verified")) return true;
    if (lower.includes("valid")) return true;
  }

  return false;
};

// ─── Get reason why KYC failed ───────────────────────────────────
const getKycFailureReason = (validation: any): string => {
  if (typeof validation?.message === "string") {
    return validation.message;
  }
  if (typeof validation?.data?.message === "string") {
    return validation.data.message;
  }
  return "NIBSS did not return a successful KYC validation status";
};

// ─── Check if KYC already exists on NIBSS ───────────────────────
const isKycAlreadyRegisteredError = (error: unknown): boolean => {
  if (!(error instanceof Error)) return false;
  return /already exists|already registered|already linked/i.test(
    error.message,
  );
};

// ─────────────────────────────────────────
// REGISTER CUSTOMER
// ─────────────────────────────────────────
export const registerCustomer = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const {
      firstName,
      lastName,
      middleName,
      email,
      password,
      phone,
      dob,
      kycType,
      kycID,
    } = req.body;

    // ── STEP 1: Check all fields are provided ──
    if (
      !firstName ||
      !lastName ||
      !middleName ||
      !email ||
      !password ||
      !phone ||
      !dob ||
      !kycType ||
      !kycID
    ) {
      res.status(400).json({ message: "All fields are required" });
      return;
    }

    // ── STEP 2: Validate kycType ──
    if (kycType !== "bvn" && kycType !== "nin") {
      res.status(400).json({ message: "kycType must be bvn or nin" });
      return;
    }

    // ── STEP 3: Validate kycID is 11 digits ──
    if (!/^\d{11}$/.test(kycID)) {
      res.status(400).json({ message: "kycID must be exactly 11 digits" });
      return;
    }

    // ── STEP 4: Check if email already exists ──
    const existingEmail = await CustomerModel.findOne({ email });
    if (existingEmail) {
      res.status(409).json({ message: "Email already registered" });
      return;
    }

    // ── STEP 5: Check if phone already exists ──
    const existingPhone = await CustomerModel.findOne({ phone });
    if (existingPhone) {
      res.status(409).json({ message: "Phone number already registered" });
      return;
    }

    // ── STEP 6: Check if KYC ID already exists ──
    const existingKyc = await CustomerModel.findOne({ kycID });
    if (existingKyc) {
      res.status(409).json({
        message: `${kycType.toUpperCase()} already linked to an account`,
      });
      return;
    }

    // ── STEP 7: Register BVN or NIN on NIBSS ──
    try {
      if (kycType === "bvn") {
        const bvnResult = await createBvn({
          bvn: kycID,
          firstName,
          lastName,
          dob,
          phone,
        });
        console.log("✅ BVN Created:", bvnResult);
      } else {
        const ninResult = await createNin({
          nin: kycID,
          firstName,
          lastName,
          dob,
        });
        console.log("✅ NIN Created:", ninResult);
      }
    } catch (error) {
      // if BVN/NIN already exists on NIBSS that's fine — continue
      if (isKycAlreadyRegisteredError(error)) {
        console.log("ℹ️ KYC already exists on NIBSS — continuing...");
      } else {
        throw error;
      }
    }

    // ── STEP 8: Validate BVN or NIN on NIBSS ──
    let isVerified = false;
    let validationResponse: any;

    if (kycType === "bvn") {
      validationResponse = await validateBvn(kycID);
      console.log(
        "✅ BVN Validation:",
        JSON.stringify(validationResponse, null, 2),
      );
      isVerified = isKycValid(validationResponse);
    } else {
      validationResponse = await validateNin(kycID);
      console.log(
        "✅ NIN Validation:",
        JSON.stringify(validationResponse, null, 2),
      );
      isVerified = isKycValid(validationResponse);
    }

    console.log("✅ isVerified:", isVerified);

    // ── STEP 9: Stop if verification failed ──
    if (!isVerified) {
      res.status(400).json({
        message: "KYC verification failed",
        reason: getKycFailureReason(validationResponse),
      });
      return;
    }

    // ── STEP 10: Hash the password ──
    const hashedPassword = await bcrypt.hash(password, 10);
    console.log("✅ Password hashed");

    // ── STEP 11: Save customer to YOUR database ──
    const customer = await CustomerModel.create({
      firstName,
      lastName,
      middleName,
      email,
      password: hashedPassword,
      phone,
      dob,
      kycType,
      kycID,
      isVerified: true,
    });
    console.log("✅ Customer saved:", customer._id);

    // ── STEP 12: Create account on NIBSS ──
    let nibssAccount: any;
    try {
      nibssAccount = await createAccount({ kycType, kycID, dob });
      console.log("✅ NIBSS Account:", JSON.stringify(nibssAccount, null, 2));
    } catch (accountError: any) {
      console.error("❌ Account Creation Error:", accountError.message);
      // rollback — delete customer if account creation fails
      await CustomerModel.findByIdAndDelete(customer._id);
      res.status(400).json({
        message: "Failed to create account on NIBSS",
        error: accountError.message,
      });
      return;
    }

    // ── STEP 13: Save account to YOUR database ──
    const account = await accountModel.create({
      customerId: customer._id,
      accountNumber: nibssAccount.account.accountNumber,
      bankCode: nibssAccount.account.bankCode,
      bankName: process.env.NIBSS_BANK_NAME, // ← use from .env
      balance: nibssAccount.account.balance,
    });

    // ── STEP 14: Send success response ──
    res.status(201).json({
      message: "Customer registered successfully",
      customer: {
        id: customer._id,
        firstName: customer.firstName,
        lastName: customer.lastName,
        middleName: customer.middleName,
        email: customer.email,
        phone: customer.phone,
      },
      account: {
        accountNumber: account.accountNumber,
        bankName: account.bankName,
        bankCode: account.bankCode,
        balance: account.balance,
      },
    });
  } catch (error: any) {
    console.error("❌ Registration error:", error.message);
    res
      .status(500)
      .json({ message: "Something went wrong", error: error.message });
  }
};
