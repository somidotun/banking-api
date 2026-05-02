import mongoose from "mongoose";

export type AccountType = {
  accountNumber: string;
  customerId: mongoose.Types.ObjectId;
  bankCode: string;
  bankName: string;
  balance: number;
  createdAt: Date;
};
