// TODO: verify every type against your Prisma schema 
export type Id = number // change to string if the schema uses String ids

export type TaskStatus = 'TODO' | 'IN_PROGRESS' | 'DONE' // match backend values exactly

export interface User { id: Id; name: string; email: string }

export interface EventRecord {
    id: Id
    name: string
    date: string // ISO string
    venue: string | null
}

export interface Task {
    id: Id
    eventId: Id
    title: string
    ownerId: Id
    dueDate: string
    status: TaskStatus
    statusUpdatedAt: string
}

export interface EquipmentItem { id: Id; name: string; totalQuantity: number }
export interface Allocation { id: Id; eventId: Id; equipmentId: Id; quantity: number }