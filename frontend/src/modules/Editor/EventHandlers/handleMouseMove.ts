import { ECursorTypes, EEventTypes, EShapeTypes, EStates } from "../consts";
import type Editor from "../Components/EditorItem";
import Konva from "konva";
import type { KonvaEventObject } from "konva/lib/Node";
import type { Stage } from "konva/lib/Stage";
import { calculateCoord } from "../EditorUtils/calculationUtils";

/** 
 * Функция обработки движения мыши в состоянии ADD.
 * @param stage - Сцена.
 * @param ev - Событие.
 * @param editor - Экземпляр редактора.
 */
function handleAddMouseMove (stage: Stage, ev: KonvaEventObject<MouseEvent, Stage>, editor: Editor) {
    if(editor.prevEvent !== EEventTypes.MOUSE_DOWN) {
        return;
    }
    ev.cancelBubble = true;
    editor.shape = {
        ...editor.shape,
        shapeConfig: {
            ...editor.shape.shapeConfig,
            height: -calculateCoord(editor.shape.shapeConfig.y, ev.evt.layerY, editor.snapMode),
            width: -calculateCoord(editor.shape.shapeConfig.x, ev.evt.layerX, editor.snapMode)
        }
    }
    if (editor.shape.shape instanceof Konva[EShapeTypes.rect]) {
        editor.shape.shape.setAttrs(editor.shape.shapeConfig);
        stage.children[0].draw();
    }
}

/**
 * Легкий hover-preview в режиме ожидания:
 * меняем только курсор, не изменяя выбранный объект.
 */
function handleWaitMouseMove (_stage: Stage, ev: KonvaEventObject<MouseEvent, Stage>, editor: Editor) {
    if (!editor.stage) {
        return;
    }

    const container = editor.stage.container();
    container.style.cursor = ev.target instanceof Konva.Stage ? ECursorTypes.DEFAULT : ECursorTypes.POINTER;
}


/** Хэш вызова частных обработчиков в зависимости от состояния редактора. */
const mouseMoveHandlingHash = {
    [EStates.WAIT]: handleWaitMouseMove,
    [EStates.ADD]: handleAddMouseMove,
    [EStates.EDIT]: () => {},
    [EStates.TEXT_EDIT]: () => {}
}

/**
 * Функция - производитель обработчика событий движения мыши
 * @param editor - Экземпляр редактора.
 * @returns Обработчик событий движения мыши.
 */
export function handleMouseMove(editor: Editor) {
    return function (this: Stage, ev: KonvaEventObject<MouseEvent, Stage>) {
        mouseMoveHandlingHash[editor.state](this, ev, editor);
    }
}

