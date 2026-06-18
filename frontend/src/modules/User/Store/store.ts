import { create } from 'zustand';
import type { IUserAccount } from '../models';

interface IUserState extends IUserAccount {
    isSignInSubmitting: boolean;
    reset: () => void;
    setMany: (data: Partial<IUserAccount>) => void;
    setSignInSubmitting: (value: boolean) => void;
    updateData: (key: keyof IUserAccount, value: string | boolean) => void;
}

/** Начальное состояние данных пользователя. */
export const USER_INITIAL_STATE: IUserAccount = {
    access_token: '',
    avatar: '',
    confirmPassword: '',
    email: '',
    emailConflictError: false,
    login: '',
    name: '',
    password: '',
    personalDataConsentAccepted: false,
    refresh_token: '',
    surname: ''
};

/** Хранилище данных аккаунта (Zustand). */
export const useAccountDataStore = create<IUserState>((set) => ({
    ...USER_INITIAL_STATE,
    isSignInSubmitting: false,
    reset: () =>
        set({
            ...USER_INITIAL_STATE,
            isSignInSubmitting: false
        }),
    setMany: (data) => set((state) => ({ ...state, ...data })),
    setSignInSubmitting: (value) => set({ isSignInSubmitting: value }),
    updateData: (key, value) =>
        set((state) => ({
            ...state,
            [key]: value
        }))
}));
