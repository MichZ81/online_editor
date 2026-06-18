import { useEditorStore } from 'modules/Editor/store/editorStore';
import { useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import type { IDashboardCard } from '../models';
import { mapProjectToCard } from '../utils';
import { useProjectsList } from './useProjectsList';

export const useDashboardProjects = () => {
    const navigate = useNavigate();
    const { projects, status } = useProjectsList();
    const setCurrentProject = useEditorStore((state) => state.setCurrentProject);
    const setNode = useEditorStore((state) => state.setNode);
    const projectCards = useMemo(() => projects.map(mapProjectToCard), [projects]);

    const handleOpenProject = useCallback((projectCard: IDashboardCard) => {
        setCurrentProject({
            id: projectCard.id,
            title: projectCard.title
        });
        setNode(null);
        navigate(`/graph/${projectCard.id}`);
    }, [navigate, setCurrentProject, setNode]);

    return {
        handleOpenProject,
        projectCards,
        status
    };
};
