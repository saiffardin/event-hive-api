import type { Request, Response } from "express";
import { BookingService } from "./booking.service";

const createBooking = async (req: Request, res: Response): Promise<void> => {
  // attendee_id comes from the verified token, never from the body
  const booking = await BookingService.createBooking(req.body, req.user!.id);

  res.status(201).json({
    success: true,
    message: "Tickets booked successfully",
    data: booking,
  });
};

const getUserBookings = async (req: Request, res: Response): Promise<void> => {
  // Only the logged-in user's own bookings (id from the token)
  const bookings = await BookingService.getUserBookings(req.user!.id);

  res.status(200).json({
    success: true,
    message: "Bookings retrieved successfully",
    data: bookings,
  });
};

const cancelBooking = async (req: Request, res: Response): Promise<void> => {
  const booking = await BookingService.cancelBooking(
    req.params.id,
    req.user!.id,
  );

  res.status(200).json({
    success: true,
    message: "Booking cancelled successfully",
    data: booking,
  });
};

export const BookingController = {
  createBooking,
  getUserBookings,
  cancelBooking,
};
