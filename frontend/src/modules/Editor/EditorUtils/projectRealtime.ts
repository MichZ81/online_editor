import { getServerBaseUlr } from 'common/utils';
import type { GetProjectRealtimeResponseDto, ProjectRealtimeDto } from 'modules/Dashboard/models';
import { AuthExpiredError, fetchWithAccessToken, fetchWithAccessTokenRetry, refreshSessionTokens } from 'modules/User/utils/auth';

interface IServerConnectedMessage {
    type: 'connected';
    projectId: string;
    serverTime: string;
}

interface IServerSavedMessage {
    type: 'saved';
    projectId: string;
    savedAt: string;
}

interface IServerErrorMessage {
    type: 'error';
    code: number;
    text: string;
}

interface IServerPongMessage {
    type: 'pong';
}

type TServerWsMessage = IServerConnectedMessage | IServerSavedMessage | IServerErrorMessage | IServerPongMessage;

interface IRealtimeCallbacks {
    onAuthExpired?: () => void;
    onConnected?: () => void;
    onProjectMissing?: () => void;
    onSaveStateChange?: (state: 'saving' | 'saved') => void;
    onSaved?: (savedAt: string) => void;
    onSaveError?: (message: string) => void;
    onStateChange?: (state: 'connecting' | 'connected' | 'disconnected') => void;
}

interface IRealtimeStartPayload extends IRealtimeCallbacks {
    projectId: string;
    realtime: ProjectRealtimeDto;
}

const RECONNECT_DELAYS_MS = [1000, 2000, 4000, 8000, 15000] as const;
const PING_INTERVAL_MS = 25000;
const PROACTIVE_REFRESH_BUFFER_SEC = 60;
const SAVE_DEBOUNCE_MS = 250;

const isRealtimePayload = (payload: unknown): payload is ProjectRealtimeDto => {
    if (!payload || typeof payload !== 'object') {
        return false;
    }

    const candidate = payload as Partial<ProjectRealtimeDto>;
    return (
        candidate.transport === 'websocket' &&
        typeof candidate.url === 'string' &&
        typeof candidate.token === 'string' &&
        typeof candidate.expiresInSec === 'number'
    );
};

const isInvalidWsTokenError = (message: IServerErrorMessage) => {
    return message.code === 401 && message.text.toLowerCase().includes('invalid websocket token');
};

const toWsUrlWithToken = (rawUrl: string, token: string): string => {
    const normalizeProtocol = (url: URL) => {
        if (window.location.protocol === 'https:' && url.protocol === 'ws:') {
            url.protocol = 'wss:';
        }
    };

    try {
        const url = new URL(rawUrl);
        normalizeProtocol(url);
        url.searchParams.set('token', token);
        return url.toString();
    } catch {
        const baseWsUrl = getServerBaseUlr().replace(/^http/i, 'ws');
        const url = new URL(rawUrl, baseWsUrl);
        normalizeProtocol(url);
        url.searchParams.set('token', token);
        return url.toString();
    }
};

class ProjectRealtimeClient {
    private callbacks: IRealtimeCallbacks = {};
    private connectReady = false;
    private inFlightNode: unknown | null = null;
    private queuedNode: unknown | null = null;
    private projectId: string | null = null;
    private reconnectAttempt = 0;
    private reconnectInProgress = false;
    private reconnectTimer: number | null = null;
    private refreshTimer: number | null = null;
    private pingTimer: number | null = null;
    private saveDebounceTimer: number | null = null;
    private socket: WebSocket | null = null;
    private stopped = true;

    public start(payload: IRealtimeStartPayload) {
        this.stop();

        this.projectId = payload.projectId;
        this.callbacks = {
            onAuthExpired: payload.onAuthExpired,
            onConnected: payload.onConnected,
            onProjectMissing: payload.onProjectMissing,
            onSaveStateChange: payload.onSaveStateChange,
            onSaved: payload.onSaved,
            onSaveError: payload.onSaveError,
            onStateChange: payload.onStateChange
        };
        this.stopped = false;
        this.queuedNode = null;
        this.inFlightNode = null;
        this.connectReady = false;
        this.reconnectAttempt = 0;
        this.callbacks.onSaveStateChange?.('saved');

        this.openSocket(payload.realtime);
    }

    public stop() {
        this.stopped = true;
        this.projectId = null;
        this.connectReady = false;
        this.inFlightNode = null;
        this.queuedNode = null;
        this.reconnectInProgress = false;
        this.reconnectAttempt = 0;
        this.callbacks = {};
        this.clearTimers();
        this.detachSocket();
    }

    public queueNodeSave(node: unknown) {
        if (this.stopped || !this.projectId) {
            return;
        }

        this.queuedNode = node;
        this.notifySaveState();
        this.scheduleDebouncedFlush();
    }

    private clearTimers() {
        if (this.reconnectTimer) {
            window.clearTimeout(this.reconnectTimer);
            this.reconnectTimer = null;
        }

        if (this.refreshTimer) {
            window.clearTimeout(this.refreshTimer);
            this.refreshTimer = null;
        }

        if (this.pingTimer) {
            window.clearInterval(this.pingTimer);
            this.pingTimer = null;
        }

        if (this.saveDebounceTimer) {
            window.clearTimeout(this.saveDebounceTimer);
            this.saveDebounceTimer = null;
        }
    }

    private scheduleDebouncedFlush() {
        if (this.saveDebounceTimer) {
            window.clearTimeout(this.saveDebounceTimer);
        }

        this.saveDebounceTimer = window.setTimeout(() => {
            this.saveDebounceTimer = null;
            this.flushQueue();
        }, SAVE_DEBOUNCE_MS);
    }

    private detachSocket() {
        if (!this.socket) {
            return;
        }

        this.socket.onopen = null;
        this.socket.onmessage = null;
        this.socket.onerror = null;
        this.socket.onclose = null;

        if (
            this.socket.readyState === WebSocket.OPEN ||
            this.socket.readyState === WebSocket.CONNECTING
        ) {
            this.socket.close();
        }

        this.socket = null;
    }

    private schedulePing() {
        if (this.pingTimer) {
            window.clearInterval(this.pingTimer);
        }

        this.pingTimer = window.setInterval(() => {
            if (!this.socket || this.socket.readyState !== WebSocket.OPEN || this.stopped) {
                return;
            }

            this.socket.send(JSON.stringify({ type: 'ping' }));
        }, PING_INTERVAL_MS);
    }

    private scheduleProactiveRefresh(expiresInSec: number) {
        if (this.refreshTimer) {
            window.clearTimeout(this.refreshTimer);
            this.refreshTimer = null;
        }

        const timeoutMs = Math.max((expiresInSec - PROACTIVE_REFRESH_BUFFER_SEC) * 1000, 1000);
        this.refreshTimer = window.setTimeout(() => {
            void this.reconnectFromFreshBootstrap();
        }, timeoutMs);
    }

    private openSocket(realtime: ProjectRealtimeDto) {
        if (this.stopped) {
            return;
        }

        this.connectReady = false;
        this.callbacks.onStateChange?.('connecting');
        this.scheduleProactiveRefresh(realtime.expiresInSec);

        const wsUrl = toWsUrlWithToken(realtime.url, realtime.token);
        const socket = new WebSocket(wsUrl);
        this.socket = socket;

        socket.onopen = () => {
            // Fallback: считаем соединение готовым уже на onopen,
            // даже если сервер не прислал "connected".
            this.connectReady = true;
            this.callbacks.onConnected?.();
            this.callbacks.onStateChange?.('connected');
            this.schedulePing();
            this.flushQueue();
        };

        socket.onmessage = (event) => {
            let payload: TServerWsMessage;
            try {
                payload = JSON.parse(event.data as string) as TServerWsMessage;
            } catch {
                return;
            }

            void this.handleServerMessage(payload);
        };

        socket.onerror = () => {
            this.callbacks.onSaveError?.('Ошибка WebSocket-соединения');
        };

        socket.onclose = () => {
            this.connectReady = false;
            this.callbacks.onStateChange?.('disconnected');
            this.restoreInFlightToQueue();
            if (!this.stopped) {
                this.scheduleReconnect();
            }
        };
    }

    private async handleServerMessage(payload: TServerWsMessage) {
        if (payload.type === 'connected') {
            this.connectReady = true;
            this.reconnectAttempt = 0;
            this.callbacks.onConnected?.();
            this.callbacks.onStateChange?.('connected');
            this.flushQueue();
            return;
        }

        if (payload.type === 'saved') {
            this.inFlightNode = null;
            this.callbacks.onSaved?.(payload.savedAt);
            this.notifySaveState();
            this.flushQueue();
            return;
        }

        if (payload.type === 'pong') {
            return;
        }

        if (payload.code === 404) {
            const onProjectMissing = this.callbacks.onProjectMissing;
            this.stop();
            onProjectMissing?.();
            return;
        }

        if (isInvalidWsTokenError(payload)) {
            await this.reconnectFromFreshBootstrap(true);
            return;
        }

        this.callbacks.onSaveError?.(payload.text || 'Временная ошибка сохранения');
        this.restoreInFlightToQueue();
        this.scheduleReconnect();
    }

    private restoreInFlightToQueue() {
        if (this.inFlightNode === null) {
            return;
        }

        this.queuedNode = this.inFlightNode;
        this.inFlightNode = null;
        this.notifySaveState();
    }

    private notifySaveState() {
        const hasPending = this.queuedNode !== null || this.inFlightNode !== null || this.saveDebounceTimer !== null;
        this.callbacks.onSaveStateChange?.(hasPending ? 'saving' : 'saved');
    }

    private flushQueue() {
        if (this.stopped || !this.connectReady || !this.socket || this.socket.readyState !== WebSocket.OPEN) {
            return;
        }

        if (this.inFlightNode !== null || this.queuedNode === null) {
            return;
        }

        const nodeToSend = this.queuedNode;
        this.queuedNode = null;
        this.inFlightNode = nodeToSend;
        this.notifySaveState();

        try {
            this.socket.send(
                JSON.stringify({
                    type: 'save_node',
                    node: nodeToSend
                })
            );
        } catch (error) {
            console.error('WebSocket save failed:', error);
            this.restoreInFlightToQueue();
            this.scheduleReconnect();
        }
    }

    private scheduleReconnect() {
        if (this.reconnectTimer || this.stopped) {
            return;
        }

        const delay = RECONNECT_DELAYS_MS[Math.min(this.reconnectAttempt, RECONNECT_DELAYS_MS.length - 1)];
        this.reconnectAttempt += 1;

        this.reconnectTimer = window.setTimeout(() => {
            this.reconnectTimer = null;
            void this.reconnectFromFreshBootstrap();
        }, delay);
    }

    private async fetchRealtimeBootstrap(useRetryOn401 = true): Promise<ProjectRealtimeDto | null> {
        if (!this.projectId || this.stopped) {
            return null;
        }

        try {
            const requestUrl = `${getServerBaseUlr()}/project/${this.projectId}/realtime`;
            const response = useRetryOn401
                ? await fetchWithAccessTokenRetry(requestUrl, { method: 'GET' })
                : await fetchWithAccessToken(requestUrl, { method: 'GET' });

            if (response.status === 404) {
                const onProjectMissing = this.callbacks.onProjectMissing;
                this.stop();
                onProjectMissing?.();
                return null;
            }

            if (!response.ok) {
                throw new Error(`Realtime bootstrap request failed: ${response.status}`);
            }

            const payload = (await response.json()) as GetProjectRealtimeResponseDto;
            if (!isRealtimePayload(payload?.realtime)) {
                throw new Error('Realtime bootstrap payload is invalid');
            }

            return payload.realtime;
        } catch (error) {
            if (error instanceof AuthExpiredError) {
                const onAuthExpired = this.callbacks.onAuthExpired;
                this.stop();
                onAuthExpired?.();
                return null;
            }

            console.error('Realtime bootstrap failed:', error);
            return null;
        }
    }

    private async reconnectFromFreshBootstrap(forceRefreshTokens = false) {
        if (this.stopped || this.reconnectInProgress) {
            return;
        }

        this.reconnectInProgress = true;

        try {
            if (forceRefreshTokens) {
                await refreshSessionTokens();
            }

            const realtime = await this.fetchRealtimeBootstrap(!forceRefreshTokens);
            if (!realtime || this.stopped) {
                if (!this.stopped) {
                    this.scheduleReconnect();
                }
                return;
            }

            this.detachSocket();
            this.openSocket(realtime);
        } catch (error) {
            if (error instanceof AuthExpiredError) {
                const onAuthExpired = this.callbacks.onAuthExpired;
                this.stop();
                onAuthExpired?.();
                return;
            }

            console.error('Realtime reconnect failed:', error);
            this.scheduleReconnect();
        } finally {
            this.reconnectInProgress = false;
        }
    }
}

const projectRealtimeClient = new ProjectRealtimeClient();

export const startProjectRealtime = (payload: IRealtimeStartPayload) => {
    projectRealtimeClient.start(payload);
};

export const stopProjectRealtime = () => {
    projectRealtimeClient.stop();
};

export const queueProjectNodeSave = (node: unknown) => {
    projectRealtimeClient.queueNodeSave(node);
};
