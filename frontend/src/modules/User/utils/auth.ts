import { getServerBaseUlr } from 'common/utils';
import { useAccountDataStore } from '../Store/store';
import { clearPublicAccountData, restorePublicAccountData } from './accountData';

interface ITokenPair {
    access_token: string;
    refresh_token: string;
}

export class AuthExpiredError extends Error {
    constructor(message = 'Session expired') {
        super(message);
        this.name = 'AuthExpiredError';
    }
}

const mergeHeadersWithToken = (headers: HeadersInit | undefined, token: string): Headers => {
    const normalized = new Headers(headers);
    normalized.set('Authorization', `Bearer ${token}`);
    return normalized;
};

const isTokenPair = (payload: unknown): payload is ITokenPair => {
    if (!payload || typeof payload !== 'object') {
        return false;
    }

    const candidate = payload as Partial<ITokenPair>;
    return Boolean(candidate.access_token && candidate.refresh_token);
};

const applyTokenPair = (tokenPair: ITokenPair) => {
    localStorage.setItem('access_token', tokenPair.access_token);
    localStorage.setItem('refresh_token', tokenPair.refresh_token);

    const { updateData } = useAccountDataStore.getState();
    updateData('access_token', tokenPair.access_token);
    updateData('refresh_token', tokenPair.refresh_token);
    restorePublicAccountData();
};

let inFlightRefresh: Promise<ITokenPair> | null = null;

export const clearSession = () => {
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
    clearPublicAccountData();
    useAccountDataStore.getState().reset();
};

const refreshSessionTokensInternal = async (): Promise<ITokenPair> => {
    const refreshToken = localStorage.getItem('refresh_token');
    if (!refreshToken) {
        throw new AuthExpiredError('Refresh token is missing');
    }

    const response = await fetch(`${getServerBaseUlr()}/user/refresh`, {
        method: 'POST',
        headers: mergeHeadersWithToken(
            {
                'Content-Type': 'application/json;charset=utf-8'
            },
            refreshToken
        )
    });

    if (response.status === 401) {
        throw new AuthExpiredError('Refresh token is expired');
    }

    if (!response.ok) {
        throw new Error(`Refresh request failed: ${response.status}`);
    }

    const payload = (await response.json()) as unknown;
    if (!isTokenPair(payload)) {
        throw new Error('Refresh response has invalid token pair');
    }

    applyTokenPair(payload);
    return payload;
};

export const refreshSessionTokens = async (): Promise<ITokenPair> => {
    if (inFlightRefresh) {
        return inFlightRefresh;
    }

    inFlightRefresh = refreshSessionTokensInternal().finally(() => {
        inFlightRefresh = null;
    });

    return inFlightRefresh;
};

export const fetchWithAccessToken = async (
    input: RequestInfo | URL,
    init?: RequestInit
): Promise<Response> => {
    const accessToken = localStorage.getItem('access_token');
    if (!accessToken) {
        throw new AuthExpiredError('Access token is missing');
    }

    return fetch(input, {
        ...init,
        headers: mergeHeadersWithToken(init?.headers, accessToken)
    });
};

export const fetchWithAccessTokenRetry = async (
    input: RequestInfo | URL,
    init?: RequestInit
): Promise<Response> => {
    const response = await fetchWithAccessToken(input, init);

    if (response.status !== 401) {
        return response;
    }

    await refreshSessionTokens();
    return fetchWithAccessToken(input, init);
};
