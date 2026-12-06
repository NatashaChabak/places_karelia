import type { AuthUser } from './types';

const STORAGE_KEY = 'placesAppAuth';

function normalizeStoredUser(raw: unknown): AuthUser | null {
    if (!raw || typeof raw !== 'object') return null;
    const parsed = raw as Record<string, unknown>;
    const id = Number(parsed.ID);
    const name = parsed.Name;
    const token = parsed.Token;
    if (
        !Number.isFinite(id) ||
        typeof name !== 'string' ||
        typeof token !== 'string' ||
        token.length === 0
    ) {
        return null;
    }
    return { ID: id, Name: name, Token: token };
}

export function loadAuth(): AuthUser | null {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return null;
        return normalizeStoredUser(JSON.parse(raw));
    } catch {
        return null;
    }
}

export function saveAuth(user: AuthUser): void {
    const normalized = normalizeStoredUser(user);
    if (!normalized) {
        throw new Error('Cannot save invalid auth session');
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(normalized));
}

export function clearAuth(): void {
    localStorage.removeItem(STORAGE_KEY);
}
