import { Router } from "express";
import { HttpError } from "../../middleware/error.js";
import * as service from "./equipment.service.js";

export const equipmentRouter = Router();

function toInt(value: unknown, label: string, min = 1): number {
    const n = Number(value);
    if (!Number.isInteger(n) || n < min) throw new HttpError(400, `Invalid ${label}`);
    return n;
}

// create equipment
// e.g.http://localhost:4000/api/equipment
equipmentRouter.post("/equipment", async (req, res, next) => {
    try {
        const { name, totalQuantity } = req.body;
        if (!name) throw new HttpError(400, "A name is required");
        if (!totalQuantity) throw new HttpError(400, "Quantity is required")

        res.status(201).json(
            await service.createEquipment({ name, totalQuantity })
        );
    } catch (e) { next(e); }
});

// delete equipment
// e.g.http://localhost:4000/api/equipment/1
equipmentRouter.delete("/equipment/:id", async (req, res, next) => {
    try {
        await service.deleteEquipment(toInt(req.params.id, "id", 1));
        res.status(204).send();
    } catch (e) { next(e); }
});

// return all equipment
// e.g. http://localhost:4000/api/equipment
equipmentRouter.get("/equipment", async (req, res, next) => {
    try {
        res.json(await service.listEquipment());
    } catch (e) { next(e); }
});

// allocate equipment to event
// e.g. http://localhost:4000/api/events/1/equipment
equipmentRouter.put("/events/:id/equipment", async (req, res, next) => {
    try {
        res.json(
            await service.allocateEquipment(
                toInt(req.params.id, "id", 1),
                toInt(req.body.equipmentId, "equipmentId", 1),
                toInt(req.body.quantity, "quantity")
            )
        )
    } catch (e) { next(e); }
});

// return all equipment for specific event
// e.g. http://localhost:4000/api/events/1/equipment
equipmentRouter.get("/events/:id/equipment", async (req, res, next) => {
    try {
        res.json(await service.getEventEquipment(toInt(req.params.id, "id, 1")));
    } catch (e) { next(e); }
});