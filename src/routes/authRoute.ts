import { Application, Router } from "express";
import { loginCustomer } from "../controllers/authLogin.js";
import { registerCustomer } from "../controllers/authRegister.js";

const router = Router();

// POST /api/auth/register
router.post("/register", registerCustomer);

// POST /api/auth/login
router.post("/login", loginCustomer);

export const configureAuthRoutes = (app: Application): void => {
  app.use("/api/auth", router);
};
