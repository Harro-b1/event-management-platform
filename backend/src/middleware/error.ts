import type { Request, Response, NextFunction } from "express";

export class HttpError extends Error {
    constructor(public status: number, message: string) {
        super(message);
    }
}

export function notFound(_req: Request, res: Response) {
    res.status(404).json({ error: "Not found" });
}

function errorType(err: unknown): unknown {
    return typeof err == "object" && err !== null
        ? (err as { type?: unknown }).type : undefined;
}

// Express recognises an error handler by its 4 parameters
export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
    if (err instanceof HttpError) {
        return res.status(err.status).json({ error: err.message });
    }

    if (errorType(err) === "entity.too.large") {
        return res.status(413).json({ error: "Payload too large" });
    }

    if (errorType(err) === "entity.parse.failed") {
        return res.status(400).json({ error: "Invalid JSON" })
    }

    console.error(err);
    res.status(500).json({ error: "Internal server error" });
}
