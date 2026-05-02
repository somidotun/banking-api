import mongoose from "mongoose";
import { CustomerType } from "../types/CustomerType.js";

const customerSchema = new mongoose.Schema<CustomerType>(
  {
    firstName: { type: String, required: true },
    lastName: { type: String, required: true },
    middleName: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    phone: { type: String, required: true, unique: true },
    dob: { type: String, required: true },
    kycType: { type: String, enum: ["bvn", "nin"], required: true },
    kycID: { type: String, required: true },
    isVerified: { type: Boolean, default: false },
  },
  {
    timestamps: true,
  },
);

export const CustomerModel = mongoose.model<CustomerType>(
  "Customer",
  customerSchema,
);
