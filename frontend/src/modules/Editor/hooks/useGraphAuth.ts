import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAccountDataStore } from '../../User/Store/store';
import { AuthExpiredError, clearSession, refreshSessionTokens } from '../../User/utils/auth';
import type { TRequestStatus } from '../Models';

/**
 * Проверяет авторизацию перед инициализацией редактора.
 */
export const useGraphAuth = () => {
    const navigate = useNavigate();
    const [status, setStatus] = useState<TRequestStatus>('loading');

    const resetUser = useAccountDataStore((state) => state.reset);

    useEffect(() => {
        let active = true;

        const bootstrap = async () => {
            const accessToken = localStorage.getItem('access_token');
            const refreshToken = localStorage.getItem('refresh_token');
            if (!accessToken && !refreshToken) {
                clearSession();
                resetUser();
                navigate('/');
                return;
            }

            try {
                await refreshSessionTokens();
                if (active) {
                    setStatus('success');
                }
            } catch (error) {
                console.error('Graph auth bootstrap failed:', error);
                if (!active) {
                    return;
                }

                if (error instanceof AuthExpiredError) {
                    clearSession();
                    resetUser();
                    navigate('/login');
                    return;
                }

                setStatus('fail');
            }
        };

        void bootstrap();

        return () => {
            active = false;
        };
    }, [navigate, resetUser]);

    return status;
};

