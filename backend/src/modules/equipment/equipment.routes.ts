import { Router } from "express";
import { HttpError } from "../../middleware/error.js";
import * as service from "./equipment.service.js";
import * as v from "../../validation/equipment.validator.js"
import { validateIdParam } from "../../validation/validator.js"

export const equipmentRouter = Router();

// create equipment
// e.g. POST /api/equipment
equipmentRouter.post("/equipment", async (req, res, next) => {
    try {
        res.status(201).json(await service.createEquipment(v.validateCreateEquipment(req.body)));
    } catch (e) { next(e); }
});

// delete equipment
// e.g. DELETE /api/equipment/1
equipmentRouter.delete("/equipment/:id", async (req, res, next) => {
    try {
        await service.deleteEquipment(validateIdParam(req.params));
        res.status(204).send();
    } catch (e) { next(e); }
});

// return all equipment
// e.g. GET /api/equipment
equipmentRouter.get("/equipment", async (req, res, next) => {
    try {
        res.json(await service.listEquipment());
    } catch (e) { next(e); }
});

// allocate equipment to event
// e.g. PUT /api/events/1/equipment
equipmentRouter.put("/events/:id/equipment", async (req, res, next) => {
    try {
        const eventId = validateIdParam(req.params);
        const {equipmentId, quantity} = v.validateAllocateEquipment(req.body);

        res.json(await service.allocateEquipment(eventId, equipmentId, quantity));
    } catch (e) { next(e); }
});

// return all equipment for specific event
// e.g. GET /api/events/1/equipment
equipmentRouter.get("/events/:id/equipment", async (req, res, next) => {
    try {
        res.json(await service.getEventEquipment(validateIdParam(req.params)));
    } catch (e) { next(e); }
});