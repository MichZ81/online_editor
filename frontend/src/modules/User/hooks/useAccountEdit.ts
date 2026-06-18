import { message } from 'antd';
import type { FormProps } from 'antd';
import type { FormInstance } from 'antd/es/form';
import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getServerBaseUlr } from '../../../common/utils';
import { EUserUrls } from '../consts';
import type { IUserPublicAccountData, TUserPublicField } from '../models';
import { useAccountDataStore } from '../Store/store';
import { AuthExpiredError, clearSession, fetchWithAccessTokenRetry } from '../utils/auth';
import { createInitialsAvatar } from '../utils/avatar';
import { getPublicAccountDataFromStore, savePublicAccountData } from '../utils/accountData';

export type TAccountEditForm = IUserPublicAccountData;

const PUBLIC_ACCOUNT_FIELDS: readonly TUserPublicField[] = [
    'avatar',
    'email',
    'login',
    'name',
    'surname'
];

const normalizeFormValues = (values: TAccountEditForm): TAccountEditForm => {
    const normalizedValues = PUBLIC_ACCOUNT_FIELDS.reduce<TAccountEditForm>(
        (result, field) => ({
            ...result,
            [field]: typeof values[field] === 'string' ? values[field].trim() : ''
        }),
        {
            avatar: '',
            email: '',
            login: '',
            name: '',
            surname: ''
        }
    );

    return {
        ...normalizedValues,
        avatar: normalizedValues.avatar || createInitialsAvatar(normalizedValues)
    };
};

export const useAccountEdit = (
    form: FormInstance<TAccountEditForm>,
    open: boolean,
    onClose: () => void
) => {
    const navigate = useNavigate();
    const [isSubmitting, setIsSubmitting] = useState(false);
    const setMany = useAccountDataStore((state) => state.setMany);

    useEffect(() => {
        if (open) {
            form.setFieldsValue(getPublicAccountDataFromStore());
        }
    }, [form, open]);

    const handleValuesChange = useCallback<NonNullable<FormProps<TAccountEditForm>['onValuesChange']>>(
        () => undefined,
        []
    );

    const handleSubmit = useCallback(
        async (values: TAccountEditForm) => {
            setIsSubmitting(true);

            try {
                const normalizedValues = normalizeFormValues(values);
                const response = await fetchWithAccessTokenRetry(
                    `${getServerBaseUlr()}/${EUserUrls.UPDATE_USER_DATA}`,
                    {
                        method: 'PUT',
                        headers: {
                            'Content-Type': 'application/json;charset=utf-8'
                        },
                        body: JSON.stringify(normalizedValues)
                    }
                );

                const payload = (await response.json()) as Partial<IUserPublicAccountData> & {
                    error?: unknown;
                };

                if (!response.ok || payload.error) {
                    message.error('Не удалось сохранить данные аккаунта.');
                    return;
                }

                setMany(payload);
                savePublicAccountData(payload);
                message.success('Данные аккаунта сохранены.');
                onClose();
            } catch (error) {
                if (error instanceof AuthExpiredError) {
                    clearSession();
                    navigate('/login');
                    return;
                }

                console.error('Account update request failed:', error);
                message.error('Ошибка сети при сохранении аккаунта.');
            } finally {
                setIsSubmitting(false);
            }
        },
        [navigate, onClose, setMany]
    );

    const handleSave = useCallback(() => {
        form.submit();
    }, [form]);

    return {
        handleSave,
        handleSubmit,
        handleValuesChange,
        isSubmitting
    };
};
