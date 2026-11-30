import { HttpError } from "../middleware/error.js";

const INT_MAX = Number.MAX_SAFE_INTEGER;

export function validateString(value: unknown, field: string, max = INT_MAX): string {
    if (typeof value !== "string" || !value.trim() || value.length > max) {
        throw new HttpError(400, `${field} must be a non empty string`);
    }
    return value.trim();
}

export function validateInt(value: unknown, field: string, min = 0): number {
    const n = Number(value);
    if (!Number.isInteger(n) || n < min) throw new HttpError(400, `${field} must be a valid integer`);
    return n;
}

export function validateDate(value: unknown, field: string): string {
    if (typeof value !== "string" || Number.isNaN(Date.parse(value))) {
        throw new HttpError(400, `${field} must be a valid date`);
    }
    return value;
}

export function validateIdParam(params: { id: unknown}, min = 0): number {
    return validateInt(params.id, "id", 1);
}

export function validateEnum<T extends string>(value: unknown, field: string, allowed: readonly T[]): T {
    if (typeof value !== "string" || !allowed.includes(value as T)) {
        throw new HttpError(400, `${field} must be one of: ${allowed.join(", ")}`);
    }
    return value as T;
}
