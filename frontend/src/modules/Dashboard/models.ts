export interface ProjectDto {
    id: string;
    userId: string;
    name?: string;
    preview?: string;
    node: unknown;
}

export interface GetProjectsResponseDto {
    projects: ProjectDto[];
}

export interface GetProjectResponseDto {
    project: ProjectDto;
    realtime: ProjectRealtimeDto;
}

export interface ProjectRealtimeDto {
    transport: 'websocket';
    url: string;
    token: string;
    expiresInSec: number;
}

export interface GetProjectRealtimeResponseDto {
    realtime: ProjectRealtimeDto;
}

export interface CreateProjectResponseDto {
    id: string;
}

export type TProjectsStatus = 'loading' | 'success' | 'fail';

export interface IDashboardCard {
    id: string;
    preview?: string;
    title: string;
}