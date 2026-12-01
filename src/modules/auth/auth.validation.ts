import { z } from "zod";
import { UserRole } from "../../constants/enums";

export const signupZodSchema = z.object({
  name: z
    .string({ error: "Name is required" })
    .trim()
    .min(1, "Name is required"),

  email: z.email({ error: "A valid email is required" }),

  password: z
    .string({ error: "Password is required" })
    .min(1, "Password is required"),

  role: z
    .enum(UserRole, {
      error: `Role must be one of: ${Object.values(UserRole).join(", ")}`,
    })
    .optional(),
});

export type SignupZodType = z.infer<typeof signupZodSchema>;

export const loginZodSchema = z.object({
  email: z.email({ error: "A valid email is required" }),

  password: z
    .string({ error: "Password is required" })
    .min(1, "Password is required"),
});

export type LoginZodType = z.infer<typeof loginZodSchema>;
