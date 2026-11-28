import { TaskStatus } from "@prisma/client"; // enum status
import { prisma } from "../../db/client.js";
import { HttpError } from "../../middleware/error.js"

export async function getEventSummary(eventId: number) {
    const event = await prisma.event.findUnique({
        where: { id: eventId },
        include: { tasks: true }
    });
    if (!event) throw new HttpError(404, "Event not found");

    const counts: Record<TaskStatus, number> = { TODO: 0, IN_PROGRESS: 0, DONE: 0 };

    const now = new Date();
    let overdue = 0;
    for (const t of event.tasks) {
        counts[t.status]++;
        if (t.status != TaskStatus.DONE && t.dueDate < now) overdue++;
    }

    return {
        eventId, 
        tasks: { total: event.tasks.length, counts, overdue},
    }
}

