import type { BookingStatus } from "../../constants/enums";
import type { IEvent } from "../event/event.interface";

// Row from the bookings table
export interface IBooking {
  id: number;
  event_id: number;
  attendee_id: number;
  tickets_booked: number;
  total_price: string; // NUMERIC comes back from pg as a string, e.g. "3000.00"
  status: BookingStatus;
  created_at: Date;
  updated_at: Date;
}

// One item of "my bookings" (spec shape): booking + nested event summary
export interface IUserBooking extends Pick<
  IBooking,
  "id" | "tickets_booked" | "total_price" | "status" | "created_at"
> {
  event: Pick<IEvent, "id" | "title" | "date" | "location">;
}
