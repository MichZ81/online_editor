import React, { useCallback, useState } from 'react';
import { Avatar, Button, Flex, Layout, Tooltip, Typography } from 'antd';
import { LoginOutlined, LogoutOutlined, UserAddOutlined } from '@ant-design/icons';
import { AccountEditModal } from '../../User/views/AccountEditModal';
import { useAccountDataStore } from '../../User/Store/store';
import { createInitialsAvatar } from '../../User/utils/avatar';
import { useMenu } from '../hooks/useMenu';
import DropdownMenu from './DropdownMenu';

/**
 * Навигационная панель.
 */
export const NavBar: React.FC = () => {
    const { Header } = Layout;
    const { Title } = Typography;
    const [isAccountModalOpen, setIsAccountModalOpen] = useState(false);
    const { handleLoginClick, handleLogOutClick, handleSignInClick, isLoggedIn } = useMenu({
        trackRegistration: true
    });
    const avatar = useAccountDataStore((state) => state.avatar ?? '');
    const email = useAccountDataStore((state) => state.email);
    const login = useAccountDataStore((state) => state.login ?? '');
    const name = useAccountDataStore((state) => state.name);
    const surname = useAccountDataStore((state) => state.surname ?? '');
    const accountAvatar = avatar || createInitialsAvatar({ email, login, name, surname });

    const handleAccountEditOpen = useCallback(() => {
        setIsAccountModalOpen(true);
    }, []);

    const handleAccountEditClose = useCallback(() => {
        setIsAccountModalOpen(false);
    }, []);

    return (
        <>
            <Header className="nav-bar">
                <Flex align="center" gap={8}>
                    {isLoggedIn ? (
                        <DropdownMenu />
                    ) : (
                        <Title className="nav-bar-title" level={5}>
                            Вы не зарегистрированы в системе
                        </Title>
                    )}
                </Flex>

                <Flex align="center" gap={8}>
                    {!isLoggedIn ? (
                        <>
                            <Tooltip title="Вход">
                                <Button
                                    className="nav-bar-icon-button"
                                    icon={<LoginOutlined />}
                                    onClick={handleLoginClick}
                                    shape="circle"
                                    type="text"
                                />
                            </Tooltip>
                            <Tooltip title="Регистрация">
                                <Button
                                    className="nav-bar-icon-button"
                                    icon={<UserAddOutlined />}
                                    onClick={handleSignInClick}
                                    shape="circle"
                                    type="text"
                                />
                            </Tooltip>
                        </>
                    ) : (
                        <>
                            <Tooltip title="Редактировать аккаунт">
                                <Button
                                    className="nav-bar-icon-button"
                                    icon={(
                                        <Avatar
                                            className="nav-bar-account-avatar"
                                            size={24}
                                            src={accountAvatar}
                                        />
                                    )}
                                    onClick={handleAccountEditOpen}
                                    shape="circle"
                                    type="text"
                                />
                            </Tooltip>
                            <Tooltip title="Выход">
                                <Button
                                    className="nav-bar-icon-button"
                                    icon={<LogoutOutlined />}
                                    onClick={handleLogOutClick}
                                    shape="circle"
                                    type="text"
                                />
                            </Tooltip>
                        </>
                    )}
                </Flex>
            </Header>
            {isLoggedIn && (
                <AccountEditModal
                    onClose={handleAccountEditClose}
                    open={isLoggedIn && isAccountModalOpen}
                />
            )}
        </>
    );
};
