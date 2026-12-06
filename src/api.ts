import type { AuthUser, Place, PlaceInput } from './types';

const baseUrl = () => import.meta.env.VITE_SERVER_URL as string;

async function readError(res: Response): Promise<string> {
    try {
        const body = (await res.json()) as { message?: string };
        return body.message ?? res.statusText;
    } catch {
        return res.statusText || 'Request failed';
    }
}

function toNumber(value: unknown, label: string): number {
    const n = typeof value === 'number' ? value : Number(value);
    if (!Number.isFinite(n)) {
        throw new Error(`Invalid ${label}`);
    }
    return n;
}

function normalizePlace(raw: Place): Place {
    return {
        ID: toNumber(raw.ID, 'place id'),
        Name: String(raw.Name ?? ''),
        Latitude: toNumber(raw.Latitude, 'latitude'),
        Longitude: toNumber(raw.Longitude, 'longitude'),
        UserID: toNumber(raw.UserID, 'user id'),
    };
}

function normalizeAuthUser(raw: AuthUser): AuthUser {
    const token = raw.Token;
    if (typeof token !== 'string' || !token) {
        throw new Error('Login response missing token');
    }
    return {
        ID: toNumber(raw.ID, 'user id'),
        Name: String(raw.Name ?? ''),
        Token: token,
    };
}

/** API requires real JSON numbers (not numeric strings). */
function normalizePlaceInput(place: PlaceInput): PlaceInput {
    return {
        name: String(place.name ?? '').trim(),
        userId: toNumber(place.userId, 'userId'),
        latitude: toNumber(place.latitude, 'latitude'),
        longitude: toNumber(place.longitude, 'longitude'),
    };
}

export async function fetchPlaces(): Promise<Place[]> {
    const res = await fetch(`${baseUrl()}/api/places`);
    if (!res.ok) throw new Error(await readError(res));
    const data = (await res.json()) as Place[];
    return data.map(normalizePlace);
}

export async function registerUser(
    name: string,
    password: string,
): Promise<{ ID: number; Name: string }> {
    const res = await fetch(`${baseUrl()}/api/users`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, password }),
    });
    if (!res.ok) throw new Error(await readError(res));
    const user = (await res.json()) as { ID: number; Name: string };
    return {
        ID: toNumber(user.ID, 'user id'),
        Name: String(user.Name ?? ''),
    };
}

export async function loginUser(
    name: string,
    password: string,
): Promise<AuthUser> {
    const res = await fetch(`${baseUrl()}/api/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, password }),
    });
    if (!res.ok) throw new Error(await readError(res));
    return normalizeAuthUser((await res.json()) as AuthUser);
}

function authHeaders(token: string): HeadersInit {
    return {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
    };
}

export async function createPlace(
    place: PlaceInput,
    token: string,
): Promise<void> {
    const body = normalizePlaceInput(place);
    const res = await fetch(`${baseUrl()}/api/places`, {
        method: 'POST',
        headers: authHeaders(token),
        body: JSON.stringify(body),
    });
    if (!res.ok) throw new Error(await readError(res));
}

export async function updatePlace(
    id: number,
    place: PlaceInput,
    token: string,
): Promise<void> {
    const body = normalizePlaceInput(place);
    const res = await fetch(`${baseUrl()}/api/places/${toNumber(id, 'place id')}`, {
        method: 'PUT',
        headers: authHeaders(token),
        body: JSON.stringify(body),
    });
    if (!res.ok) throw new Error(await readError(res));
}

export async function deletePlace(id: number, token: string): Promise<void> {
    const res = await fetch(`${baseUrl()}/api/places/${toNumber(id, 'place id')}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) throw new Error(await readError(res));
}
