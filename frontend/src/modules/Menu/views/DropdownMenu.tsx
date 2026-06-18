import React, { useMemo } from 'react';
import { Button, Dropdown } from 'antd';
import { MenuOutlined } from '@ant-design/icons';
import { useMenu } from '../hooks/useMenu';
import { MENU_STRUCTURE } from '../menu';

/**
 * Выпадающее меню действий редактора.
 */
const DropdownMenu: React.FC = () => {
    const menuItems = useMemo(() => MENU_STRUCTURE, []);
    const { handleDropdownOpenChange, handleDropdownTriggerClick, handleMenuClick, showMenu } =
        useMenu();

    return (
        <Dropdown
            menu={{ items: menuItems, onClick: handleMenuClick }}
            onOpenChange={handleDropdownOpenChange}
            open={showMenu}
            trigger={['click']}
        >
            <Button
                aria-label="Открыть меню"
                className="nav-bar-icon-button"
                icon={<MenuOutlined />}
                onClick={handleDropdownTriggerClick}
                shape="circle"
                type="text"
            />
        </Dropdown>
    );
};

export default DropdownMenu;
