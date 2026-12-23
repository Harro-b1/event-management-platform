import type { Request, Response, NextFunction } from "express";

export class HttpError extends Error {
    constructor(public status: number, message: string) {
        super(message);
    }
}

export function notFound(_req: Request, res: Response) {
    res.status(404).json({ error: "Not found" });
}

function isBodyTooLarge(err: unknown): boolean {
    return (
        typeof err == "object" &&
        err !== null &&
        (err as { type?: unknown }).type === "entity.too.large"
    );
}

// Express recognises an error handler by its 4 parameters
export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
    if (err instanceof HttpError) {
        return res.status(err.status).json({ error: err.message });
    }

    if (isBodyTooLarge(err)) {
        return res.status(413).json({ error: "Payload too large"});
    }

    console.error(err);
    res.status(500).json({ error: "Internal server error" });
}
