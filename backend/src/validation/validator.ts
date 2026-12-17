import { HttpError } from "../middleware/error.js";

const INT_MAX = Number.MAX_SAFE_INTEGER;
const PG_INT_MAX = 2 ** 31 - 1;
const STRING_MAX = 200;
const INVISIBLE = /[\u200B-\u200D\u2060\uFEFF]/g; // regex: match invisible, zero-width, Unicode characters in a string
const ISO_DATE = /^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}(:\d{2}(\.\d{1,3})?)?(Z|[+-]\d{2}:\d{2}))?$/;


export function validateString(value: unknown, field: string, max = STRING_MAX): string {
    const empty = () => new HttpError(400, `${field} must be a non empty string`)

    if (typeof value !== "string") throw empty();

    const v = value.trim();
    if (!v || v.replace(INVISIBLE, "") === "" || v.includes("\u0000")) throw empty();
    if (v.length > max) throw new HttpError(400, `${field} must be at most ${max} characters`);

    return v;
}

export function validateQuantity(value: unknown, field: string) : number {
    return Math.max(1, validateInt(value, field, Number.MIN_SAFE_INTEGER));
}

export function validateInt(value: unknown, field: string, min = 0, max = PG_INT_MAX): number {
    const isNumeric =
        typeof value === "number" ||
        (typeof value === "string" && /^-?\d+$/.test(value.trim()));
    const n = isNumeric ? Number(value) : NaN;

    if (!Number.isSafeInteger(n) || n < min || n > max) {
        throw new HttpError(400, `${field} must be a valid integer`);
    }
    return n === 0 ? 0 : n;
}

export function validateIdParam(params: { id: unknown }): number {
    const id = params?.id;
    if (typeof id !== "string" || !/^[1-9]\d*$/.test(id)) {
        throw new HttpError(400, "id must be a valid integer");
    }
    return validateInt(id, "id", 1);
}

export function validateDate(value: unknown, field: string): string {
    const bad = () => new HttpError(400, `${field} must be a valid ISO date`);

    if (typeof value !== "string") throw bad();

    const v = value.trim();
    if (!ISO_DATE.test(v) || Number.isNaN(Date.parse(v))) throw bad();

    const [y, m, d] = v.slice(0, 10).split("-").map(Number);
    const probe = new Date(Date.UTC(y, m - 1, d));
    if (probe.getUTCFullYear() !== y || probe.getUTCMonth() !== m - 1 || probe.getUTCDate() !== d) {
        throw bad();
    }
    return v;
}

export function validateEnum<T extends string>(value: unknown, field: string, allowed: readonly T[]): T {
    if (typeof value !== "string" || !allowed.includes(value as T)) {
        throw new HttpError(400, `${field} must be one of: ${allowed.join(", ")}`);
    }
    return value as T;
}
