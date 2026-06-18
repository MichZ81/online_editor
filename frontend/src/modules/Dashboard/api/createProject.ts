import { getServerBaseUlr } from 'common/utils';
import { fetchWithAccessTokenRetry } from 'modules/User/utils/auth';
import type { CreateProjectResponseDto } from '../models';
import { getCreatedProjectId } from '../utils';

export const createProject = async (): Promise<string> => {
    const response = await fetchWithAccessTokenRetry(`${getServerBaseUlr()}/project`, {
        method: 'PUT',
        headers: {
            'Content-Type': 'application/json;charset=utf-8'
        },
        body: JSON.stringify({
            node: {
                name: 'New project',
                objects: []
            }
        })
    });

    if (!response.ok) {
        throw new Error(`Create project request failed: ${response.status}`);
    }

    const payload = (await response.json()) as CreateProjectResponseDto;
    const createdProjectId = getCreatedProjectId(payload);

    if (!createdProjectId) {
        throw new Error('Create project payload is empty');
    }

    return createdProjectId;
};
