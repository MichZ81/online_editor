import { Card, Flex, Image, Typography } from 'antd';
import type { IDashboardCard } from '../models';

interface IOpenProjectCardProps {
    handleOpenProject: (projectCard: IDashboardCard) => void;
    projectCard: IDashboardCard;
}

export const OpenProjectCard = ({ handleOpenProject, projectCard }: IOpenProjectCardProps) => (
    <Card
        className="dashboard-project-card"
        onClick={() => handleOpenProject(projectCard)}
    >
        <Flex gap={12} vertical>
            {projectCard.preview && (
                <Image
                    alt={projectCard.title}
                    className="dashboard-project-preview"
                    preview={false}
                    src={projectCard.preview}
                />
            )}
            <Typography.Text className="dashboard-project-title" strong>
                {projectCard.title}
            </Typography.Text>
        </Flex>
    </Card>
);
