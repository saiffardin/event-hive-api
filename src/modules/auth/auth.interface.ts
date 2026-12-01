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

// Data stored inside the JWT (spec: { id, role })
export interface IJwtPayload {
  id: number;
  role: UserRole;
}

// Login response "data": token + minimal user info (spec shape)
export interface ILoginResponse {
  token: string;
  user: Pick<IUser, "id" | "name" | "email" | "role">;
}
