import { Alert, Spin } from 'antd';
import { getServerBaseUlr } from 'common/utils';
import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import type { GetProjectResponseDto, ProjectDto, ProjectRealtimeDto } from '../../Dashboard/models';
import { EStatuses } from '../../Common/enums';
import { useAccountDataStore } from '../../User/Store/store';
import { AuthExpiredError, clearSession, fetchWithAccessTokenRetry } from '../../User/utils/auth';
import { startProjectRealtime, stopProjectRealtime } from '../EditorUtils/projectRealtime';
import { useEditorItem } from '../hooks';
import { useGraphAuth } from '../hooks/useGraphAuth';
import { useEditorStore } from '../store/editorStore';
import { ShapeSettings } from './ShapeSettings';
import './Graph.css';

const inFlightByProject = new Map<string, Promise<GetProjectResponseDto>>();

const toRecord = (value: unknown): Record<string, unknown> | null => {
    if (!value || typeof value !== 'object') {
        return null;
    }

    return value as Record<string, unknown>;
};

const getString = (value: unknown): string | undefined => {
    return typeof value === 'string' && value.trim() ? value.trim() : undefined;
};

const getProjectTitle = (project: ProjectDto): string | undefined => {
    const projectRecord = toRecord(project);
    const node = toRecord(project.node);

    return getString(projectRecord?.name) ?? getString(node?.name);
};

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

const loadProject = async (projectId: string): Promise<GetProjectResponseDto> => {
    const inFlight = inFlightByProject.get(projectId);

    if (inFlight) {
        return inFlight;
    }

    const request = (async () => {
        const response = await fetchWithAccessTokenRetry(`${getServerBaseUlr()}/project/${projectId}`, {
            method: 'GET'
        });

        if (!response.ok) {
            throw new Error(`Project request failed: ${response.status}`);
        }

        const payload = (await response.json()) as GetProjectResponseDto;
        if (!payload?.project?.id || !isRealtimePayload(payload?.realtime)) {
            throw new Error('Project payload is empty');
        }

        return payload;
    })();

    inFlightByProject.set(projectId, request);

    try {
        return await request;
    } finally {
        inFlightByProject.delete(projectId);
    }
};

/**
 * Экран графического редактора.
 */
export const Graph = () => {
    const navigate = useNavigate();
    const authStatus = useGraphAuth();
    const isAuthorized = authStatus === 'success';
    const { projectId } = useParams<{ projectId: string }>();
    const resetUser = useAccountDataStore((state) => state.reset);

    const setCurrentProject = useEditorStore((state) => state.setCurrentProject);
    const setNode = useEditorStore((state) => state.setNode);
    const setStatus = useEditorStore((state) => state.setStatus);
    const [wsState, setWsState] = useState<'connecting' | 'connected' | 'disconnected'>('disconnected');
    const [lastSavedAt, setLastSavedAt] = useState<string>('');
    const [saveState, setSaveState] = useState<'saving' | 'saved'>('saved');

    const { containerRef, status } = useEditorItem({
        enabled: isAuthorized,
        requireNodeForInit: Boolean(projectId)
    });

    useEffect(() => {
        if (!isAuthorized) {
            stopProjectRealtime();
            setWsState('disconnected');
            setSaveState('saved');
            return;
        }

        if (!projectId) {
            stopProjectRealtime();
            setWsState('disconnected');
            setSaveState('saved');
            setCurrentProject(null);
            setNode(null);
            setStatus(EStatuses.WAIT);
            return;
        }

        let active = true;

        const handleAuthExpired = () => {
            clearSession();
            resetUser();
            setStatus(EStatuses.FAIL);
            navigate('/login');
        };

        const fetchProject = async () => {
            try {
                setStatus(EStatuses.LOADING);
                const loadedResponse = await loadProject(projectId);

                if (!active) {
                    return;
                }

                setCurrentProject({
                    id: loadedResponse.project.id,
                    title: getProjectTitle(loadedResponse.project)
                });
                setNode(loadedResponse.project.node ?? null);
                setStatus(EStatuses.SUCCESS);

                startProjectRealtime({
                    projectId: loadedResponse.project.id,
                    realtime: loadedResponse.realtime,
                    onAuthExpired: handleAuthExpired,
                    onConnected: () => setWsState('connected'),
                    onProjectMissing: () => {
                        setCurrentProject({ id: projectId });
                        setStatus(EStatuses.FAIL);
                    },
                    onSaved: (savedAt) => {
                        setLastSavedAt(savedAt);
                    },
                    onSaveStateChange: setSaveState,
                    onSaveError: (message) => {
                        console.warn('Realtime save warning:', message);
                    },
                    onStateChange: setWsState
                });
            } catch (error) {
                console.error('Project load failed:', error);
                if (!active) {
                    return;
                }

                if (error instanceof AuthExpiredError) {
                    handleAuthExpired();
                    return;
                }

                stopProjectRealtime();
                setWsState('disconnected');
                setSaveState('saved');
                setNode(null);
                setCurrentProject({ id: projectId });
                setStatus(EStatuses.FAIL);
            }
        };

        void fetchProject();

        return () => {
            active = false;
            stopProjectRealtime();
            setWsState('disconnected');
            setSaveState('saved');
        };
    }, [isAuthorized, navigate, projectId, resetUser, setCurrentProject, setNode, setStatus]);

    if (authStatus === 'loading') {
        return (
            <div className="graph-status-wrap">
                <Spin description="Проверяем авторизацию..." />
            </div>
        );
    }

    if (authStatus === 'fail') {
        return (
            <div className="graph-status-wrap">
                <Alert title="Ошибка проверки авторизации" showIcon type="error" />
            </div>
        );
    }

    return (
        <div className="graph-page">
            {status === EStatuses.LOADING && (
                <div className="graph-status-wrap">
                    <Spin description="Идет загрузка проекта..." />
                </div>
            )}

            {status === EStatuses.FAIL && (
                <Alert
                    className="graph-load-alert"
                    title="Не удалось загрузить проект"
                    showIcon
                    type="warning"
                />
            )}
            <div className="graph-container" id="container" ref={containerRef}>
                Здесь будет реализован прототип графического онлайн-редактора
            </div>

            {status === EStatuses.SUCCESS && (
                <div className="graph-save-footer">
                    <span
                        className={`graph-save-dot ${
                            saveState === 'saving' || wsState !== 'connected'
                                ? 'graph-save-dot--saving'
                                : 'graph-save-dot--saved'
                        }`}
                    />
                    <span className="graph-save-text">
                        {saveState === 'saving' || wsState !== 'connected' ? 'Сохраняется' : 'Сохранено'}
                    </span>
                    {lastSavedAt ? <span className="graph-save-time">({lastSavedAt})</span> : null}
                </div>
            )}

            <ShapeSettings />
        </div>
    );
};
