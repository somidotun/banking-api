import mongoose from "mongoose";

export type transaction = {
  transactionId: string;
  customerId: mongoose.Types.ObjectId;
  from: string;
  to: string;
  amount: number;
  type: "intra" | "inter";
  status: "SUCCESS" | "FAILED" | "PENDING";
  timestamp: Date;
};
