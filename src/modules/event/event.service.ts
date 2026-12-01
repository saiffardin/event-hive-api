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

// Escape LIKE wildcards so a search for "100%" or "my_event" matches literally
const escapeLikePattern = (value: string): string =>
  value.replace(/[\\%_]/g, "\\$&");

// searchQuery is the raw req.query.search value (string, array, object or undefined)
const getAllEvents = async (searchQuery: unknown): Promise<IEvent[]> => {
  // Only a single string is a usable search; anything else (missing,
  // repeated ?search=a&search=b, blank) means "no search"
  const search = typeof searchQuery === "string" ? searchQuery.trim() : "";

  if (search) {
    const result = await pool.query<IEvent>(
      `SELECT * FROM events
       WHERE title ILIKE $1 OR description ILIKE $1
       ORDER BY created_at DESC`,
      [`%${escapeLikePattern(search)}%`],
    );
    return result.rows;
  }

  const result = await pool.query<IEvent>(
    `SELECT * FROM events ORDER BY created_at DESC`,
  );
  return result.rows;
};

export const EventService = {
  createEvent,
  getAllEvents,
};
