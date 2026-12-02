import { pool } from "../../config/db";
import { AppError } from "../../utils/AppError";
import { withTransaction } from "../../utils/withTransaction";
import { parseId } from "../../utils/parseId";
import { BookingStatus } from "../../constants/enums";
import type { IEvent } from "../event/event.interface";
import type { IBooking, IUserBooking } from "./booking.interface";
import type { CreateBookingZodType } from "./booking.validation";

const createBooking = async (
  reqBody: CreateBookingZodType,
  userId: number,
): Promise<IBooking> => {
  const { event_id, tickets_booked } = reqBody;

  return withTransaction(async (client) => {
    // 1. Find the event. FOR UPDATE locks the row, so two people booking the
    //    last seats at the same moment are handled one after the other.
    const eventResult = await client.query<IEvent>(
      `SELECT * FROM events WHERE id = $1 FOR UPDATE`,
      [event_id],
    );

    const event = eventResult.rows[0];

    if (!event) {
      throw new AppError(404, "Event not found");
    }

    // organizers cannot book their own events
    if (event.organizer_id === userId) {
      throw new AppError(
        403,
        "Organizers cannot book tickets for their own events",
      );
    }

    // event date has already passed
    if (event.date.getTime() <= Date.now()) {
      throw new AppError(
        400,
        "Cannot book tickets for an event that has already passed",
      );
    }

    // enough seats left?
    if (event.available_seats < tickets_booked) {
      throw new AppError(400, "Insufficient available seats for this event");
    }

    // decrement available seats
    await client.query(
      `UPDATE events
       SET 
        available_seats = available_seats - $1, 
        updated_at = NOW()
       WHERE id = $2`,
      [tickets_booked, event_id],
    );

    //total_price = tickets_booked * event.price,
    // calculated in SQL (NUMERIC math, so no JavaScript floating-point rounding errors)
    const bookingResult = await client.query<IBooking>(
      `INSERT INTO bookings (event_id, attendee_id, tickets_booked, total_price, status)
       VALUES ($1, $2, $3::int, $3::int * $4::numeric, $5)
       RETURNING *`,
      [event_id, userId, tickets_booked, event.price, BookingStatus.CONFIRMED],
    );

    return bookingResult.rows[0]!;
  });
};

const getUserBookings = async (userId: number): Promise<IUserBooking[]> => {
  type resultType = Pick<
    IBooking,
    "id" | "tickets_booked" | "total_price" | "status" | "created_at"
  > & {
    event_id: number;
    event_title: string;
    event_date: Date;
    event_location: string;
  };

  const result = await pool.query<resultType>(
    `SELECT
      b.id,
      b.tickets_booked,
      b.total_price,
      b.status,
      b.created_at,
      e.id AS event_id,
      e.title AS event_title,
      e.date AS event_date,
      e.location AS event_location
    FROM bookings b
    JOIN events e
    ON e.id = b.event_id
    WHERE b.attendee_id = $1
    ORDER BY b.created_at DESC, b.id DESC`,
    [userId],
  );

  return result.rows.map((row) => ({
    id: row.id,
    event: {
      id: row.event_id,
      title: row.event_title,
      date: row.event_date,
      location: row.event_location,
    },
    tickets_booked: row.tickets_booked,
    total_price: row.total_price,
    status: row.status,
    created_at: row.created_at,
  }));
};

const cancelBooking = async (
  idParam: unknown,
  userId: number,
): Promise<IBooking> => {
  const id = parseId(idParam);

  return withTransaction(async (client) => {
    // FOR UPDATE: two cancel requests for the same booking can't both succeed
    const bookingResult = await client.query<IBooking>(
      `SELECT * FROM bookings WHERE id = $1 FOR UPDATE`,
      [id],
    );

    const booking = bookingResult.rows[0];

    // 1. Exists (404), then belongs to this user (403)
    if (!booking) {
      throw new AppError(404, "Booking not found");
    }

    if (booking.attendee_id !== userId) {
      throw new AppError(403, "You can only cancel your own bookings");
    }

    // 2. Already cancelled
    if (booking.status === BookingStatus.CANCELLED) {
      throw new AppError(409, "Booking is already cancelled");
    }

    // 3. Event must not have started yet (event row locked: seats change below)
    const eventResult = await client.query<Pick<IEvent, "date">>(
      `SELECT date FROM events WHERE id = $1 FOR UPDATE`,
      [booking.event_id],
    );

    const event = eventResult.rows[0]!;

    if (event.date.getTime() <= Date.now()) {
      throw new AppError(
        400,
        "Cannot cancel a booking after the event has started",
      );
    }

    // 4. Cancel the booking and give the seats back
    const updatedResult = await client.query<IBooking>(
      `UPDATE bookings
       SET
        status = $1,
        updated_at = NOW()
       WHERE id = $2
       RETURNING *`,
      [BookingStatus.CANCELLED, id],
    );

    await client.query(
      `UPDATE events
       SET
        available_seats = available_seats + $1,
        updated_at = NOW()
       WHERE id = $2`,
      [booking.tickets_booked, booking.event_id],
    );

    return updatedResult.rows[0]!;
  });
};

export const BookingService = {
  createBooking,
  getUserBookings,
  cancelBooking,
};
