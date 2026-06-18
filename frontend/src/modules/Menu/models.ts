/**
 * Состояние модуля меню.
 *
 * Хранит флаг открытия выпадающего меню и координаты последней точки взаимодействия,
 * чтобы можно было учитывать позицию пользовательского клика.
 */
export interface IMenuState {
    showMenu: boolean;
    x: number;
    y: number;
    toggleMenu: (value: boolean, event?: MouseEvent) => void;
}

/**
 * Минимальный контракт редактора, который нужен меню.
 *
 * Меню управляет только созданием фигур и режимом привязки, поэтому интерфейс содержит
 * только соответствующие поля и методы.
 */
export interface IEditorLike {
    snapMode: 'OBJECT' | 'GRID' | 'NONE';
    addGrid: () => void;
    createShape: (type: 'Rect' | 'Text') => void;
    deleteGrid: () => void;
}

/**
 * Идентификаторы действий пунктов меню.
 *
 * Значения совпадают с ключами пунктов выпадающего списка и используются
 * для выбора обработчика в логике меню.
 */
export type TMenuId = 'DASHBOARD' | 'SQUARE' | 'TEXT' | 'OBJECT' | 'GRID' | 'NONE';

/**
 * Параметры кастомного хука useMenu.
 *
 * Позволяет включать или отключать слежение за авторизацией пользователя
 * в зависимости от контекста использования хука.
 */
export interface IUseMenuOptions {
    trackRegistration?: boolean;
}
