import { Router } from "express";
import { HttpError } from "../../middleware/error.js";
import { getEventSummary } from "./summary.service.js"
import * as service from "./events.service.js";
import * as v from "../../validation/events.validator.js"
import { validateIdParam } from "../../validation/validator.js"


export const eventsRouter = Router();

// create an event
// e.g. POST /api/events
eventsRouter.post("/", async (req, res, next) => {
    try {
        res.status(201).json(await service.createEvent(v.validateCreateEvent(req.body)));
    } catch (e) { next(e); }
});

// retrieve all events or past events
// e.g. GET /api/events 
//      GET /api/event?past=true
eventsRouter.get("/", async (req, res, next) => {
    try {
        res.json(await service.listEvents(v.validateListEvents(req.query)));
    } catch (e) { next(e); }
});

// retrieve an event
// e.g. GET /api/events/1
eventsRouter.get("/:id", async (req, res, next) => {
    try {
        const id = validateIdParam(req.params);
        res.json(await service.getEvent(id));
    } catch (e) { next(e); }
});


// retrieve an event summary
// e.g. GET /api/events/1/summary
eventsRouter.get("/:id/summary", async (req, res, next) => {
    try {
        const id = validateIdParam(req.params);
        res.json(await getEventSummary(id));
    } catch (e) { next(e); }
});