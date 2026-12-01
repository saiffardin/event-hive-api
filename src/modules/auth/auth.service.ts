import bcrypt from "bcrypt";
import { pool } from "../../config/db";
import { AppError } from "../../utils/AppError";
import { UserRole } from "../../constants/enums";
import type { IPublicUser } from "./auth.interface";
import type { SignupZodType } from "./auth.validation";

const SALT_ROUNDS = 10;

const signup = async (payload: SignupZodType): Promise<IPublicUser> => {
  const { name, email, password, role } = payload;

  const existing = await pool.query("SELECT id FROM users WHERE email = $1", [
    email,
  ]);

  if (existing.rowCount) {
    throw new AppError(409, "Email is already registered");
  }

  const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);

  const result = await pool.query<IPublicUser>(
    `INSERT INTO users (name, email, password, role)
     VALUES ($1, $2, $3, $4)
     RETURNING id, name, email, role, created_at, updated_at`,
    [name, email, hashedPassword, role ?? UserRole.ATTENDEE],
  );

  return result.rows[0]!;
};

export const AuthService = {
  signup,
};
