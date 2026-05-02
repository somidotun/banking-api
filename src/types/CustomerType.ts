export type CustomerType = {
  firstName: string;
  lastName: string;
  middleName: string;
  email: string;
  password: string;
  phone: string;
  dob: string;
  kycType: "bvn" | "nin";
  kycID: string;
  isVerified: boolean;
  createdAt: Date;
};
