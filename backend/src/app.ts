import express from 'express';
import helmet from "helmet";
import cors from "cors";
import rateLimit from "express-rate-limit";
import { env } from "./config/env.js";

import { healthRouter } from "./routes/health.js";
import { eventsRouter } from "./modules/events/events.routes.js";
import { tasksRouter } from "./modules/tasks/tasks.routes.js";
import { equipmentRouter } from "./modules/equipment/equipment.routes.js";
import { notFound, errorHandler } from "./middleware/error.js";

export const app = express();

app.use(helmet());
app.use(cors({ origin: env.corsOrigin }));
app.use(
    rateLimit({
        windowMs: 10 * 60 * 1000, // 10 minutes in window
        limit: 50, // 50 reqs per window 
        standardHeaders: true,
        legacyHeaders: false
    })
)

app.use(express.json({ limit: "10kb" }));

app.use("/api/health", healthRouter); 
app.use("/api/events", eventsRouter);
app.use("/api", tasksRouter);
app.use("/api", equipmentRouter);

app.use(notFound);      // after all routes
app.use(errorHandler);  // always last