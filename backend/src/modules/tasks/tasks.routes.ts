import { Router } from "express";
import { TaskStatus } from "@prisma/client"; // enum
import { HttpError } from "../../middleware/error.js";
import * as service from "./tasks.service.js";
import * as v from "../../validation/tasks.validator.js"
import { validateIdParam } from "../../validation/validator.js"

export const tasksRouter = Router();

// create an event task
// e.g. POST /api/events/1/tasks
tasksRouter.post("/events/:id/tasks", async (req, res, next) => {
    try {
        const {eventId, title, dueDate, ownerId } = v.validateCreateTask(req.params, req.body);
        res.status(201).json(await service.createTask(eventId, title, dueDate, ownerId));
    } catch (e) { next(e); }
});

// list all event tasks
// e.g. GET /api/events/1/tasks
tasksRouter.get("/events/:id/tasks", async (req, res, next) => {
    try {
        res.json(await service.listEventTasks(validateIdParam(req.params)));
    } catch (e) { next(e); }
});

// update task status
// e.g. GET /api/tasks/1
tasksRouter.patch("/tasks/:id", async (req, res, next) => {
    try {
        const id = validateIdParam(req.params);
        res.json(await service.updateTaskStatus(id, v.validateUpdateTaskStatus(req.body)));
    } catch (e) { next(e); }
});

// list user's tasks
// e.g. http://localhost:4000/api/me/tasks
tasksRouter.get("/me/tasks", async (req, res, next) => {
    try {
        res.json(await service.listMyTasks(v.validateListMyTasks(req.query)));
    } catch (e) { next(e); }
});

