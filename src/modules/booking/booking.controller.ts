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

export const BookingController = {
  createBooking,
};
