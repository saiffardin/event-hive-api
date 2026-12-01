import { pool } from "../../config/db";
import { AppError } from "../../utils/AppError";
import { parseId } from "../../utils/parseId";
import type { IEvent, IEventWithOrganizer } from "./event.interface";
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

const escapeLikePattern = (value: string): string =>
  value.replace(/[\\%_]/g, "\\$&");

const getAllEvents = async (searchQuery: unknown): Promise<IEvent[]> => {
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

const getEventById = async (idParam: unknown): Promise<IEventWithOrganizer> => {
  const id = parseId(idParam);

  type resultType = IEvent & {
    organizer_name: string;
    organizer_email: string;
  };

  const result = await pool.query<resultType>(
    `SELECT
      e.*,
      u.name AS organizer_name,
      u.email AS organizer_email
    FROM events e
    JOIN users u 
    ON u.id = e.organizer_id
    WHERE e.id = $1`,
    [id],
  );

  const row = result.rows[0];

  if (!row) {
    throw new AppError(404, "Event not found");
  }

  const { organizer_name, organizer_email, created_at, updated_at, ...event } =
    row;

  return {
    ...event,
    organizer: {
      id: event.organizer_id,
      name: organizer_name,
      email: organizer_email,
    },
    created_at,
    updated_at,
  };
};

export const EventService = {
  createEvent,
  getAllEvents,
  getEventById,
};
