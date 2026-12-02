import type { BookingStatus } from "../../constants/enums";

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
