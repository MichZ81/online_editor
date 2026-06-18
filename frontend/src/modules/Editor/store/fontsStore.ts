import { apiKey, apiUrl } from 'common/utils';
import { EStatuses } from 'modules/Common/enums';
import type { IFont, IFontsStore, TFonts } from '../Models';
import { create } from 'zustand';

interface IFontsState extends IFontsStore {
    getFontByFamily: (family: string) => IFont | undefined;
    getFontList: () => string[];
    loadFonts: () => Promise<void>;
    reset: () => void;
}

const initialState: IFontsStore = {
    items: [],
    status: EStatuses.WAIT
};

export const useFontsStore = create<IFontsState>((set, get) => ({
    ...initialState,
    getFontByFamily: (family) => get().items.find((item) => item.family === family),
    getFontList: () => get().items.map((item) => item.family),
    loadFonts: async () => {
        if (get().status === EStatuses.LOADING) {
            return;
        }

        set({ status: EStatuses.LOADING });

        try {
            const response = await fetch(`${apiUrl}?key=${apiKey}`);
            const data = (await response.json()) as TFonts;

            set({
                items: data.items ?? [],
                status: EStatuses.SUCCESS
            });
        } catch (error) {
            console.error('Не удалось загрузить шрифты Google:', error);
            set({ status: EStatuses.FAIL });
        }
    },
    reset: () => set({ ...initialState })
}));
