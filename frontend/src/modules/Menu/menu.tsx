
import type { MenuProps } from 'antd';
import {
    AppstoreOutlined,
    BorderOutlined,
    FontSizeOutlined,
    RadiusUprightOutlined,
    TableOutlined
} from '@ant-design/icons';

export const MENU_STRUCTURE: Required<MenuProps>['items'] = [
    {
        key: 'DASHBOARD',
        label: 'К проектам',
        icon: <AppstoreOutlined />
    },
    {
        key: 'add',
        label: 'Добавить',
        children: [
            { key: 'SQUARE', label: 'Прямоугольник', icon: <BorderOutlined /> },
            { key: 'TEXT', label: 'Текст', icon: <FontSizeOutlined /> }
        ]
    },
    {
        key: 'snap',
        label: 'Привязать',
        children: [
            { key: 'GRID', label: 'По сетке', icon: <TableOutlined /> },
            { key: 'OBJECT', label: 'По центру и краям', icon: <RadiusUprightOutlined /> },
            { key: 'NONE', label: 'Отключить привязку' }
        ]
    }
];
