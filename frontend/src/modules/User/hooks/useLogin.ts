import { message } from 'antd';
import type { FormProps } from 'antd';
import type { FormInstance } from 'antd/es/form';
import { EMPTY, Subject, defer, from } from 'rxjs';
import { catchError, finalize, switchMap, tap } from 'rxjs/operators';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getServerBaseUlr } from '../../../common/utils';
import { EUserUrls } from '../consts';
import type { IUserAccount } from '../models';
import { useAccountDataStore } from '../Store/store';
import { savePublicAccountData } from '../utils/accountData';

export interface ILoginForm {
    email: string;
    password: string;
}

/**
 * Хук инкапсулирует работу Login-формы с user store.
 */
export const useLogin = (form: FormInstance<ILoginForm>) => {
    const navigate = useNavigate();
    const [isSubmitting, setIsSubmitting] = useState(false);
    const submit$ = useMemo(() => new Subject<ILoginForm>(), []);

    const userEmail = useAccountDataStore((state) => state.email);
    const userPassword = useAccountDataStore((state) => state.password);
    const setMany = useAccountDataStore((state) => state.setMany);
    const updateData = useAccountDataStore((state) => state.updateData);

    useEffect(() => {
        form.setFieldsValue({
            email: userEmail,
            password: userPassword
        });
    }, [form, userEmail, userPassword]);

    const handleFormValuesChange = useCallback<NonNullable<FormProps<ILoginForm>['onValuesChange']>>(
        (changedValues) => {
            if (typeof changedValues.email === 'string') {
                updateData('email', changedValues.email);
            }
            if (typeof changedValues.password === 'string') {
                updateData('password', changedValues.password);
            }
        },
        [updateData]
    );

    const handleLoginSuccess = useCallback(
        (payload: Partial<IUserAccount>) => {
            setMany(payload);
            savePublicAccountData(payload);

            if (payload.access_token) {
                localStorage.setItem('access_token', payload.access_token);
            }
            if (payload.refresh_token) {
                localStorage.setItem('refresh_token', payload.refresh_token);
            }
        },
        [setMany]
    );

    useEffect(() => {
        const subscription = submit$
            .pipe(
                tap(() => setIsSubmitting(true)),
                switchMap((values) =>
                    defer(() =>
                        fetch(`${getServerBaseUlr()}/${EUserUrls.LOGIN}`, {
                            method: 'POST',
                            headers: {
                                'Content-Type': 'application/json;charset=utf-8'
                            },
                            body: JSON.stringify({
                                email: values.email.toLowerCase(),
                                password: values.password
                            })
                        })
                    ).pipe(
                        switchMap((response) =>
                            from(
                                response.json() as Promise<
                                    Partial<IUserAccount> & {
                                        error?: number | string;
                                    }
                                >
                            )
                        ),
                        tap((payload) => {
                            if (payload.error === 401) {
                                navigate('/sign-in');
                                return;
                            }

                            if (!payload.error) {
                                handleLoginSuccess(payload);
                                navigate('/dashboard');
                                return;
                            }

                            message.error('Не удалось выполнить вход. Проверьте данные.');
                        }),
                        catchError((error) => {
                            console.error('Login request failed:', error);
                            message.error('Ошибка сети при входе. Попробуйте позже.');
                            return EMPTY;
                        }),
                        finalize(() => setIsSubmitting(false))
                    )
                )
            )
            .subscribe();

        return () => {
            subscription.unsubscribe();
        };
    }, [handleLoginSuccess, navigate, submit$]);

    const handleSubmit = useCallback(
        (values: ILoginForm) => {
            submit$.next(values);
        },
        [submit$]
    );

    return {
        handleFormValuesChange,
        handleSubmit,
        isSubmitting
    };
};
