import type { UserWithoutPassword } from "../user/user.types.js";
import type { TokenPair } from "../../shared/token/token.types.js";

export interface LoginInput {
  email: string;
  password: string;
};

export interface RegisterInput {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
};

export interface LoginResult {
  user: UserWithoutPassword;
  tokens: TokenPair;
};
