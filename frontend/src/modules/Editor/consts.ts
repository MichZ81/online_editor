/** Типы объектов для отрисовки. */
export const EShapeTypes = {
    rect: 'Rect',
    text: 'Text'
} as const;
export type EShapeTypes = (typeof EShapeTypes)[keyof typeof EShapeTypes];

/** Типы курсоров. */
export const ECursorTypes = {
    DEFAULT: 'default',
    POINTER: 'pointer',
    CROSSHAIR: 'crosshair',
    MOVE: 'MOVE'
} as const;
export type ECursorTypes = (typeof ECursorTypes)[keyof typeof ECursorTypes];

/** Типы состояний. */
export const EStates = {
    WAIT: 'WAIT',
    ADD: 'ADD',
    EDIT: 'EDIT',
    TEXT_EDIT: 'TEXT_EDIT'
} as const;
export type EStates = (typeof EStates)[keyof typeof EStates];

/** Типы событий */
export const EEventTypes = {
    CLICK: 'click',
    DBLCLICK: 'dblclick',
    DRAG_END: 'dragend',
    DRAG_MOVE: 'dragmove',
    MOUSE_DOWN: 'mousedown',
    MOUSE_MOVE: 'mousemove',
    MOUSE_UP: 'mouseup'
} as const;
export type EEventTypes = (typeof EEventTypes)[keyof typeof EEventTypes];

/** Адреса сервисов. */
export const EEditorURLs = {
    NODE: 'editor/node'
} as const;
export type EEditorURLs = (typeof EEditorURLs)[keyof typeof EEditorURLs];

/** Области привязки по объектам. */
export const ESnapTypes = {
    START: 'start',
    CENTER: 'center',
    END: 'end'
} as const;
export type ESnapTypes = (typeof ESnapTypes)[keyof typeof ESnapTypes];

/** Режимы привязки. */
export const ESnapModes = {
    OBJECT: 'OBJECT',
    GRID: 'GRID',
    NONE: 'NONE'
} as const;
export type ESnapModes = (typeof ESnapModes)[keyof typeof ESnapModes];

export const ShapeHash: Record<EShapeTypes, string> = {
    [EShapeTypes.rect]: 'Rect',
    [EShapeTypes.text]: 'Text'
};

export const shapeInitialConfig = {
    fill: '#FFFFFF',
    height: 0,
    name: 'object',
    stroke: '#000000',
    strokeWidth: 1,
    width: 0,
    x: 0,
    y: 0
};

export const textShapeInitialConfig = {
    fill: '#FFFFFF',
    name: 'object',
    stroke: '#000000',
    strokeWidth: 1,
    x: 0,
    y: 0
};
