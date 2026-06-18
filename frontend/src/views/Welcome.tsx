import { Col, Row, Typography } from 'antd';

/**
 * Приветственная страница приложения.
 */
export const Welcome = () => {
    return (
        <div className="welcome-page">
            <Row align="top" className="welcome-row" gutter={[0, 0]}>
                <Col span={24}>
                    <Typography.Title className="welcome-title" level={2}>
                        Добро пожаловать в редактор для веб-дизайна.
                    </Typography.Title>
                </Col>
            </Row>

            <Row align="top" className="welcome-row" gutter={[0, 0]}>
                <Col span={24}>
                    <Typography.Text strong>
                        Пожалуйста, войдите в систему, или зарегистрируйтесь.
                    </Typography.Text>
                </Col>
            </Row>
        </div>
    );
};
