import { Request, Response } from "express";
import accountModel from "../models/accountModel.js";
import transactionModel from "../models/transactionModel.js";
import {
  getAccountBalance,
  getTransactionStatus,
  initiateTransfer,
  nameEnquiry,
} from "../services/nibssServices.js";
import { AuthRequest } from "../middleware/authMiddleware.js";

interface CustomRequest extends Request {
  customer?: { id: string };
}

// CHECK BALANCE
export const checkBalance = async (
  req: CustomRequest,
  res: Response,
): Promise<void> => {
  try {
    // ── STEP 1: Get customer id from token ──
    const customerId = req.customer?.id as string;

    // ── STEP 2: Find account in YOUR database ──
    const account = await accountModel.findOne({ customerId });
    if (!account) {
      res.status(404).json({ message: "Account not found" });
      return;
    }

    // ── STEP 3: Get live balance from NIBSS ──
    const nibssBalance = await getAccountBalance(account.accountNumber);

    // ── STEP 4: Update balance in YOUR database ──
    account.balance = nibssBalance.balance;
    await account.save();

    // ── STEP 5: Return balance ──
    res.status(200).json({
      accountNumber: account.accountNumber,
      bankName: account.bankName,
      balance: nibssBalance.balance,
    });
  } catch (error) {
    res.status(500).json({ message: "Internal server error" });
  }
};

// NAME ENQUIRY
export const checkNameEnquiry = async (
  req: AuthRequest,
  res: Response,
): Promise<void> => {
  try {
    // ── STEP 1: Get account number from params ──
    const { accountNumber } = req.params as { accountNumber: string };

    if (!accountNumber) {
      res.status(400).json({ message: "Account number is required" });
      return;
    }

    // ── STEP 2: Call NIBSS name enquiry ──
    const result = await nameEnquiry(accountNumber);
    console.log("✅ Name Enquiry Response:", JSON.stringify(result, null, 2));

    // check if account belongs to YOUR bank or another bank
    const localAccount = await accountModel.findOne({ accountNumber });
    const bankName = localAccount
      ? process.env.NIBSS_BANK_NAME // your bank
      : result.bankName || "Other Bank"; // another bank

    // ── STEP 3: Return account name ──
    res.status(200).json({
      accountNumber: result.accountNumber,
      accountName: result.accountName,
      bankName: result.bankName || result.bankCode,
    });
  } catch (error: any) {
    console.error("❌ Name enquiry error:", error.message);
    res
      .status(500)
      .json({ message: "Something went wrong", error: error.message });
  }
};

// transfer
export const transferFunds = async (req: AuthRequest, res: Response) => {
  try {
    const customerId = req.customer?.id;
    const { to, amount } = req.body;

    // ── STEP 1: Validate fields ──
    if (!to || !amount) {
      res
        .status(400)
        .json({ message: "Recipient account and amount are required" });
      return;
    }

    if (amount <= 1000) {
      res.status(400).json({ message: "Amount must be greater than 1000" });
      return;
    }

    // ── STEP 2: Get sender account ──
    const senderAccount = await accountModel.findOne({ customerId });
    if (!senderAccount) {
      res.status(404).json({ message: "Sender account not found" });
      return;
    }

    // ── STEP 3: Check sender has enough balance ──
    if (senderAccount.balance < amount) {
      res.status(400).json({ message: "Insufficient funds" });
      return;
    }

    // ── STEP 4: Name enquiry — verify recipient exists ──
    let recipientName: string;
    try {
      const enquiry = await nameEnquiry(to);
      recipientName = enquiry.accountName;
    } catch (error: any) {
      res.status(404).json({ message: "Recipient account not found" });
      return;
    }

    // ── STEP 5: Initiate transfer on NIBSS ──
    const nibssTransfer = await initiateTransfer({
      from: senderAccount.accountNumber,
      to,
      amount: amount.toString(),
    });

    console.log(
      "✅ Transfer Response:",
      JSON.stringify(nibssTransfer, null, 2),
    );

    // ── STEP 6: Determine transfer type ──
    const recipientAccount = await accountModel.findOne({ accountNumber: to });
    const transferType = recipientAccount ? "intra" : "inter";

    // ── STEP 7: Save transaction to YOUR database ──
    const transaction = await transactionModel.create({
      transactionId: nibssTransfer.reference,
      customerId,
      from: senderAccount.accountNumber,
      to,
      amount,
      type: transferType,
      status: nibssTransfer.status,
      timestamp: new Date(),
    });

    // ── STEP 8: Update sender balance in YOUR database ──
    senderAccount.balance -= amount;
    await senderAccount.save();

    // ── STEP 9: If intra-bank update recipient balance too ──
    if (recipientAccount) {
      recipientAccount.balance += amount;
      await recipientAccount.save();
    }

    // ── STEP 10: Return success ──
    res.status(200).json({
      message: "Transfer successful",
      balance: senderAccount.balance,
      transactionId: nibssTransfer.reference,
      from: senderAccount.accountNumber,
      to,
      recipientName,
      amount,
      status: nibssTransfer.status,
    });
  } catch (error: any) {
    console.error("❌ Transfer error:", error.message);
    res
      .status(500)
      .json({ message: "Something went wrong", error: error.message });
  }
};

// TRANSACTION STATUS
export const checkTransactionStatus = async (
  req: AuthRequest,
  res: Response,
): Promise<void> => {
  try {
    const customerId = req.customer?.id;
    const { transactionId } = req.params as { transactionId: string };

    // ── STEP 1: Find transaction in YOUR database ──
    const transaction = await transactionModel.findOne({
      transactionId,
      customerId, // ensures customer can only see their own transactions
    });

    if (!transaction) {
      res.status(404).json({ message: "Transaction not found" });
      return;
    }

    // ── STEP 2: Get live status from NIBSS ──
    const nibssStatus = await getTransactionStatus(transactionId);

    // ── STEP 3: Update status in YOUR database ──
    transaction.status = nibssStatus.status;
    await transaction.save();

    // ── STEP 4: Return status ──
    res.status(200).json({
      transactionId: transaction.transactionId,
      from: transaction.from,
      to: transaction.to,
      amount: transaction.amount,
      status: nibssStatus.status,
      timestamp: transaction.timestamp,
    });
  } catch (error: any) {
    console.error("❌ Transaction status error:", error.message);
    res
      .status(500)
      .json({ message: "Something went wrong", error: error.message });
  }
};

// TRANSACTION HISTORY
export const getTransactionHistory = async (
  req: AuthRequest,
  res: Response,
): Promise<void> => {
  try {
    const customerId = req.customer?.id;

    // ── STEP 1: Find ALL transactions for this customer ONLY ──
    const transactions = await transactionModel
      .find({ customerId })
      .sort({ timestamp: -1 }); // newest first

    // ── STEP 2: Return transactions ──
    res.status(200).json({
      count: transactions.length,
      transactions: transactions.map((tx) => ({
        transactionId: tx.transactionId,
        from: tx.from,
        to: tx.to,
        amount: tx.amount,
        type: tx.type,
        status: tx.status,
        timestamp: tx.timestamp,
      })),
    });
  } catch (error: any) {
    console.error("❌ Transaction history error:", error.message);
    res
      .status(500)
      .json({ message: "Something went wrong", error: error.message });
  }
};
