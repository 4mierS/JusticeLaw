import { prisma } from "../config/prisma.js";

export const createContactRequest = ({ name, email, subject, message }) =>
  prisma.contactRequest.create({ data: { name, email, subject, message } });
