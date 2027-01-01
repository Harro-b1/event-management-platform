import * as v from "./validator.js";
import { HttpError } from "../middleware/error.js";

const EMAIL_MAX = 254;
const PASSWORD_MAX = 128;

export function validateLogin(body: unknown) {
    const b = (body ?? {}) as Record<string, unknown>;
    const email = v.validateString(b.email, "email", EMAIL_MAX);

    const password = b.password;
    if (typeof password !== "string" || !password || password.length > PASSWORD_MAX) {
        throw new HttpError(400, `password must be 1 to ${PASSWORD_MAX} characters`);
    }

    return { email, password };
}