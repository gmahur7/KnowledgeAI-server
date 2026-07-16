import type { User as PrismaUser } from "../../generated/prisma/client.js";

export type User = PrismaUser;

export type UserWithoutPassword = Omit<User, "passwordHash">;

export type UserWithLimitedDetails = Pick<
  User,
  "id" | "firstName" | "lastName" | "email"
>;