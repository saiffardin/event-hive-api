import { Router } from "express";
import { EventController } from "./event.controller";
import { checkAuth } from "../../middlewares/checkAuth";
import { validateZodRequest } from "../../middlewares/validateZodRequest";
import { UserRole } from "../../constants/enums";
import { createEventZodSchema, updateEventZodSchema } from "./event.validation";

const router = Router();

router.get("/", EventController.getAllEvents);
router.get("/:id", EventController.getEventById);

router.post(
  "/",
  checkAuth(UserRole.ORGANIZER),
  validateZodRequest(createEventZodSchema),
  EventController.createEvent,
);

router.patch(
  "/:id",
  checkAuth(UserRole.ORGANIZER),
  validateZodRequest(updateEventZodSchema),
  EventController.updateEvent,
);

router.delete(
  "/:id",
  checkAuth(UserRole.ORGANIZER),
  EventController.deleteEvent,
);

export const EventRoutes = router;
