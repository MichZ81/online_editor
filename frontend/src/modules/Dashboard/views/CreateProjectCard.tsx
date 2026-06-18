import { Card, Flex, Spin, Typography } from 'antd';
import { ProjectStatus, type TProjectStatus } from '../consts';

interface ICreateProjectCardProps {
    createProjectStatus: TProjectStatus;
    onCreateProject: () => void;
}

export const CreateProjectCard = ({ createProjectStatus, onCreateProject }: ICreateProjectCardProps) => {
    const isCreatingProject = createProjectStatus === ProjectStatus.LOADING;

    return (
        <Card
            className="dashboard-project-card dashboard-create-card"
            loading={isCreatingProject}
            onClick={onCreateProject}
        >
            <Flex align="center" gap={12} justify="center" vertical>
                {isCreatingProject ? (
                    <Spin size="small" />
                ) : (
                    <Typography.Text className="dashboard-create-plus">+</Typography.Text>
                )}
                <Typography.Text strong>
                    {isCreatingProject ? 'Создаем проект...' : 'Создать проект'}
                </Typography.Text>
            </Flex>
        </Card>
    );
};
