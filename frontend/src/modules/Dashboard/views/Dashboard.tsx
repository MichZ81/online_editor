import { useDashboard } from '../hooks/useDashboard';
import './Dashboard.css';
import { DashboardProjectsList } from './DashboardProjectsList';

/**
 * Дэшборд со списком проектов пользователя.
 */
export const Dashboard = () => {
    const {
        createProjectStatus,
        handleCreateProject,
        handleNavigateToGraph
    } = useDashboard();

    return (
        <DashboardProjectsList
            createProjectStatus={createProjectStatus}
            onCreateProject={handleCreateProject}
            onNavigateToGraph={handleNavigateToGraph}
        />
    );
};
