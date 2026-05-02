import dotenv from "dotenv";
dotenv.config();

import express from "express";
import connectDB from "./config/db.js";
import { loginToNibss } from "./services/nibssServices.js";
import { configureAuthRoutes } from "./routes/authRoute.js";
import { configureBankingRoutes } from "./routes/bankingRoute.js";

const app = express();

// midddleware
app.use(express.json());

// connect to db
connectDB();

// Login to NIBSS on startup
try {
  await loginToNibss();
  console.log("✅ NIBSS Login Successful");
} catch (err: any) {
  console.error("❌ NIBSS Login Failed:", err.message);
  process.exit(1);
}
//  test route
app.get("/api", (req, res) => {
  res.send("Welcome to my Bank app");
});

// routes
configureAuthRoutes(app);
configureBankingRoutes(app);

app.listen(process.env.PORT, () => {
  console.log(`Server running on port ${process.env.PORT}`);
});

export default app;
