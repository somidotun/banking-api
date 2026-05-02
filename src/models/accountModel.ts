import mongoose from "mongoose";
import { AccountType } from "../types/AccountType.js";

const accountSchema = new mongoose.Schema<AccountType>(
  {
    customerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Customer",
      required: true,
      unique: true,
    },
    accountNumber: { type: String, required: true, unique: true },
    bankCode: { type: String, required: true },
    bankName: { type: String, required: true },
    balance: { type: Number, default: 15000 },
  },
  { timestamps: true },
);

export default mongoose.model<AccountType>("Account", accountSchema);
