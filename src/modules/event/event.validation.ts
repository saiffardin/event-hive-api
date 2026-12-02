import { z } from "zod";

const MAX_PRICE = 99_999_999.99;

const requiredText = (field: string) =>
  z
    .string({ error: `${field} is required` })
    .trim()
    .min(1, `${field} is required`);

export const createEventZodSchema = z.object({
  title: requiredText("Title"),

  description: requiredText("Description"),

  category: requiredText("Category"),

  date: z.iso.datetime({
    offset: true,
    error: "Date must be a valid ISO 8601 date-time with timezone",
  }),

  location: requiredText("Location"),

  total_seats: z
    .int32({ error: "Total seats must be a whole number" })
    .positive("Total seats must be greater than 0"),

  price: z
    .number({ error: "Price must be a number" })
    .min(0, "Price must be 0 or greater")
    .max(MAX_PRICE, `Price must not exceed ${MAX_PRICE}`)
    .refine(
      (value) => /^\d+(\.\d{1,2})?$/.test(String(value)),
      "Price must have at most 2 decimal places",
    ),
});

export type CreateEventZodType = z.infer<typeof createEventZodSchema>;

// Same rules as create, but every field is optional (at least one required)
export const updateEventZodSchema = createEventZodSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    error: "At least one field must be provided for update",
  });

export type UpdateEventZodType = z.infer<typeof updateEventZodSchema>;
