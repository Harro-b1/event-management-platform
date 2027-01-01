import "dotenv/config";

function required(name: string): string {
    const value = process.env[name];
    if (!value) throw new Error(`Missing env var: ${name}`);
    return value;
}

export const env = {
    databaseUrl: required("DATABASE_URL"),
    port: Number(process.env.PORT ?? 4000),
    corsOrigin: required("CORS_ORIGIN"),
    sessionSecret: required("SESSION_SECRET"),
    isProduction: process.env.NODE_ENV === "production"
};

if (env.sessionSecret.length < 32) {
    throw new Error("SESSION_SECRET must be at least 32 characters");
}

if (!Number.isInteger(env.port) || env.port <= 0) {
    throw new Error("PORT must be a positive integer");
}