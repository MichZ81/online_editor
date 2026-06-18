import { randomNameLeft, randomNameRight } from "./consts";
import type { IDashboardCard, ProjectDto } from "./models";

/** 
 * Утилита преобразования значения в запись.
 * @param value - Передаваемое значение.
 * @returns Record<string, unknown> | null
 */
export const toRecord = (value: unknown): Record<string, unknown> | null => {
    if (!value || typeof value !== 'object') {
        return null;
    }

    return value as Record<string, unknown>;
};

/**
 * Утилита получения строки.
 * @param value - передаваемое значение.
 * @returns string | undefined
 */
export const getString = (value: unknown): string | undefined => {
    return typeof value === 'string' && value.trim() ? value.trim() : undefined;
};


export const getSeed = (value: string): number => {
    let seed = 0;
    for (let i = 0; i < value.length; i++) {
        seed = (seed * 31 + value.charCodeAt(i)) % 100000;
    }
    return seed;
};

export const getRandomProjectName = (projectId: string) => {
    const seed = getSeed(projectId);
    const left = randomNameLeft[seed % randomNameLeft.length];
    const right = randomNameRight[Math.floor(seed / 7) % randomNameRight.length];
    return `${left} ${right}`;
};

export const mapProjectToCard = (project: ProjectDto): IDashboardCard => {
    const node = toRecord(project.node);
    const projectRecord = toRecord(project);

    const nameFromProject = getString(projectRecord?.name);
    const nameFromNode = getString(node?.name);
    const previewFromProject = getString(projectRecord?.preview);
    const previewFromNode = getString(node?.preview);

    const resolvedName = nameFromProject ?? nameFromNode;
    const resolvedPreview = previewFromProject ?? previewFromNode;

    const title = resolvedName ?? getRandomProjectName(project.id);
    const preview = resolvedName && resolvedPreview ? resolvedPreview : undefined;

    return {
        id: project.id,
        preview,
        title
    };
};

export const getCreatedProjectId = (payload: unknown): string | null => {
    if (!payload || typeof payload !== 'object') {
        return null;
    }

    const candidate = payload as {
        id?: unknown;
        project?: {
            id?: unknown;
        };
    };

    if (typeof candidate.id === 'string' && candidate.id.trim()) {
        return candidate.id.trim();
    }

    if (typeof candidate.project?.id === 'string' && candidate.project.id.trim()) {
        return candidate.project.id.trim();
    }

    return null;
};
