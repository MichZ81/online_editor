export const randomNameLeft = ['Лазурный', 'Тёплый', 'Северный', 'Яркий', 'Свободный', 'Тихий'];
export const randomNameRight = ['Проект', 'Макет', 'Концепт', 'Шаблон', 'Вариант', 'Эскиз'];

export const ProjectStatus = {
    IDLE: "idle",
    LOADING: "loading",
    FAIL: "fail",
} as const;

export type TProjectStatus = typeof ProjectStatus[keyof typeof ProjectStatus];
