import { Avatar, Button, Flex, Form, Input, Modal, Upload, message } from 'antd';
import { DeleteOutlined, UploadOutlined } from '@ant-design/icons';
import type { UploadProps } from 'antd';
import './AccountEditModal.css';
import { REQUIRED_USER_PUBLIC_FIELDS, type TUserPublicField } from '../../models';
import { useAccountEdit, type TAccountEditForm } from '../../hooks/useAccountEdit';
import { createInitialsAvatar, fileToDataUrl } from '../../utils/avatar';

interface IAccountEditModalProps {
    onClose: () => void;
    open: boolean;
}

interface IAccountFieldConfig {
    label: string;
    name: TUserPublicField;
    placeholder: string;
    type?: string;
}

const REQUIRED_FIELDS = new Set<TUserPublicField>(REQUIRED_USER_PUBLIC_FIELDS);

const ACCOUNT_FIELDS: readonly IAccountFieldConfig[] = [
    {
        label: 'Email',
        name: 'email',
        placeholder: 'email',
        type: 'email'
    },
    {
        label: 'Логин',
        name: 'login',
        placeholder: 'login'
    },
    {
        label: 'Имя',
        name: 'name',
        placeholder: 'name'
    },
    {
        label: 'Фамилия',
        name: 'surname',
        placeholder: 'surname'
    }
];

export const AccountEditModal = ({ onClose, open }: IAccountEditModalProps) => {
    const [form] = Form.useForm<TAccountEditForm>();
    const { handleSave, handleSubmit, handleValuesChange, isSubmitting } = useAccountEdit(
        form,
        open,
        onClose
    );
    const watchedValues = Form.useWatch([], form) ?? {};
    const avatar = watchedValues.avatar || createInitialsAvatar(watchedValues);

    const handleAvatarUpload: UploadProps['beforeUpload'] = async (file) => {
        if (!file.type.startsWith('image/')) {
            message.error('Выберите файл изображения.');
            return Upload.LIST_IGNORE;
        }

        const avatarDataUrl = await fileToDataUrl(file);
        form.setFieldValue('avatar', avatarDataUrl);
        return false;
    };

    const handleAvatarRemove = () => {
        form.setFieldValue('avatar', '');
    };

    return (
        <Modal
            cancelText="Отмена"
            confirmLoading={isSubmitting}
            onCancel={onClose}
            onOk={handleSave}
            okText="Сохранить"
            open={open}
            title="Редактирование аккаунта"
            width={820}
        >
            <Form
                className="account-edit-form"
                form={form}
                layout="vertical"
                onFinish={handleSubmit}
                onValuesChange={handleValuesChange}
            >
                <Form.Item name="avatar" hidden>
                    <Input />
                </Form.Item>

                <Flex align="center" className="account-edit-avatar-row" gap={16}>
                    <Avatar className="account-edit-avatar" shape="square" size={96} src={avatar} />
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
                </Flex>

                {ACCOUNT_FIELDS.map((field) => (
                    <Form.Item
                        key={field.name}
                        label={field.label}
                        name={field.name}
                        rules={[
                            {
                                required: REQUIRED_FIELDS.has(field.name),
                                message: 'Обязательное поле'
                            },
                            ...(field.type === 'email'
                                ? [{ type: 'email' as const, message: 'Некорректный email' }]
                                : [])
                        ]}
                    >
                        <Input placeholder={field.placeholder} type={field.type} />
                    </Form.Item>
                ))}
            </Form>
        </Modal>
    );
};
