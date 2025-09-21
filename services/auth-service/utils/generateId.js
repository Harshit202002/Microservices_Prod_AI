// services/auth-service/utils/generateId.js
import { nanoid } from "nanoid";

export const generateRecruiterCode = () => {
  return `REC-${nanoid(8).toUpperCase()}`;
};

export const generateInviteToken = () => {
  return nanoid(32);
};

export const generatePublicSlug = () => {
  return nanoid(12);
};