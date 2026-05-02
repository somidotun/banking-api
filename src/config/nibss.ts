import axios from "axios";
import dotenv from "dotenv";

dotenv.config();

const nibssClient = axios.create({
  baseURL: process.env.NIBSS_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

export default nibssClient;
