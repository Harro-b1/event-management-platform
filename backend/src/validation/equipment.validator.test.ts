import { describe, it, expect } from "vitest";
import { HttpError } from "../middleware/error.js";
import { validateCreateEquipment, validateAllocateEquipment } from "./equipment.validator.js";

const INT4_MAX = 2147483647; // Postgres int4

type Outcome = { ok: true; value: any } | { ok: false; error: unknown };

const run = (fn: () => unknown): Outcome => {
    try {
        return { ok: true, value: fn() };
    } catch (error) {
        return { ok: false, error };
    }
};

const is400 = (o: Outcome) =>
    !o.ok && o.error instanceof HttpError && (o.error as HttpError).status === 400;

const msg = (fn: () => unknown) => {
    const o = run(fn);
    if (o.ok) throw new Error("expected rejection");
    return (o.error as Error).message;
};

const validCreate = { name: "Speaker", totalQuantity: 4 };
const validAlloc = { equipmentId: 3, quantity: 2 };

const HOSTILE_BODIES: unknown[] = [
    undefined, null, true, false, 0, 1, NaN, "", "abc", "{}", Symbol("s"), BigInt(1), [], [validCreate], [validAlloc], () => 1,
    new Date(), /re/, {}, { name: null }, { name: {}, totalQuantity: [] },
    Object.create(null)
]

// -----------------------------------------------------------------------------------

describe("contract: valid result or HttpError 400, never anything else", () => {
    it.each(HOSTILE_BODIES.map((b, i) => [i, b] as const))("body #%i", (_i, body) => {
        const c = run(() => validateCreateEquipment(body));
        if (c.ok) {
            expect(Object.keys(c.value).sort()).toEqual(["name", "totalQuantity"]);
            expect(typeof c.value.name).toBe("string");
            expect(c.value.name.length).toBeGreaterThan(0);
            expect(Number.isSafeInteger(c.value.totalQuantity)).toBe(true);
            expect(c.value.totalQuantity).toBeGreaterThanOrEqual(0);
            expect(c.value.totalQuantity).toBeLessThanOrEqual(INT4_MAX);
        } else {
            expect(is400(c)).toBe(true);
        }
        const a = run(() => validateAllocateEquipment(body));
        if (a.ok) {
            expect(Object.keys(a.value).sort()).toEqual(["equipmentId", "quantity"]);
            expect(a.value.equipmentId).toBeGreaterThanOrEqual(1);
            expect(a.value.equipmentId).toBeLessThanOrEqual(INT4_MAX);
            expect(Number.isSafeInteger(a.value.quantity)).toBe(true);
            expect(a.value.quantity).toBeGreaterThanOrEqual(0);
        } else {
            expect(is400(a)).toBe(true);
        }
    });
});

// -----------------------------------------------------------------------------------

describe("output shape and mass assignment", () => {
    it("returns exactly the specified fields for valid input", () => {
        expect(validateCreateEquipment(validCreate)).toEqual(validCreate);
        expect(validateAllocateEquipment(validAlloc)).toEqual(validAlloc);
    });
    it("drops unknown fields", () => {
        const polluted = { ...validCreate, id: 99, isAdmin: true, createdAt: "x" };
        expect(Object.keys(validateCreateEquipment(polluted)).sort()).toEqual(["name", "totalQuantity"]);
        const polluted2 = { ...validAlloc, eventId: 5, id: 1 };
        expect(Object.keys(validateAllocateEquipment(polluted2)).sort()).toEqual(["equipmentId", "quantity"]);
    });
    it("does not mutate its input (frozen body must not throw)", () => {
        expect(() => validateCreateEquipment(Object.freeze({ ...validCreate }))).not.toThrow();
        expect(() => validateAllocateEquipment(Object.freeze({ ...validAlloc }))).not.toThrow();
    });
    it("is not vulnerable to __proto__ payloads from JSON.parse", () => {
        const body = JSON.parse('{"__proto__":{"name":"x","totalQuantity":1}}');
        expect(is400(run(() => validateCreateEquipment(body)))).toBe(true);
        expect(({} as any).name).toBeUndefined();
        expect(({} as any).totalQuantity).toBeUndefined();
    });
});

// -----------------------------------------------------------------------------------

describe("each required field is required", () => {
    it.each(["name", "totalQuantity"])("create: missing %s", (k) => {
        const b: any = { ...validCreate }; delete b[k];
        expect(is400(run(() => validateCreateEquipment(b)))).toBe(true);
    });
    it.each(["equipmentId", "quantity"])("allocate: missing %s", (k) => {
        const b: any = { ...validAlloc }; delete b[k];
        expect(is400(run(() => validateAllocateEquipment(b)))).toBe(true);
    });
    it.each(["name", "totalQuantity"])("create: %s = null/undefined/empty string", (k) => {
        for (const bad of [null, undefined, ""]) {
            expect(is400(run(() => validateCreateEquipment({ ...validCreate, [k]: bad })))).toBe(true);
        }
    });
});

// -----------------------------------------------------------------------------------

describe("create: field rules", () => {
    it("trims the name; whitespace-only is rejected", () => {
        expect(validateCreateEquipment({ ...validCreate, name: "  Mic  " }).name).toBe("Mic");
        expect(is400(run(() => validateCreateEquipment({ ...validCreate, name: "   " })))).toBe(true);
    });
    it.each([1.5, "abc", "1e3", NaN, Infinity, INT4_MAX + 1, [1], {}])(
        "rejects totalQuantity %p", (q) => {
            expect(is400(run(() => validateCreateEquipment({ ...validCreate, totalQuantity: q })))).toBe(true);
        });
    it("accepts totalQuantity at max", () => {
        expect(validateCreateEquipment({ ...validCreate, totalQuantity: INT4_MAX }).totalQuantity).toBe(INT4_MAX);
    });
    it("accepts a numeric string quantity from JSON clients (documents behaviour)", () => {
        expect(validateCreateEquipment({ ...validCreate, totalQuantity: "7" }).totalQuantity).toBe(7);
    });
    it.each([0, -3])("totalQuantity %p defaults to 1", (q) => {
        expect(validateCreateEquipment({ ...validCreate, totalQuantity: q }).totalQuantity).toBe(1);
    });
});

// -----------------------------------------------------------------------------------

describe("allocate: field rules", () => {
    it.each([0, -1, 1.5, "abc", null, INT4_MAX + 1])("rejects equipmentId %p", (id) => {
        expect(is400(run(() => validateAllocateEquipment({ ...validAlloc, equipmentId: id })))).toBe(true);
    });
    it("equipmentId boundary: 1 and INT4_MAX accepted", () => {
        expect(validateAllocateEquipment({ ...validAlloc, equipmentId: 1 }).equipmentId).toBe(1);
        expect(validateAllocateEquipment({ ...validAlloc, equipmentId: INT4_MAX }).equipmentId).toBe(INT4_MAX);
    });
    it.each([1.5, "abc", null, INT4_MAX + 1])("rejects quantity %p", (q) => {
        expect(is400(run(() => validateAllocateEquipment({ ...validAlloc, quantity: q })))).toBe(true);
    });
    it.each([0, -3])("quantity %p defaults to 1", (q) => {
        expect(validateAllocateEquipment({ ...validAlloc, quantity: q }).quantity).toBe(1);
    });
    it("quantity boundary: 1 and INT4_MAX accepted", () => {
        expect(validateAllocateEquipment({ ...validAlloc, quantity: INT4_MAX }).quantity).toBe(INT4_MAX)
    });
});

// -----------------------------------------------------------------------------------

describe("error messages", () => {
    const payload = "<script>alert(1)</script>";
    it("never echo user input", () => {
        expect(msg(() => validateCreateEquipment({ name: 'x', totalQuantity: payload }))).not.toContain(payload);
        expect(msg(() => validateAllocateEquipment({ equipmentId: payload, quantity: 1 }))).not.toContain(payload);
    });
    it("name the request field that failed (API consumers need the exact key)", () => {
        expect(msg(() => validateCreateEquipment({ name: "x", totalQuantity: 1.5 }))).toContain("totalQuantity");
        expect(msg(() => validateAllocateEquipment({ equipmentId: 0, quantity: 1 }))).toContain("equipmentId");
        expect(msg(() => validateAllocateEquipment({ equipmentId: 1, quantity: 1.5 }))).toContain("quantity");
    });
});