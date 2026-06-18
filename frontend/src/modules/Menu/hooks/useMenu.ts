import { message } from 'antd';
import type { MenuProps } from 'antd';
import { useCallback, useEffect } from 'react';
import type { MouseEvent as ReactMouseEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { getServerBaseUlr } from '../../../common/utils';
import { useEditorStore } from '../../Editor/store/editorStore';
import { useAccountDataStore } from '../../User/Store/store';
import { EUserUrls } from '../../User/consts';
import { AuthExpiredError, clearSession, refreshSessionTokens } from '../../User/utils/auth';
import type { IEditorLike, IUseMenuOptions, TMenuId } from '../models';
import useMenuState from '../Store/store';
import { EMenuIds } from '../consts';

const getCurrentEditor = (editor: unknown): IEditorLike | null => {
    if (!editor || typeof editor !== 'object') {
        return null;
    }

    const editorCandidate = editor as Partial<IEditorLike>;

    if (
        typeof editorCandidate.createShape !== 'function' ||
        typeof editorCandidate.addGrid !== 'function' ||
        typeof editorCandidate.deleteGrid !== 'function'
    ) {
        return null;
    }

    return editorCandidate as IEditorLike;
};

/**
 * Общий хук для логики меню: авторизация, навигация и действия dropdown.
 */
export const useMenu = (options: IUseMenuOptions = {}) => {
    const { trackRegistration = false } = options;
    const navigate = useNavigate();

    const editorInStore = useEditorStore((state) => state.editor);

    const accessToken = useAccountDataStore((state) => state.access_token ?? '');
    const refreshToken = useAccountDataStore((state) => state.refresh_token ?? '');
    const resetUser = useAccountDataStore((state) => state.reset);

    const showMenu = useMenuState((state) => state.showMenu);
    const x = useMenuState((state) => state.x);
    const y = useMenuState((state) => state.y);
    const toggleMenu = useMenuState((state) => state.toggleMenu);

    useEffect(() => {
        if (!trackRegistration) {
            return;
        }

        let active = true;

        const confirmStoredSession = async () => {
            await Promise.resolve();

            if (!active) {
                return;
            }

            const storedAccessToken = localStorage.getItem('access_token');
            const storedRefreshToken = localStorage.getItem('refresh_token');

            if (!storedAccessToken || !storedRefreshToken) {
                clearSession();
                return;
            }

            try {
                await refreshSessionTokens();
            } catch (error) {
                if (error instanceof AuthExpiredError) {
                    clearSession();
                    resetUser();
                    return;
                }

                console.error('Session confirmation failed:', error);
            }
        };

        const handleStorageChange = (event: StorageEvent) => {
            if (event.key === 'access_token' || event.key === 'refresh_token') {
                void confirmStoredSession();
            }
        };

        void confirmStoredSession();
        window.addEventListener('storage', handleStorageChange);
        return () => {
            active = false;
            window.removeEventListener('storage', handleStorageChange);
        };
    }, [resetUser, trackRegistration]);

    const isLoggedIn = Boolean(accessToken && refreshToken);

    const handleLoginClick = useCallback(() => {
        navigate('/login');
    }, [navigate]);

    const handleSignInClick = useCallback(() => {
        navigate('/sign-in');
    }, [navigate]);

    const handleLogOutClick = useCallback(async () => {
        const token = localStorage.getItem('access_token');

        try {
            await fetch(`${getServerBaseUlr()}/${EUserUrls.DELETE}`, {
                method: 'DELETE',
                headers: {
                    Authorization: `Bearer ${token ?? ''}`
                }
            });
        } catch (error) {
            console.error('Logout request failed:', error);
        } finally {
            clearSession();
            resetUser();
            navigate('/');
        }
    }, [navigate, resetUser]);

    const handleMenuClick = useCallback<NonNullable<MenuProps['onClick']>>(
        ({ key }) => {
            const menuId = key as TMenuId;
            const editor = getCurrentEditor(editorInStore as unknown);

            window.dispatchEvent(
                new CustomEvent('chertejik:menu-action', { detail: { menuId, x, y } })
            );

            if (menuId === EMenuIds.DASHBOARD) {
                navigate('/dashboard');
                toggleMenu(false);
                return;
            }

            if (!editor) {
                message.info('Переходим в редактор');
                navigate('/graph');
                toggleMenu(false);
                return;
            }

            const menuHash: Partial<Record<TMenuId, () => void>> = {
                [EMenuIds.DASHBOARD]: () => {
                    navigate('/dashboard');
                },
                [EMenuIds.SQUARE]: () => editor.createShape('Rect'),
                [EMenuIds.TEXT]: () => editor.createShape('Text'),
                [EMenuIds.GRID]: () => {
                    editor.snapMode = 'GRID';
                    editor.addGrid();
                },
                [EMenuIds.OBJECT]: () => {
                    editor.snapMode = 'OBJECT';
                },
                [EMenuIds.NONE]: () => {
                    editor.snapMode = 'NONE';
                    editor.deleteGrid();
                }
            };

            menuHash[menuId]?.();

            toggleMenu(false);
        },
        [editorInStore, navigate, toggleMenu, x, y]
    );

    const handleDropdownOpenChange = useCallback(
        (open: boolean) => {
            toggleMenu(open);
        },
        [toggleMenu]
    );

    const handleDropdownTriggerClick = useCallback(
        (event: ReactMouseEvent<HTMLElement>) => {
            toggleMenu(!showMenu, event.nativeEvent);
        },
        [showMenu, toggleMenu]
    );

    return {
        handleDropdownOpenChange,
        handleDropdownTriggerClick,
        handleLoginClick,
        handleLogOutClick,
        handleMenuClick,
        handleSignInClick,
        isLoggedIn,
        isRegistered: isLoggedIn,
        showMenu
    };
};
