import type { Rule } from 'antd/es/form';

/**
 * Возвращает набор правил валидации поля формы.
 */
export const getValidationRules = (
    required: boolean,
    message: string,
    pattern: RegExp,
    errorMessage: string
): Rule[] => {
    return [{ required, message }, { pattern, message: errorMessage }];
};
