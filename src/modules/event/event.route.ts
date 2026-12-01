import { Router } from "express";
import { EventController } from "./event.controller";
import { checkAuth } from "../../middlewares/checkAuth";
import { validateZodRequest } from "../../middlewares/validateZodRequest";
import { UserRole } from "../../constants/enums";
import { createEventZodSchema } from "./event.validation";

const router = Router();

router.get("/", EventController.getAllEvents);
router.get("/:id", EventController.getEventById);

router.post(
  "/",
  checkAuth(UserRole.ORGANIZER),
  validateZodRequest(createEventZodSchema),
  EventController.createEvent,
);

export const EventRoutes = router;
