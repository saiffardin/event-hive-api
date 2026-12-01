import type { UserRole } from "../../constants/enums";

// Full row from the users table (includes the hashed password)
export interface IUser {
  id: number;
  name: string;
  email: string;
  password: string;
  role: UserRole;
  created_at: Date;
  updated_at: Date;
}

// Safe to send to clients: never includes the password
export type IPublicUser = Omit<IUser, "password">;
