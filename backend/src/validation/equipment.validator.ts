import * as v from "./validator.js"

export function validateCreateEquipment(body: unknown) {
    const b = (body ?? {}) as Record<string, unknown>;
    return {
        name: v.validateString(b.name, "name"),
        totalQuantity: v.validateQuantity(b.totalQuantity, "totalQuantity")
    }
}

export function validateAllocateEquipment(body: unknown) {
    const b = (body ?? {}) as Record<string, unknown>;
    return {
        equipmentId: v.validateInt(b.equipmentId, "equipmentId", 1),
        quantity: v.validateQuantity(b.quantity, "quantity")
    };
}