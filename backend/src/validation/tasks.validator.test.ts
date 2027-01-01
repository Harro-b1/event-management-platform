import { describe, it, expect } from 'vitest';
import { TaskStatus } from '@prisma/client';
import { HttpError } from '../middleware/error.js';
import { validateCreateTask, validateUpdateTaskStatus, validateListMyTasks } from './tasks.validator.js';

const is400 = (fn: () => unknown) => {
    try { fn(); } catch (e) { return e instanceof HttpError && e.status === 400; }
    return false;
};
const body = { title: 'Book AV', dueDate: '2026-12-18', ownerId: 2 };

describe('validateCreateTask', () => {
    it('returns eventId from params plus the body fields', () => {
        expect(validateCreateTask({ id: '5' }, body)).toEqual({ eventId: 5, ...body });
    });
    it('accepts a numeric-string ownerId and drops unknown fields', () => {
        const out = validateCreateTask({ id: '5' }, { ...body, ownerId: '2', status: 'Done', id: 1 });
        expect(out).toEqual({ eventId: 5, ...body });
    });
    it.each(['0', '-1', 'abc', '1.5', undefined])('rejects params id %p', (id) => {
        expect(is400(() => validateCreateTask({ id }, body))).toBe(true);
    });
    it.each(['title', 'dueDate', 'ownerId'])('rejects missing %s', (k) => {
        const b: any = { ...body }; delete b[k];
        expect(is400(() => validateCreateTask({ id: '5' }, b))).toBe(true);
    });
    it.each([0, -1, 1.5, 'abc', null])('rejects ownerId %p', (ownerId) => {
        expect(is400(() => validateCreateTask({ id: '5' }, { ...body, ownerId }))).toBe(true);
    });
});

describe('validateUpdateTaskStatus', () => {
    it.each(Object.values(TaskStatus))('accepts %s', (status) => {
        expect(validateUpdateTaskStatus({ status })).toBe(status);
    });
    it.each(['bogus', '', null, undefined, 1, 'constructor'])('rejects status %p', (status) => {
        expect(is400(() => validateUpdateTaskStatus({ status }))).toBe(true);
    });
    it.each([undefined, null])('rejects body %p', (b) => {
        expect(is400(() => validateUpdateTaskStatus(b))).toBe(true);
    });
});

describe('validateListMyTasks (temporary until auth)', () => {
    it('parses ownerId', () => {
        expect(validateListMyTasks({ ownerId: '7' })).toBe(7);
    });
    it.each([undefined, '0', '-1', 'abc', '1.5'])('rejects ownerId %p', (ownerId) => {
        expect(is400(() => validateListMyTasks({ ownerId }))).toBe(true);
    });
});