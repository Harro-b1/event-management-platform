export class ApiError extends Error {
    status: number
    constructor(status: number, message: string) {
        super(message)
        this.name = 'ApiError'
        this.status = status
    }
}

const BASE = "/api"

// TODO: verify against the real error body 
function extractMessage(body: unknown): string | null {
    if (body && typeof body === 'object' && 'message' in body && typeof body.message === 'string') {
        return body.message
    }
    return null
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
    const res = await fetch(`${BASE}${path}`, {
        ...init,
        headers: { 'Content-Type': 'application/json', ...init.headers },
    })
    if (res.status === 204) return undefined as T
    const body: unknown = await res.json().catch(() => null)
    if (!res.ok) throw new ApiError(res.status, extractMessage(body) ?? 'Request failed')
    return body as T
}

export const api = {
    get: <T>(path: string) => request<T>(path),
    post: <T>(path: string, data?: unknown) =>
        request<T>(path, { method: 'POST', body: data === undefined ? undefined : JSON.stringify(data) }),
    patch: <T>(path: string, data: unknown) =>
        request<T>(path, { method: 'PATCH', body: JSON.stringify(data) }),
    delete: <T>(path: string) => request<T>(path, { method: 'DELETE' }),
}