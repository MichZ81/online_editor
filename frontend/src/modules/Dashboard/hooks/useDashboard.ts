import { useEditorStore } from 'modules/Editor/store/editorStore';
import { AuthExpiredError, clearSession } from 'modules/User/utils/auth';
import { useCallback, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { createProject } from '../api/createProject';
import { ProjectStatus, type TProjectStatus } from '../consts';

export const useDashboard = () => {
    const navigate = useNavigate();
    const setCurrentProject = useEditorStore((state) => state.setCurrentProject);
    const setNode = useEditorStore((state) => state.setNode);
    const [createProjectStatus, setCreateProjectStatus] = useState<TProjectStatus>(ProjectStatus.IDLE);

    const handleNavigateToGraph = useCallback(() => {
        setCurrentProject(null);
        setNode(null);
        navigate('/graph');
    }, [navigate, setCurrentProject, setNode]);

    const handleCreateProject = useCallback(async () => {
        if (createProjectStatus === ProjectStatus.LOADING) {
            return;
        }

        setCreateProjectStatus(ProjectStatus.LOADING);

        try {
            const createdProjectId = await createProject();

            setCurrentProject({
                id: createdProjectId,
                title: 'New project'
            });
            setNode(null);
            setCreateProjectStatus(ProjectStatus.IDLE);
            navigate(`/graph/${createdProjectId}`);
        } catch (error) {
            console.error('Project create failed:', error);
            if (error instanceof AuthExpiredError) {
                clearSession();
                navigate('/login');
                return;
            }

            setCreateProjectStatus(ProjectStatus.FAIL);
        }
    }, [createProjectStatus, navigate, setCurrentProject, setNode]);

    return {
        createProjectStatus,
        handleCreateProject,
        handleNavigateToGraph
    };
};
