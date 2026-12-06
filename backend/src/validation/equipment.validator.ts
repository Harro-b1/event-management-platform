import * as v from "./validator.js"
import { HttpError } from "../middleware/error.js";

export function validateCreateEquipment(body: unknown) {
    const b = (body ?? {}) as Record<string, unknown>;
    return {
        name: v.validateString(b.name, "name"),
        totalQuantity: v.validateInt(b.totalQuantity, "totalQuantity", 0)
    }
}

export function validateAllocateEquipment(body: unknown) {
    const b = (body ?? {}) as Record<string, unknown>;
    return {
        equipmentId: v.validateInt(b.equipmentId, "equipment", 1),
        quantity: v.validateInt(b.quantity, "quantity", 0)
    };
}