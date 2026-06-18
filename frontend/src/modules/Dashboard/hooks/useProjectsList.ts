import { useEffect, useState } from 'react';
import { getServerBaseUlr } from 'common/utils';
import type { GetProjectsResponseDto, ProjectDto, TProjectsStatus } from '../models';

let cachedProjects: ProjectDto[] | null = null;
let cachedToken: string | null = null;
let inFlightRequest: Promise<ProjectDto[]> | null = null;
let inFlightToken: string | null = null;

const loadProjects = async (accessToken: string): Promise<ProjectDto[]> => {
    if (cachedProjects && cachedToken === accessToken) {
        return cachedProjects;
    }

    if (inFlightRequest && inFlightToken === accessToken) {
        return inFlightRequest;
    }

    inFlightToken = accessToken;
    inFlightRequest = (async () => {
        const response = await fetch(`${getServerBaseUlr()}/projects`, {
            method: 'GET',
            headers: {
                Authorization: `Bearer ${accessToken}`
            }
        });

        if (!response.ok) {
            throw new Error(`Projects request failed: ${response.status}`);
        }

        const payload = (await response.json()) as GetProjectsResponseDto;
        const projects = Array.isArray(payload.projects) ? payload.projects : [];
        cachedProjects = projects;
        cachedToken = accessToken;

        return projects;
    })();

    try {
        return await inFlightRequest;
    } finally {
        inFlightRequest = null;
        inFlightToken = null;
    }
};

/**
 * Загружает список проектов текущего пользователя.
 */
export const useProjectsList = () => {
    const [projects, setProjects] = useState<ProjectDto[]>([]);
    const [status, setStatus] = useState<TProjectsStatus>('loading');

    useEffect(() => {
        let active = true;

        const fetchProjects = async () => {
            const accessToken = localStorage.getItem('access_token');
            if (!accessToken) {
                if (active) {
                    setProjects([]);
                    setStatus('fail');
                }
                return;
            }

            try {
                const projectsPayload = await loadProjects(accessToken);
                if (!active) {
                    return;
                }

                setProjects(projectsPayload);
                setStatus('success');
            } catch (error) {
                console.error('Projects list load failed:', error);
                if (active) {
                    setProjects([]);
                    setStatus('fail');
                }
            }
        };

        void fetchProjects();

        return () => {
            active = false;
        };
    }, []);

    return {
        projects,
        status
    };
};
