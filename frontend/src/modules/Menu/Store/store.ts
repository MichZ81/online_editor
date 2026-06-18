import { create } from 'zustand';
import type { IMenuState } from '../models';

/** Начальное состояние данных меню. */
const MENU_STATE: Pick<IMenuState, 'showMenu' | 'x' | 'y'> = {
    showMenu: false,
    x: 0,
    y: 0
};

/** Хранилище данных меню (Zustand). */
const useMenuState = create<IMenuState>((set) => ({
    ...MENU_STATE,
    toggleMenu: (value, event) =>
        set((state) => ({
            showMenu: value,
            x: event?.clientX ?? state.x,
            y: event?.clientY ?? state.y
        }))
}));

export default useMenuState;
