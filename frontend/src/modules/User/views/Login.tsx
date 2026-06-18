import { LockOutlined, MailOutlined } from '@ant-design/icons';
import { Button, Card, Form, Input, Typography } from 'antd';
import { useLogin, type ILoginForm } from '../hooks/useLogin';
import { getValidationRules } from '../utils';

const EMAIL_REGEX = /.+@.+\..+/i;
const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)[a-zA-Z\d]{10,}$/;

/**
 * Страница входа пользователя.
 */
export const Login = () => {
    const [form] = Form.useForm<ILoginForm>();
    const { handleFormValuesChange, handleSubmit, isSubmitting } = useLogin(form);

    const emailValue = Form.useWatch('email', form);
    const passwordValue = Form.useWatch('password', form);
    const isSubmitDisabled = !emailValue || !passwordValue;

    return (
        <Card className="auth-card auth-card-login">
            <Typography.Title level={3}>Вход</Typography.Title>

            <Form
                form={form}
                layout="vertical"
                onFinish={handleSubmit}
                onValuesChange={handleFormValuesChange}
            >
                <Form.Item
                    label="Email"
                    name="email"
                    rules={getValidationRules(
                        true,
                        'Обязательное поле',
                        EMAIL_REGEX,
                        'Некорректный email'
                    )}
                >
                    <Input placeholder="email" prefix={<MailOutlined />} type="email" />
                </Form.Item>

                <Form.Item
                    label="Password"
                    name="password"
                    rules={getValidationRules(
                        true,
                        'Обязательное поле',
                        PASSWORD_REGEX,
                        'Некорректный пароль'
                    )}
                >
                    <Input.Password placeholder="password" prefix={<LockOutlined />} />
                </Form.Item>

                <Button
                    disabled={isSubmitDisabled}
                    htmlType="submit"
                    loading={isSubmitting}
                    type="primary"
                >
                    Вход
                </Button>
            </Form>
        </Card>
    );
};
