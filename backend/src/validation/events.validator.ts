import * as v from "./validator.js"
import { HttpError } from "../middleware/error.js";

export function validateCreateEvent(body: unknown) {
    const b = (body ?? {}) as Record<string, unknown>;
    return {
        name: v.validateString(b.name, "name"),
        date: v.validateDate(b.date, "date"),
        venue: v.validateString(b.venue, "venue")
    };
}

export function validateListEvents(query: { past?: unknown }): boolean {
    const { past } = query;
    if (past === undefined || past === "false") return false;
    if (past === "true") return true;
    throw new HttpError(400, "past must be 'true' or 'false'");
}
