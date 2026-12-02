import { pool } from "../../config/db";
import { AppError } from "../../utils/AppError";
import { parseId } from "../../utils/parseId";
import { withTransaction } from "../../utils/withTransaction";
import { BookingStatus } from "../../constants/enums";
import type { IEvent, IEventWithOrganizer } from "./event.interface";
import type {
  CreateEventZodType,
  UpdateEventZodType,
} from "./event.validation";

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

const updateEvent = async (
  idParam: unknown,
  reqBody: UpdateEventZodType,
  userId: number,
): Promise<IEvent> => {
  const id = parseId(idParam);

  return withTransaction(async (client) => {
    // FOR UPDATE locks the row so a booking can't change seats mid-update
    const existing = await client.query<IEvent>(
      `SELECT * FROM events WHERE id = $1 FOR UPDATE`,
      [id],
    );

    const event = existing.rows[0];

    if (!event) {
      throw new AppError(404, "Event not found");
    }

    if (event.organizer_id !== userId) {
      throw new AppError(403, "You can only update your own events");
    }

    // Calculate available seats only when total_seats changes
    let newAvailableSeats: number | null = null;

    // Seat adjustment: available = new total - confirmed tickets sold
    if (reqBody.total_seats !== undefined) {
      const soldResult = await client.query<{ sold: string }>(
        `SELECT COALESCE(SUM(tickets_booked), 0) AS sold
         FROM bookings
         WHERE event_id = $1 AND status = $2`,
        [id, BookingStatus.CONFIRMED],
      );

      const sold = Number(soldResult.rows[0]!.sold);
      newAvailableSeats = reqBody.total_seats - sold;

      if (newAvailableSeats < 0) {
        throw new AppError(
          400,
          `Total seats cannot be lower than tickets already sold (${sold})`,
        );
      }
    }

    const updated = await client.query<IEvent>(
      `UPDATE events
       SET
         title = COALESCE($1, title),
         description = COALESCE($2, description),
         category = COALESCE($3, category),
         date = COALESCE($4, date),
         location = COALESCE($5, location),
         total_seats = COALESCE($6, total_seats),
         price = COALESCE($7, price),
         available_seats = COALESCE($8, available_seats),
         updated_at = NOW()
       WHERE id = $9
       RETURNING *`,
      [
        reqBody.title,
        reqBody.description,
        reqBody.category,
        reqBody.date,
        reqBody.location,
        reqBody.total_seats,
        reqBody.price,
        newAvailableSeats,
        id,
      ],
    );

    return updated.rows[0]!;
  });
};

const deleteEvent = async (idParam: unknown, userId: number): Promise<void> => {
  const id = parseId(idParam);

  await withTransaction(async (client) => {
    // FOR UPDATE: no new booking can slip in between the check and the delete
    const existing = await client.query<IEvent>(
      `SELECT * FROM events WHERE id = $1 FOR UPDATE`,
      [id],
    );

    const event = existing.rows[0];

    // 404 first, then 403 (spec)
    if (!event) {
      throw new AppError(404, "Event not found");
    }

    if (event.organizer_id !== userId) {
      throw new AppError(403, "You can only delete your own events");
    }

    const confirmed = await client.query(
      `SELECT 1 FROM bookings 
      WHERE event_id = $1 AND status = $2 
      LIMIT 1`,
      [id, BookingStatus.CONFIRMED],
    );

    if (confirmed.rowCount) {
      throw new AppError(
        400,
        "Cannot delete an event that has confirmed bookings",
      );
    }

    // Cancelled bookings are removed automatically (ON DELETE CASCADE)
    await client.query(`DELETE FROM events WHERE id = $1`, [id]);
  });
};

export const EventService = {
  createEvent,
  getAllEvents,
  getEventById,
  updateEvent,
  deleteEvent,
};
