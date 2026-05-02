import { Application, Router } from "express";
import { protect } from "../middleware/authMiddleware.js";
import {
  checkBalance,
  checkNameEnquiry,
  checkTransactionStatus,
  getTransactionHistory,
  transferFunds,
} from "../controllers/BankingController.js";

const router = Router();

// all routes are protected by auth middleware
router.use(protect);

// GET /api/banking/balance
router.get("/balance", checkBalance);

// GET /api/banking/name-enquiry/:accountNumber
router.get("/name-enquiry/:accountNumber", checkNameEnquiry);

// POST /api/banking/transfer
router.post("/transfer", transferFunds);

// GET /api/banking/transaction/:transactionId
router.get("/transaction/:transactionId", checkTransactionStatus);

// GET /api/banking/transactions
router.get("/transactions", getTransactionHistory);

export const configureBankingRoutes = (app: Application): void => {
  app.use("/api/banking", router);
};
