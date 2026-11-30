import {TaskStatus } from "@prisma/client";
import * as v from "./validator.js"

export function validateCreateTask(params: {id: unknown}, body: unknown) {
    const b = (body ?? {}) as Record<string, unknown>;
    return {
        eventId: v.validateIdParam(params),
        title: v.validateString(b.title, "title",),
        dueDate: v.validateDate(b.dueDate, "dueDate"),
        ownerId: v.validateInt(b.ownerId, "ownerId", 1)
    };
}

export function validateUpdateTaskStatus(body: unknown): TaskStatus {
    const b = (body ?? {}) as Record<string, unknown>;
    return v.validateEnum(b.status, "status", Object.values(TaskStatus));
}

export function validateListMyTasks(query: {ownerId?: unknown}): number {
    return v.validateInt(query.ownerId, "ownerId", 1);
}
