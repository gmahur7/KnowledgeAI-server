import argon2 from "argon2";

export class PasswordHash {
  async hash(password: string): Promise<string> {
    return await argon2.hash(password);
    
  }

  async compare(password: string, hashedPassword: string): Promise<boolean> {
    return await argon2.verify(hashedPassword, password);
  }
}