import { describe, it, expect } from 'vitest';
import { HttpError } from '../middleware/error.js';
import { validateCreateEvent, validateListEvents } from './events.validator.js';

const is400 = (fn: () => unknown) => {
    try { fn(); } catch (e) { return e instanceof HttpError && e.status === 400; }
    return false;
};
const valid = { name: 'Gala', date: '2026-12-20', venue: 'Hall A' };

describe('validateCreateEvent', () => {
    it('returns exactly name, date, venue', () => {
        expect(validateCreateEvent(valid)).toEqual(valid);
    });
    it('trims strings and drops unknown fields', () => {
        const out = validateCreateEvent({ ...valid, name: '  Gala  ', id: 9, isAdmin: true });
        expect(out).toEqual(valid);
    });
    it.each(['name', 'date', 'venue'])('rejects missing %s', (k) => {
        const b: any = { ...valid }; delete b[k];
        expect(is400(() => validateCreateEvent(b))).toBe(true);
    });
    it.each([undefined, null, 'abc', 5, true])('rejects non-object body %p', (body) => {
        expect(is400(() => validateCreateEvent(body))).toBe(true);
    });
    it('rejects an impossible calendar date', () => {
        expect(is400(() => validateCreateEvent({ ...valid, date: '2026-02-30' }))).toBe(true);
    });
    it('name: 200 chars accepted, 201 rejected', () => {
        expect(validateCreateEvent({ ...valid, name: 'a'.repeat(200) }).name).toHaveLength(200);
        expect(is400(() => validateCreateEvent({ ...valid, name: 'a'.repeat(201) }))).toBe(true);
    });
});

describe('validateListEvents', () => {
    it.each([[undefined, false], ['false', false], ['true', true]] as [unknown, boolean][])(
        'past=%p returns %p', (past, expected) => {
            expect(validateListEvents({ past })).toBe(expected);
        });
    it('treats a missing key as false', () => {
        expect(validateListEvents({})).toBe(false);
    });
    it.each([['TRUE'], ['1'], [''], [true], [['true']], [{}]])('rejects past=%p', (past) => {
        expect(is400(() => validateListEvents({ past }))).toBe(true);
    });
});