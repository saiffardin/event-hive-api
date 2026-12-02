import { z } from "zod";

export const createBookingZodSchema = z.object({
  event_id: z
    .int32({ error: "Event id must be a whole number" })
    .positive("Event id must be a positive integer"),

  tickets_booked: z
    .int32({ error: "Tickets booked must be a whole number" })
    .min(1, "Must be at least 1"),
});

export type CreateBookingZodType = z.infer<typeof createBookingZodSchema>;
