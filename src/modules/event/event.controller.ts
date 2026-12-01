import type { Request, Response } from "express";
import { EventService } from "./event.service";

const createEvent = async (req: Request, res: Response): Promise<void> => {
  const event = await EventService.createEvent(req.body, req.user!.id);

  res.status(201).json({
    success: true,
    message: "Event created successfully",
    data: event,
  });
};

export const EventController = {
  createEvent,
};
