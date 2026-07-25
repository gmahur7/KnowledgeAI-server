import type { PasswordHash } from "../../shared/hasing/password-hasing.js";
import {
  ConflictError,
  ForbiddenError,
  UnauthorizedError,
} from "../../shared/errors/index.js";
import type { UserRepository } from "../user/user.repository.js";
import type { UserWithoutPassword } from "../user/user.types.js";
import type { LoginInput, RegisterInput } from "./auth.types.js";

const DUMMY_PASSWORD_HASH =
  "$argon2id$v=19$m=65536,t=3,p=4$B8Hk9yXn3T8mQ2l5N1sZVw$M6lD2l9l8L6oQx1mL4bN6M0a9xv9u4jF0h5v2nWkP5s";

export class AuthService {
  constructor(
    private readonly userRepository: UserRepository,
    private readonly passwordHash: PasswordHash
  ) {}

  async login({ email, password }: LoginInput):Promise<UserWithoutPassword> {
    const user = await this.userRepository.getUserByEmail(email);

    const isPasswordValid = await this.passwordHash.compare(
      password,
      user?.passwordHash ?? DUMMY_PASSWORD_HASH
    );

    if (!user || !isPasswordValid) {
      throw new UnauthorizedError("Invalid email or password");
    }

    if (user.isDeleted) {
      throw new ForbiddenError("User account has been deleted");
    }

    // if (!user.isEmailVerified) {
    //   throw new ForbiddenError("Please verify your email before logging in");
    // }

    return user;
  }

  async register({
    firstName,
    lastName,
    email,
    password,
  }: RegisterInput): Promise<UserWithoutPassword> {
    const emailTaken = await this.userRepository.emailExists(email);

    if (emailTaken) {
      throw new ConflictError("An account with this email already exists");
    }

    const passwordHash = await this.passwordHash.hash(password);

    return await this.userRepository.createUser({
      firstName,
      lastName,
      email,
      passwordHash,
    });
  }
}