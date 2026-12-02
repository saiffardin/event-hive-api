import { Router } from "express";
import { BookingController } from "./booking.controller";
import { checkAuth } from "../../middlewares/checkAuth";
import { validateZodRequest } from "../../middlewares/validateZodRequest";
import { UserRole } from "../../constants/enums";
import { createBookingZodSchema } from "./booking.validation";

const router = Router();

// Any authenticated user
router.get("/", checkAuth(), BookingController.getUserBookings);

router.post(
  "/",
  checkAuth(UserRole.ATTENDEE, UserRole.ORGANIZER),
  validateZodRequest(createBookingZodSchema),
  BookingController.createBooking,
);

// Any authenticated user who owns the booking (checked in the service)
router.patch("/:id/cancel", checkAuth(), BookingController.cancelBooking);

export const BookingRoutes = router;
