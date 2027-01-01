import { describe, it, expect } from "vitest";
import { HttpError } from "../middleware/error.js";
import { validateString, validateQuantity, validateInt, validateDate, validateIdParam, validateEnum, } from "./validator.js";

function expect400(fn: () => unknown) {
    try {
        fn();
    } catch (e) {
        expect(e).toBeInstanceOf(HttpError);
        expect((e as HttpError).status).toBe(400);
        return;
    }
    throw new Error("Expected function to throw")
}

// -----------------------------------------------------------------------------------

describe("validateString", () => {
    it("returns trimmed value", () => {
        expect(validateString("  hi  ", "name")).toBe("hi");
    });
    it("accepts length equal to max, rejects max + 1", () => {
        expect(validateString("abc", "name", 3)).toBe("abc");
        expect400(() => validateString("abcd", "name", 3));
    });
    it.each([undefined, null, 123, {}, "", "   "])("rejects %p", (v) => {
        expect400(() => validateString(v, "name"));
    });

    it("rejects a String object (typeof is 'object')", () => {
        expect400(() => validateString(new String("x"), "name"));
    });
    it("counts UTF-16 units, so one emoji has length 2 (documents behaviour)", () => {
        expect400(() => validateString("😀", "name", 1));
    });
    it("intended: max applies to the trimmed value", () => {
        expect(validateString("  abc  ", "name", 3)).toBe("abc");
    });
    it("intended: rejects a null byte (Postgres text cannot store \\0)", () => {
        expect400(() => validateString("a\u0000b", "name"));
    });
    it("zero-width space: documents whether it counts as empty", () => {
        expect400(() => validateString("\u200B", "name"));
    });
});

// -----------------------------------------------------------------------------------

describe("validateQuantity", () => {
    it.each([0, -1, -5, "0", "-3", -0, Number.MIN_SAFE_INTEGER])("%p defaults to 1", (v) => {
        expect(validateQuantity(v, "qty")).toBe(1);
    });
    it.each([[1, 1], ["1", 1], [5, 5], [2147483647, 2147483647]])("accepts %p", (input, out) => {
        expect(validateQuantity(input, "qty")).toBe(out);
    });
    it.each([1.5, "abc", null, undefined, "", NaN, Infinity, 2147483648, Number.MIN_SAFE_INTEGER - 1])("rejects %p", (v) => {
        expect400(() => validateQuantity(v, "qty"));
    });
});


// -----------------------------------------------------------------------------------

describe("validateInt", () => {
    it.each([[0, 0], [5, 5], ["5", 5]])("accepts %p", (input, out) => {
        expect(validateInt(input, "qty")).toBe(out);
    });
    it("respects custom min", () => {
        expect(validateInt(1, "qty", 1)).toBe(1);
        expect400(() => validateInt(0, "qty", 1));
    });
    it.each([1.5, "abc", -1, NaN, Infinity])("rejects %p", (v) => {
        expect400(() => validateInt(v, "qty"));
    });
    it.each([null, undefined, "", "  ", true, false, []])("rejects coercible %p", (v) => {
        expect400(() => validateInt(v, "qty"));
    });

    it.each(["0x10", "1e3", "+5", "5.0", "٥"])("intended: rejects %p", (v) => {
        expect400(() => validateInt(v, "qty"));
    });
    it.each([[5], BigInt(5), { valueOf: () => 5 }])("intended: rejects non-primitive %p", (v) => {
        expect400(() => validateInt(v, "qty"));
    });
    it("intended: rejects above 32-bit Int (Prisma Int)", () => {
        expect400(() => validateInt(2147483648, "qty"));
    });
    it("negative min works", () => {
        expect(validateInt(-1, "n", -5)).toBe(-1);
    });
    it("returns +0 for -0 input", () => {
        expect(validateInt(-0, "qty")).toBe(0);
    });
});

// -----------------------------------------------------------------------------------

describe("validateDate", () => {
    it.each(["2026-12-20", "2026-12-20T10:00:00Z"])("accepts %p", (v) => {
        expect(validateDate(v, "date")).toBe(v);
    });
    it.each(["not a date", "", 123, null, undefined])("rejects %p", (v) => {
        expect400(() => validateDate(v, "date"));
    });

    it.each(["2026-02-31", "2026-13-01", "12/20/2026", "1", "2026", "2026-12-20T10:00"])(
        "rejects %p", (v) => { expect400(() => validateDate(v, "date")); });

    it("rejects non-ISO input", () => {
        expect400(() => validateDate("12/20/2026", "date")); // needs an ISO regex
    });
    it("returns the trimmed value", () => {
        expect(validateDate(" 2026-12-20 ", "date")).toBe("2026-12-20");
    });
});

// -----------------------------------------------------------------------------------

describe("validateIdParam", () => {
    it("parses a valid id", () => {
        expect(validateIdParam({ id: "42" })).toBe(42);
    });
    it.each(["0", "-1", "abc", "1.5", undefined])("rejects %p", (v) => {
        expect400(() => validateIdParam({ id: v }));
    });

    it("rejects undefined params instead of throwing TypeError", () => {
        expect400(() => validateIdParam(undefined as any));
    });
    it.each(["01", "1e2", " 1 ", "Infinity", String(Number.MAX_SAFE_INTEGER)])("rejects %p", (v) => {
            expect400(() => validateIdParam({ id: v }));
        });
});

// -----------------------------------------------------------------------------------

describe("validateEnum", () => {
    const allowed = ["To do", "In progress", "Done"] as const;
    it("accepts an allowed value", () => {
        expect(validateEnum("Done", "status", allowed)).toBe("Done");
    });
    it.each(["x", 1, undefined])("rejects %p", (v) => {
        expect400(() => validateEnum(v, "status", allowed));
    });
    it.each(["done", " Done", "Done ", "", "constructor", "__proto__"])("rejects %p", (v) => {
        expect400(() => validateEnum(v, "status", allowed));
    });
    it("rejects everything when allowed is empty", () => {
        expect400(() => validateEnum("x", "status", [] as const));
    });
});



