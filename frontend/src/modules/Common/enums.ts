/** Статусы загрузки информации. */
export const EStatuses = {
    WAIT: 0,
    LOADING: 1,
    SUCCESS: 2,
    FAIL: 3
} as const;

export type EStatuses = (typeof EStatuses)[keyof typeof EStatuses];
