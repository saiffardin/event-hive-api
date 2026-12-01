import { pool } from "../../config/db";
import type { IEvent } from "./event.interface";
import type { CreateEventZodType } from "./event.validation";

const createEvent = async (
  payload: CreateEventZodType,
  organizerId: number,
): Promise<IEvent> => {
  const { title, description, category, date, location, total_seats, price } =
    payload;

  const result = await pool.query<IEvent>(
    `INSERT INTO events
       (title, description, category, date, location, total_seats, available_seats, price, organizer_id)
     VALUES ($1, $2, $3, $4, $5, $6, $6, $7, $8)
     RETURNING *`,
    [
      title,
      description,
      category,
      date,
      location,
      total_seats,
      price,
      organizerId,
    ],
  );

  return result.rows[0]!;
};

export const EventService = {
  createEvent,
};
