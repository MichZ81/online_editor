import { Avatar, Button, Card, Checkbox, Flex, Form, Input, Typography, Upload } from 'antd';
import { DeleteOutlined, UploadOutlined } from '@ant-design/icons';
import './SignIn.css';
import { useSignin, type ISignInForm } from '../hooks/useSignin';
import { createInitialsAvatar } from '../utils/avatar';
import { getServerBaseUlr } from '../../../common/utils';

const EMAIL_REGEX = /.+@.+\..+/i;
const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)[a-zA-Z\d]{10,}$/;

/**
 * Страница регистрации пользователя.
 */
export const SignIn = () => {
    const [form] = Form.useForm<ISignInForm>();
    const {
        handleAvatarRemove,
        handleAvatarUpload,
        handleEmailChange,
        handleFormValuesChange,
        handleNameBlur,
        handleSubmit,
        hasEmailConflict,
        isSubmitting
    } = useSignin(form);
    const watchedValues = Form.useWatch([], form) ?? {};
    const avatar = watchedValues.avatar || createInitialsAvatar(watchedValues);
    const consentDocumentUrl = `${getServerBaseUlr()}/documents/personal-data-consent`;
    const isConsentAccepted = Boolean(watchedValues.personalDataConsentAccepted);

    return (
        <Card className="auth-card auth-card-signin">
            <Typography.Title level={3}>Регистрация</Typography.Title>

            <Form
                form={form}
                layout="vertical"
                onFinish={handleSubmit}
                onValuesChange={handleFormValuesChange}
            >
                <Form.Item name="avatar" hidden>
                    <Input />
                </Form.Item>

                <Flex align="center" gap={12} wrap>
                    <Avatar shape="square" size={72} src={avatar} />
                    <Flex gap={8} wrap>
                        <Upload
                            accept="image/*"
                            beforeUpload={handleAvatarUpload}
                            maxCount={1}
                            showUploadList={false}
                        >
                            <Button icon={<UploadOutlined />}>Загрузить картинку</Button>
                        </Upload>
                        <Button icon={<DeleteOutlined />} onClick={handleAvatarRemove}>
                            Удалить
                        </Button>
                    </Flex>
                    <Typography.Text type="secondary">
                        Если не выбрать картинку, аватар будет создан после ввода имени
                    </Typography.Text>
                </Flex>

                <Form.Item
                    label="Email"
                    name="email"
                    rules={[
                        { required: true, message: 'Обязательное поле' },
                        { pattern: EMAIL_REGEX, message: 'Некорректный email' },
                        {
                            validator: async () => {
                                if (hasEmailConflict) {
                                    throw new Error('Пользователь с таким адресом уже зарегистрирован');
                                }
                            }
                        }
                    ]}
                >
                    <Input onChange={handleEmailChange} placeholder="email" type="email" />
                </Form.Item>

                <Form.Item
                    extra="Пароль должен быть не короче 10 символов, содержать заглавные и строчные латинские буквы, а также цифры"
                    label="Пароль"
                    name="password"
                    rules={[
                        { required: true, message: 'Обязательное поле' },
                        {
                            pattern: PASSWORD_REGEX,
                            message: 'Пароль должен содержать заглавные и строчные латинские буквы и цифры'
                        }
                    ]}
                >
                    <Input.Password placeholder="password" />
                </Form.Item>

                <Form.Item
                    dependencies={['password']}
                    label="Подтвердить пароль"
                    name="confirmPassword"
                    rules={[
                        { required: true, message: 'Обязательное поле' },
                        ({ getFieldValue }) => ({
                            validator(_, value: string) {
                                if (!value || getFieldValue('password') === value) {
                                    return Promise.resolve();
                                }
                                return Promise.reject(new Error('Подтверждение не совпадает с паролем'));
                            }
                        })
                    ]}
                >
                    <Input.Password placeholder="password" />
                </Form.Item>

                <Form.Item label="Логин" name="login">
                    <Input placeholder="login" />
                </Form.Item>

                <Form.Item
                    label="Имя"
                    name="name"
                    rules={[{ required: true, message: 'Обязательное поле' }]}
                >
                    <Input onBlur={handleNameBlur} placeholder="name" />
                </Form.Item>

                <Form.Item label="Фамилия" name="surname">
                    <Input placeholder="surname" />
                </Form.Item>

                <Form.Item
                    className="signin-consent"
                    name="personalDataConsentAccepted"
                    rules={[
                        {
                            validator: async (_, value: boolean) => {
                                if (value) {
                                    return;
                                }

                                throw new Error('Необходимо подтвердить согласие на обработку персональных данных');
                            }
                        }
                    ]}
                    valuePropName="checked"
                >
                    <Checkbox>
                        Я ознакомился с{' '}
                        <a download href={consentDocumentUrl} rel="noreferrer" target="_blank">
                            согласием на хранение и обработку персональных данных
                        </a>{' '}
                        и принимаю его условия
                    </Checkbox>
                </Form.Item>

                <Button disabled={!isConsentAccepted} htmlType="submit" loading={isSubmitting} type="primary">
                    Регистрация
                </Button>
            </Form>
        </Card>
    );
};
