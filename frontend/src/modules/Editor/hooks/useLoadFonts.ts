import { useEffect } from 'react';
import { EStatuses } from '../../Common/enums';
import { useFontsStore } from '../store/fontsStore';

/**
 * Загружает список шрифтов один раз и хранит его в zustand-store.
 */
interface IUseLoadFontsArgs {
    enabled?: boolean;
}

export const useLoadFonts = ({ enabled = true }: IUseLoadFontsArgs = {}) => {
    const status = useFontsStore((state) => state.status);
    const loadFonts = useFontsStore((state) => state.loadFonts);

    useEffect(() => {
        if (!enabled) {
            return;
        }

        if (status !== EStatuses.WAIT) {
            return;
        }

        void loadFonts();
    }, [enabled, loadFonts, status]);
};
