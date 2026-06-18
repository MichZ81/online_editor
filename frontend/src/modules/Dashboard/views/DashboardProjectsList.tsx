import type { ReactNode } from 'react';
import { Alert, Button, Flex, Spin, Typography } from 'antd';
import { ProjectStatus, type TProjectStatus } from '../consts';
import { useDashboardProjects } from '../hooks/useDashboardProjects';
import type { TProjectsStatus } from '../models';
import { CreateProjectCard } from './CreateProjectCard';
import { OpenProjectCard } from './OpenProjectCard';

interface IDashboardProjectsListProps {
    createProjectStatus: TProjectStatus;
    onCreateProject: () => void;
    onNavigateToGraph: () => void;
}

export const DashboardProjectsList = ({
    createProjectStatus,
    onCreateProject,
    onNavigateToGraph
}: IDashboardProjectsListProps) => {
    const { handleOpenProject, projectCards, status } = useDashboardProjects();

    const successView = (
        <div className="dashboard-page">
            {createProjectStatus === ProjectStatus.FAIL && (
                <Alert
                    className="dashboard-open-alert"
                    description="Попробуйте еще раз. Если ошибка повторится, проверьте доступность бэкенда."
                    message="Не удалось создать проект"
                    showIcon
                    type="error"
                />
            )}

            <Flex align="start" gap={12} vertical>
                <Typography.Title className="dashboard-title" level={4}>
                    Dashboard
                </Typography.Title>
                <Typography.Text>
                    Закреплено проектов: <strong>{projectCards.length}</strong>
                </Typography.Text>
            </Flex>

            {projectCards.length === 0 && (
                <Alert
                    className="dashboard-empty-alert"
                    description="Проекты не найдены. Создайте новый проект и возвращайтесь сюда."
                    message="Список проектов пока пуст"
                    showIcon
                    type="info"
                />
            )}

            <div className="dashboard-grid">
                <CreateProjectCard
                    createProjectStatus={createProjectStatus}
                    onCreateProject={onCreateProject}
                />

                {projectCards.map((projectCard) => (
                    <OpenProjectCard
                        handleOpenProject={handleOpenProject}
                        key={projectCard.id}
                        projectCard={projectCard}
                    />
                ))}
            </div>
        </div>
    );

    const dashboardViewByStatus: Record<TProjectsStatus, ReactNode> = {
        loading: (
            <div className="graph-status-wrap">
                <Spin description="Загружаем список проектов..." />
            </div>
        ),
        fail: (
            <div className="graph-status-wrap">
                <Alert
                    title="Не удалось загрузить список проектов"
                    description="Проверьте авторизацию и доступность сервера."
                    showIcon
                    type="warning"
                />
                <Button onClick={onNavigateToGraph} type="link">
                    Перейти
                </Button>
            </div>
        ),
        success: successView
    };

    return dashboardViewByStatus[status];
};
