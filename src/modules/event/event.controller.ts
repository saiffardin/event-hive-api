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

const getAllEvents = async (req: Request, res: Response): Promise<void> => {
  const events = await EventService.getAllEvents(req.query.search);

  res.status(200).json({
    success: true,
    message: "Events retrieved successfully",
    data: events,
  });
};

const getEventById = async (req: Request, res: Response): Promise<void> => {
  const event = await EventService.getEventById(req.params.id);

  res.status(200).json({
    success: true,
    message: "Event retrieved successfully",
    data: event,
  });
};

const updateEvent = async (req: Request, res: Response): Promise<void> => {
  const event = await EventService.updateEvent(
    req.params.id,
    req.body,
    req.user!.id,
  );

  res.status(200).json({
    success: true,
    message: "Event updated successfully",
    data: event,
  });
};

const deleteEvent = async (req: Request, res: Response): Promise<void> => {
  await EventService.deleteEvent(req.params.id, req.user!.id);

  res.status(200).json({
    success: true,
    message: "Event deleted successfully",
    data: null,
  });
};

export const EventController = {
  createEvent,
  getAllEvents,
  getEventById,
  updateEvent,
  deleteEvent,
};
