import { message } from 'antd';
import type { FormProps, UploadProps } from 'antd';
import type { FormInstance } from 'antd/es/form';
import { EMPTY, Subject, defer, from } from 'rxjs';
import { catchError, finalize, switchMap, tap } from 'rxjs/operators';
import { useCallback, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { getServerBaseUlr } from '../../../common/utils';
import { useAccountDataStore } from '../Store/store';
import { EUserUrls } from '../consts';
import { createRandomAvatar, fileToDataUrl } from '../utils/avatar';

export interface ISignInForm {
    avatar?: string;
    confirmPassword: string;
    email: string;
    login?: string;
    name: string;
    password: string;
    personalDataConsentAccepted: boolean;
    surname?: string;
}

/**
 * Хук инкапсулирует работу SignIn-формы с user store.
 */
export const useSignin = (form: FormInstance<ISignInForm>) => {
    const navigate = useNavigate();
    const submit$ = useMemo(() => new Subject<ISignInForm>(), []);

    const email = useAccountDataStore((state) => state.email);
    const password = useAccountDataStore((state) => state.password);
    const confirmPassword = useAccountDataStore((state) => state.confirmPassword ?? '');
    const avatar = useAccountDataStore((state) => state.avatar ?? '');
    const login = useAccountDataStore((state) => state.login ?? '');
    const name = useAccountDataStore((state) => state.name);
    const personalDataConsentAccepted = useAccountDataStore((state) => state.personalDataConsentAccepted);
    const surname = useAccountDataStore((state) => state.surname ?? '');
    const hasEmailConflict = useAccountDataStore((state) => state.emailConflictError);
    const isSubmitting = useAccountDataStore((state) => state.isSignInSubmitting);
    const setSignInSubmitting = useAccountDataStore((state) => state.setSignInSubmitting);
    const updateData = useAccountDataStore((state) => state.updateData);

    useEffect(() => {
        form.setFieldsValue({
            avatar,
            confirmPassword,
            email,
            login,
            name,
            password,
            personalDataConsentAccepted,
            surname
        });
    }, [avatar, confirmPassword, email, form, login, name, password, personalDataConsentAccepted, surname]);

    const handleEmailChange = useCallback(() => {
        if (hasEmailConflict) {
            updateData('emailConflictError', false);
            form.validateFields(['email']).catch(() => undefined);
        }
    }, [form, hasEmailConflict, updateData]);

    const handleFormValuesChange = useCallback<NonNullable<FormProps<ISignInForm>['onValuesChange']>>(
        (changedValues) => {
            const entries = Object.entries(changedValues) as Array<
                [keyof ISignInForm, string | boolean | undefined]
            >;

            entries.forEach(([key, value]) => {
                const safeValue = typeof value === 'boolean' ? value : value ?? '';
                switch (key) {
                    case 'avatar':
                        updateData('avatar', safeValue);
                        break;
                    case 'confirmPassword':
                        updateData('confirmPassword', safeValue);
                        break;
                    case 'email':
                        updateData('email', safeValue);
                        break;
                    case 'login':
                        updateData('login', safeValue);
                        break;
                    case 'name':
                        updateData('name', safeValue);
                        break;
                    case 'password':
                        updateData('password', safeValue);
                        break;
                    case 'personalDataConsentAccepted':
                        updateData('personalDataConsentAccepted', safeValue);
                        break;
                    case 'surname':
                        updateData('surname', safeValue);
                        break;
                    default:
                        break;
                }
            });
        },
        [updateData]
    );

    const handleNameBlur = useCallback(() => {
        const values = form.getFieldsValue();
        const safeName = values.name?.trim() ?? '';

        if (!safeName || values.avatar) {
            return;
        }

        const nextAvatar = createRandomAvatar({
            email: values.email,
            login: values.login,
            name: safeName,
            surname: values.surname
        });

        form.setFieldValue('avatar', nextAvatar);
        updateData('avatar', nextAvatar);
    }, [form, updateData]);

    const handleAvatarUpload = useCallback<NonNullable<UploadProps['beforeUpload']>>(
        async (file) => {
            if (!file.type.startsWith('image/')) {
                message.error('Выберите файл изображения.');
                return false;
            }

            const avatarDataUrl = await fileToDataUrl(file);
            form.setFieldValue('avatar', avatarDataUrl);
            updateData('avatar', avatarDataUrl);
            return false;
        },
        [form, updateData]
    );

    const handleAvatarRemove = useCallback(() => {
        form.setFieldValue('avatar', '');
        updateData('avatar', '');
    }, [form, updateData]);

    useEffect(() => {
        const subscription = submit$
            .pipe(
                tap(() => setSignInSubmitting(true)),
                switchMap((values) =>
                    defer(() =>
                        fetch(`${getServerBaseUlr()}/${EUserUrls.SIGN_IN}`, {
                            method: 'PUT',
                            headers: {
                                'Content-Type': 'application/json;charset=utf-8'
                            },
                            body: JSON.stringify({
                                avatar: values.avatar || createRandomAvatar(values),
                                email: values.email,
                                login: values.login,
                                name: values.name,
                                password: values.password,
                                personalDataConsentAccepted: values.personalDataConsentAccepted,
                                surname: values.surname
                            })
                        })
                    ).pipe(
                        switchMap((response) =>
                            from(response.json() as Promise<{ error?: number | string }>)
                        ),
                        tap((payload) => {
                            if (!payload?.error) {
                                navigate('/login');
                                return;
                            }

                            if (payload.error === 409) {
                                updateData('emailConflictError', true);
                                form.validateFields(['email']).catch(() => undefined);
                                return;
                            }

                            message.error('Не удалось завершить регистрацию.');
                        }),
                        catchError((error) => {
                            console.error('Sign-in request failed:', error);
                            message.error('Ошибка сети при регистрации. Попробуйте позже.');
                            return EMPTY;
                        }),
                        finalize(() => setSignInSubmitting(false))
                    )
                )
            )
            .subscribe();

        return () => {
            subscription.unsubscribe();
        };
    }, [form, navigate, setSignInSubmitting, submit$, updateData]);

    const handleSubmit = useCallback(
        (values: ISignInForm) => {
            submit$.next(values);
        },
        [submit$]
    );

    return {
        handleAvatarRemove,
        handleAvatarUpload,
        handleEmailChange,
        handleFormValuesChange,
        handleNameBlur,
        handleSubmit,
        hasEmailConflict,
        isSubmitting
    };
};
