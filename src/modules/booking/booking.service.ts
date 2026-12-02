import { AppError } from "../../utils/AppError";
import { withTransaction } from "../../utils/withTransaction";
import { BookingStatus } from "../../constants/enums";
import type { IEvent } from "../event/event.interface";
import type { IBooking } from "./booking.interface";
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

export const BookingService = {
  createBooking,
};
