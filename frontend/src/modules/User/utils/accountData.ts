import type { IUserPublicAccountData, TUserPublicField } from '../models';
import { useAccountDataStore } from '../Store/store';

const USER_PUBLIC_DATA_STORAGE_KEY = 'user_public_data';

const PUBLIC_ACCOUNT_FIELDS: readonly TUserPublicField[] = [
    'avatar',
    'email',
    'login',
    'name',
    'surname'
];

const getStringField = (record: Record<string, unknown>, field: TUserPublicField) => {
    const value = record[field];
    return typeof value === 'string' ? value : '';
};

export const getPublicAccountDataFromStore = (): IUserPublicAccountData => {
    const state = useAccountDataStore.getState();

    return {
        avatar: state.avatar ?? '',
        email: state.email,
        login: state.login ?? '',
        name: state.name,
        surname: state.surname ?? ''
    };
};

export const readStoredPublicAccountData = (): Partial<IUserPublicAccountData> => {
    const storedValue = localStorage.getItem(USER_PUBLIC_DATA_STORAGE_KEY);

    if (!storedValue) {
        return {};
    }

    try {
        const parsedValue = JSON.parse(storedValue) as unknown;
        if (!parsedValue || typeof parsedValue !== 'object') {
            return {};
        }

        const record = parsedValue as Record<string, unknown>;
        return PUBLIC_ACCOUNT_FIELDS.reduce<Partial<IUserPublicAccountData>>(
            (result, field) => ({
                ...result,
                [field]: getStringField(record, field)
            }),
            {}
        );
    } catch (error) {
        console.error('Failed to read stored public account data:', error);
        return {};
    }
};

export const savePublicAccountData = (data: Partial<IUserPublicAccountData>) => {
    const currentData = readStoredPublicAccountData();
    const nextData = PUBLIC_ACCOUNT_FIELDS.reduce<Partial<IUserPublicAccountData>>(
        (result, field) => {
            const value = data[field] ?? currentData[field];
            return {
                ...result,
                [field]: typeof value === 'string' ? value : ''
            };
        },
        {}
    );

    localStorage.setItem(USER_PUBLIC_DATA_STORAGE_KEY, JSON.stringify(nextData));
};

export const restorePublicAccountData = () => {
    const storedData = readStoredPublicAccountData();
    if (!Object.keys(storedData).length) {
        return;
    }

    useAccountDataStore.getState().setMany(storedData);
};

export const clearPublicAccountData = () => {
    localStorage.removeItem(USER_PUBLIC_DATA_STORAGE_KEY);
};
