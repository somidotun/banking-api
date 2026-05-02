import mongoose, { Schema } from "mongoose";
import { transaction } from "../types/transactionType.js";

const TransactionSchema = new Schema<transaction>(
  {
    transactionId: { type: String, required: true, unique: true },
    customerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Customer",
      required: true,
    },
    from: { type: String, required: true },
    to: { type: String, required: true },
    amount: { type: Number, required: true },
    type: { type: String, enum: ["intra", "inter"], required: true },
    status: {
      type: String,
      enum: ["SUCCESS", "FAILED", "PENDING"],
      default: "PENDING",
    },
    timestamp: { type: Date, default: Date.now },
  },
  { timestamps: true },
);

export default mongoose.model<transaction>("Transaction", TransactionSchema);
