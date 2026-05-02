import dotenv from "dotenv";
dotenv.config();
import axios from "axios";
import nibssClient from "../config/nibss.js";

let nibssToken: string = "";

const getNibssErrorMessage = (error: unknown, fallback: string): string => {
  if (axios.isAxiosError(error)) {
    const responseMessage = error.response?.data?.message;
    if (typeof responseMessage === "string") {
      return responseMessage;
    }

    return error.message;
  }

  if (error instanceof Error) {
    return error.message;
  }

  return fallback;
};

// login to nibss and get token
export const loginToNibss = async (): Promise<void> => {
  try {
    const response = await nibssClient.post("/api/auth/token", {
      apiKey: process.env.NIBSS_API_KEY,
      apiSecret: process.env.NIBSS_API_SECRET,
    });

    //   assign token to nibss variable
    nibssToken = response.data.token;

    // Set token on all future requests automatically
    nibssClient.defaults.headers.common["Authorization"] =
      `Bearer ${nibssToken}`;
  } catch (error) {
    throw new Error(
      getNibssErrorMessage(error, "Unable to authenticate with NIBSS"),
    );
  }
};

// creatin BVN
export const createBvn = async (data: {
  bvn: string;
  firstName: string;
  lastName: string;
  dob: string;
  phone: string;
}) => {
  try {
    const response = await nibssClient.post("/api/insertBvn", data);
    return response.data;
  } catch (error) {
    throw new Error(getNibssErrorMessage(error, "Unable to create BVN"));
  }
};

// creating nin
export const createNin = async (data: {
  nin: string;
  firstName: string;
  lastName: string;
  dob: string;
}) => {
  try {
    const response = await nibssClient.post("/api/insertNin", data);
    return response.data;
  } catch (error) {
    throw new Error(getNibssErrorMessage(error, "Unable to create NIN"));
  }
};

// validate Bvn
export const validateBvn = async (bvn: string) => {
  try {
    const response = await nibssClient.post("/api/validateBvn", { bvn });
    return response.data;
  } catch (error) {
    throw new Error(getNibssErrorMessage(error, "Unable to validate BVN"));
  }
};

// validate Nin
export const validateNin = async (nin: string) => {
  try {
    const response = await nibssClient.post("/api/validateNin", { nin });
    return response.data;
  } catch (error) {
    throw new Error(getNibssErrorMessage(error, "Unable to validate NIN"));
  }
};

export const createAccount = async (data: {
  kycType: string;
  kycID: string;
  dob: string;
}) => {
  // check what token is being sent
  console.log(
    "🔑 Auth Header:",
    nibssClient.defaults.headers.common["Authorization"],
  );

  const response = await nibssClient.post("/api/account/create", data);
  console.log(
    "RAW NIBSS ACCOUNT RESPONSE:",
    JSON.stringify(response.data, null, 2),
  );
  return response.data;
};

// name check
export const nameEnquiry = async (accountNumber: string) => {
  try {
    const response = await nibssClient.get(
      `/api/account/name-enquiry/${accountNumber}`,
    );
    return response.data;
  } catch (error) {
    console.error("Error checking user", error);
  }
};

// transfer
export const initiateTransfer = async (data: {
  from: string;
  to: string;
  amount: string;
}) => {
  try {
    const response = await nibssClient.post("/api/transfer", data);
    return response.data;
  } catch (error) {
    console.error("Error initiating transfer", error);
  }
};

// get transaction status

export const getTransactionStatus = async (transactionId: string) => {
  try {
    const response = await nibssClient.get(`/api/transaction/${transactionId}`);
    return response.data;
  } catch (error) {
    console.error("Error getting transaction status", error);
  }
};

// Get Account Balance

export const getAccountBalance = async (accountNumber: string) => {
  try {
    const response = await nibssClient.get(
      `/api/account/balance/${accountNumber}`,
    );
    return response.data;
  } catch (error) {
    console.error("Error getting account balance", error);
  }
};

// // login to nibss and get token
// export const loginToNibss = async (): Promise<void> => {
//   const response = await nibssClient.post("/api/auth/token", {
//     apiKey: process.env.NIBSS_API_KEY,
//     apiSecret: process.env.NIBSS_API_SECRET,
//   });
//   nibssToken = response.data.token;
//   nibssClient.defaults.headers.common["Authorization"] = `Bearer ${nibssToken}`;
// };

// // create BVN
// export const createBvn = async (data: {
//   bvn: string;
//   firstName: string;
//   lastName: string;
//   dob: string;
//   phone: string;
// }) => {
//   const response = await nibssClient.post("/api/insertBvn", data);
//   return response.data;
// };

// // create NIN
// export const createNin = async (data: {
//   nin: string;
//   firstName: string;
//   lastName: string;
//   dob: string;
// }) => {
//   const response = await nibssClient.post("/api/insertNin", data);
//   return response.data;
// };

// // validate BVN
// export const validateBvn = async (bvn: string) => {
//   const response = await nibssClient.post("/api/validateBvn", { bvn });
//   return response.data;
// };

// // validate NIN
// export const validateNin = async (nin: string) => {
//   const response = await nibssClient.post("/api/validateNin", { nin });
//   return response.data;
// };

// // create account
// export const createAccount = async (data: {
//   kycType: string;
//   kycID: string;
//   dob: string;
// }) => {
//   const response = await nibssClient.post("/api/account/create", data);
//   console.log(
//     "RAW NIBSS ACCOUNT RESPONSE:",
//     JSON.stringify(response.data, null, 2),
//   );
//   return response.data;
// };

// // name enquiry
// export const nameEnquiry = async (accountNumber: string) => {
//   const response = await nibssClient.get(
//     `/api/account/name-enquiry/${accountNumber}`,
//   );
//   return response.data;
// };

// // transfer
// export const initiateTransfer = async (data: {
//   from: string;
//   to: string;
//   amount: string;
// }) => {
//   const response = await nibssClient.post("/api/transfer", data);
//   return response.data;
// };

// // get transaction status
// export const getTransactionStatus = async (transactionId: string) => {
//   const response = await nibssClient.get(`/api/transaction/${transactionId}`);
//   return response.data;
// };

// // get account balance
// export const getAccountBalance = async (accountNumber: string) => {
//   const response = await nibssClient.get(
//     `/api/account/balance/${accountNumber}`,
//   );
//   return response.data;
// };
