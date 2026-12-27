// backend/src/validation/validate.contract.test.ts
import { describe, it, expect } from "vitest";
import { HttpError } from "../middleware/error.js";
import {
    validateString, validateQuantity, validateInt, validateDate, validateIdParam, validateEnum,
} from "./validator.js"; // use the same import path as your existing test

type Outcome = { ok: true; value: unknown } | { ok: false; error: unknown };
const run = (fn: () => unknown): Outcome => {
    try { return { ok: true, value: fn() }; } catch (error) { return { ok: false, error }; }
};
const is400 = (o: Outcome) =>
    !o.ok && o.error instanceof HttpError && (o.error as HttpError).status === 400;

function contract(o: Outcome, label: string, post: (v: unknown) => void) {
    if (o.ok) { post(o.value); return; }
    expect(o.error, label).toBeInstanceOf(HttpError);
    expect((o.error as HttpError).status, label).toBe(400);
}

const INT4_MAX = 2147483647; // PostgreSQL int4 limit; verify in Postgres docs
const ALLOWED = Object.freeze(["A", "B"] as const);

const HOSTILE: unknown[] = [
    undefined, null, true, false, 0, -0, 1, -1, 1.5, NaN, Infinity, -Infinity,
    2 ** 31, 2 ** 53, Number.MAX_VALUE, BigInt(1), Symbol("s"),
    "", " ", "0", "-1", "1.5", "abc", "\u0000", "\u200B", "😀", "x".repeat(10_000),
    [], [1], {}, { a: 1 }, () => 1, new Date(), new Date("invalid"), /re/,
    Object.create(null),
    { toString() { throw new Error("boom"); } },
    { valueOf() { throw new Error("boom"); } },
];

// -----------------------------------------------------------------------------------

describe("contract: accept with a valid result, or reject with HttpError 400, never anything else", () => {
    it.each(HOSTILE.map((v, i) => [i, v] as const))("input #%i", (_i, v) => {
        contract(run(() => validateString(v, "f")), "validateString", (r) => {
            const s = r as string;
            expect(typeof s).toBe("string");
            expect(s.length).toBeGreaterThan(0);
            expect(s).toBe(s.trim());
            expect(s).not.toContain("\u0000");
            expect(s.replace(/[\u200B-\u200D\u2060\uFEFF]/g, "")).not.toBe("");
        });
        contract(run(() => validateInt(v, "f")), "validateInt", (r) => {
            expect(Number.isSafeInteger(r)).toBe(true);
            expect(r as number).toBeGreaterThanOrEqual(0);
            expect(r as number).toBeLessThanOrEqual(INT4_MAX);
        });
        contract(run(() => validateDate(v, "f")), "validateDate", (r) => {
            expect(typeof r).toBe("string");
            expect(Number.isNaN(Date.parse(r as string))).toBe(false);
            expect(r).toBe((r as string).trim());
        });
        contract(run(() => validateIdParam({ id: v })), "validateIdParam", (r) => {
            expect(Number.isInteger(r)).toBe(true);
            expect(r as number).toBeGreaterThanOrEqual(1);
            expect(r as number).toBeLessThanOrEqual(INT4_MAX);
        });
        contract(run(() => validateEnum(v, "f", ALLOWED)), "validateEnum", (r) => {
            expect(ALLOWED).toContain(r);
        });
        contract(run(() => validateQuantity(v, 'f')), 'validateQuantity', (r) => {
            expect(Number.isSafeInteger(r)).toBe(true);
            expect(r as number).toBeGreaterThanOrEqual(1);
            expect(r as number).toBeLessThanOrEqual(INT4_MAX);
        });
    });
});

// -----------------------------------------------------------------------------------

describe("boundary values derived from parameters", () => {
    it.each([[0, 10], [1, 1], [-5, 5], [0, INT4_MAX], [-2147483648, INT4_MAX]] as [number, number][])(
        "validateInt min=%i max=%i", (min, max) => {
            expect(validateInt(min, "n", min, max)).toBe(min);
            expect(validateInt(max, "n", min, max)).toBe(max);
            expect(is400(run(() => validateInt(min - 1, "n", min, max)))).toBe(true);
            expect(is400(run(() => validateInt(max + 1, "n", min, max)))).toBe(true);
        });

    it.each([2, 3, 50, 255])("validateString max=%i", (max) => {
        expect(validateString("a".repeat(max - 1), "s", max)).toHaveLength(max - 1);
        expect(validateString("a".repeat(max), "s", max)).toHaveLength(max);
        expect(is400(run(() => validateString("a".repeat(max + 1), "s", max)))).toBe(true);
    });

    it("validateString max=1: one character accepted, two rejected", () => {
        expect(validateString("a", "s", 1)).toBe("a");
        expect(is400(run(() => validateString("aa", "s", 1)))).toBe(true);
    });
});

// -----------------------------------------------------------------------------------

describe("metamorphic and round-trip properties", () => {
    const cores = ["a", "hello world", "inner  space"];
    const ws = ["", " ", "\t", "\n", "\r\n", "\u00A0"];

    it("surrounding whitespace never changes an accepted string", () => {
        for (const c of cores) for (const w of ws) {
            expect(validateString(w + c + w, "s")).toBe(c);
        }
    });
    it("validateString is idempotent", () => {
        for (const c of cores) {
            const once = validateString(c, "s");
            expect(validateString(once, "s")).toBe(once);
        }
    });
    it("integers round-trip through String()", () => {
        for (const n of [0, 1, 9, 10, 99, 100, 65535, INT4_MAX]) {
            expect(validateInt(String(n), "n")).toBe(n);
            expect(validateInt(n, "n")).toBe(n);
        }
    });
    it("validateIdParam agrees with validateInt(min=1) on canonical ids", () => {
        for (const n of [1, 2, 10, 12345, INT4_MAX]) {
            expect(validateIdParam({ id: String(n) })).toBe(validateInt(String(n), "id", 1));
        }
    });
});

// -----------------------------------------------------------------------------------

describe("calendar validity (reference: Gregorian calendar)", () => {
    const isLeap = (y: number) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
    const dim = (y: number, m: number) =>
        [31, isLeap(y) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1];
    const p = (n: number) => String(n).padStart(2, "0");

    it.each([1900, 2000, 2024, 2025, 2026, 2100])(
        "year %i: last day of each month accepted, the next day rejected", (y) => {
            for (let m = 1; m <= 12; m++) {
                const last = dim(y, m);
                const okDate = `${y}-${p(m)}-${p(last)}`;
                expect(validateDate(okDate, 'd')).toBe(okDate);
                expect(is400(run(() => validateDate(`${y}-${p(m)}-${p(last + 1)}`, 'd')))).toBe(true);
            }
        });
    it.each(["2026-00-10", "2026-13-10", "2026-01-00"])("rejects %p", (v) => {
        expect(is400(run(() => validateDate(v, "d")))).toBe(true);
    });
    it.each(["2026-12-20T25:00:00Z", "2026-12-20T10:60:00Z"])("rejects invalid time %p", (v) => {
        expect(is400(run(() => validateDate(v, "d")))).toBe(true);
    });
    it("accepts a valid timestamp with timezone", () => {
        expect(validateDate("2026-12-20T23:59:59Z", "d")).toBe("2026-12-20T23:59:59Z");
    });
});

// -----------------------------------------------------------------------------------

describe("security properties", () => {
    const payload = "<script>alert(1)</script>";
    const messageOf = (fn: () => unknown) => {
        const o = run(fn);
        if (o.ok) throw new Error("expected rejection");
        return (o.error as Error).message;
    };
    it("error messages never echo user input", () => {
        for (const msg of [
            messageOf(() => validateString(payload, "f", 3)),
            messageOf(() => validateInt(payload, "f")),
            messageOf(() => validateDate(payload, "f")),
            messageOf(() => validateEnum(payload, "f", ALLOWED)),
            messageOf(() => validateIdParam({ id: payload })),
        ]) expect(msg).not.toContain(payload);
    });
    it("error messages name the field", () => {
        expect(messageOf(() => validateString("", "myField"))).toContain("myField");
        expect(messageOf(() => validateInt("x", "myField"))).toContain("myField");
        expect(messageOf(() => validateDate("x", "myField"))).toContain("myField");
        expect(messageOf(() => validateEnum("x", "myField", ALLOWED))).toContain("myField");
    });
    it("prototype keys are never valid enum members", () => {
        for (const k of ["toString", "hasOwnProperty", "valueOf", "constructor", "__proto__"]) {
            expect(is400(run(() => validateEnum(k, "f", ALLOWED)))).toBe(true);
        }
    });

    it("huge inputs are rejected quickly", () => {
        const big = 1_000_000;
        const t0 = performance.now();
        expect(is400(run(() => validateString('a'.repeat(big), 'f', 255)))).toBe(true);
        expect(is400(run(() => validateInt('1'.repeat(big), 'f')))).toBe(true);
        expect(is400(run(() => validateDate('2026-' + '1'.repeat(big), 'f')))).toBe(true);
        expect(performance.now() - t0).toBeLessThan(500);   // generous; timing tests can be flaky on slow machines
    });

});

