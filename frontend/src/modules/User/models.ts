/** 
 * Интерфейс пользователя среды.
 * [access_token] - Токен пользователя.
 * emailConflictError - Ошибка конфликта адресов email
 * [login] - Никнейм. Может быть заменен адресом электронной почты.
 * password - Пароль.
 * [confirmPassword] - Подтверждение пароля.
 * name - Имя пользователя.
 * [surname] - Фамилия пользователя.
 * email - Электронная почта.
 * [avatar] - Аватар пользователя.
 * [refresh_token] - Токен обновления.
 * personalDataConsentAccepted - Согласие на обработку персональных данных.
 */
export interface IUserAccount {
    access_token?: string;
    emailConflictError: boolean;
    login?: string;
    password: string;
    confirmPassword?: string;
    name: string;
    surname?: string;
    email: string;
    avatar?: string;
    refresh_token?: string;
    personalDataConsentAccepted: boolean;
}

export type TUserPublicField = 'avatar' | 'email' | 'login' | 'name' | 'surname';

export type IUserPublicAccountData = Pick<IUserAccount, TUserPublicField>;

type TRequiredKeys<T> = {
    [K in keyof T]-?: Record<string, never> extends Pick<T, K> ? never : K;
}[keyof T];

export type TRequiredUserPublicField = Extract<
    TRequiredKeys<IUserAccount>,
    keyof IUserPublicAccountData
>;

export const REQUIRED_USER_PUBLIC_FIELDS = ['email', 'name'] as const satisfies readonly TRequiredUserPublicField[];
