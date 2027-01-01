import { prisma } from "../../db/client.js";
import { HttpError } from "../../middleware/error.js";

export function createEquipment(data: { name: string; totalQuantity: number }) {
    return prisma.equipment.create({ data });
}

export async function deleteEquipment(id: number) {
    const item = await prisma.equipment.findUnique({
        where: { id },
        include: { _count: { select: { allocations: true } } },
    });

    if (!item) throw new HttpError(404, "Equipment not found");
    if (item._count.allocations > 0) {
        throw new HttpError(409, "Equipment is allocated to an event; remove allocations first");
    }
    await prisma.equipment.delete({ where: { id } });
}

export function listEquipment() {
    return prisma.equipment.findMany();
}

export async function allocateEquipment(eventId: number, equipmentId: number, quantity: number) {

    const [event, item] = await Promise.all([
        prisma.event.findUnique({ where: { id: eventId } }),
        prisma.equipment.findUnique({ where: { id: equipmentId } })
    ]);

    if (!event) throw new HttpError(404, "Event not found");
    if (!item) throw new HttpError(404, "Item not found"); 

    if (quantity == 0) {
        await prisma.eventEquipment.deleteMany({ where: { eventId, equipmentId } });
        return { eventId, equipmentId, quantity: 0 }
    }

    return prisma.eventEquipment.upsert({
        where: { eventId_equipmentId: { eventId, equipmentId } },
        update: { quantity },
        create: { eventId, equipmentId, quantity }
    });
}

export async function getEventEquipment(eventId: number) {
    const event = await prisma.event.findUnique({ where: { id: eventId } });
    if (!event) throw new HttpError(404, "Event not found");

    return prisma.eventEquipment.findMany({
        where: { eventId },
        include: { equipment: true }
    });
}