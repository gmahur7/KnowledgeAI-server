import { prisma } from '../../infra/database/prisma.js';
import type { User, UserWithoutPassword } from './user.types.js';

export interface CreateUserData {
  firstName: string;
  lastName: string;
  email: string;
  passwordHash: string;
}

export class UserRepository {
  async getUserByEmail(email: string): Promise<User | null> {
    return await prisma.user.findUnique({
      where: {
        email,
        isDeleted: false,
      },
    });
  }

  /**
   * Whether any account already uses this email. Ignores `isDeleted` because
   * the underlying column is unique regardless of soft-delete state, so a
   * conflicting row would still block the insert.
   */
  async emailExists(email: string): Promise<boolean> {
    const existing = await prisma.user.findUnique({
      where: { email },
      select: { id: true },
    });

    return existing !== null;
  }

  async createUser(data: CreateUserData): Promise<UserWithoutPassword> {
    return await prisma.user.create({
      data,
      omit: { passwordHash: true },
    });
  }

  async getUserById(id: string): Promise<User | null> {
    return await prisma.user.findUnique({
      where: {
        id,
        isDeleted: false,
      },
    });
  }
}

const userRepository = new UserRepository();
export default userRepository;
