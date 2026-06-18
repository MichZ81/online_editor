import { ESnapModes, EStates } from "../consts";
import type Editor from "../Components/EditorItem";
import type { KonvaEventObject } from "konva/lib/Node";
import type { Stage } from "konva/lib/Stage";
import { getSnapCoord } from "../EditorUtils/gridUtils";
import { snapToLineGuides } from "../EditorUtils/lineGuides";

/**
 * Функция привязки к сетке.
 * @param stage - Сцена.
 * @param ev - Событие.
 */
function snapToGrid (stage: Stage, ev: KonvaEventObject<MouseEvent, Stage>) {
    ev.target.position({
        x: getSnapCoord(ev.target.x()),
        y: getSnapCoord(ev.target.y())
    })
    stage.batchDraw();
}

/** Хэш функций обработчиков режима привязки при перетаскивании объектов. */
const snapModeHash = {
    [ESnapModes.NONE]: () => {},
    [ESnapModes.GRID]: snapToGrid,
    [ESnapModes.OBJECT]: snapToLineGuides
}

/** 
 * Функция обработки перетаскивания объектов в состоянии редактора EDIT.
 * @param stage - Сцена.
 * @param ev - Событие.
 * @param snapMode - Режим привязки.
 */
export function handleEditDrag (stage: Stage, ev: KonvaEventObject<MouseEvent, Stage>, snapMode: ESnapModes) {
    snapModeHash[snapMode](stage, ev);
}

/** Хэш вызова частных обработчиков в зависимости от состояния редактора. */
const dragHandlingHash = {
    [EStates.WAIT]: () => {},
    [EStates.ADD]:  () => {},
    [EStates.EDIT]: handleEditDrag,
    [EStates.TEXT_EDIT]: () => {}
}

/**
 * Функция - производитель обработчика событий перетаскивания.
 * @param editor - Экземпляр редактора.
 * @returns - обработчик события перетаскивания. 
 */
export function handleDrag(editor: Editor) {
    return function (this: Stage, ev: KonvaEventObject<MouseEvent, Stage>) {
        if (editor.state === EStates.EDIT) {
            editor.hasDragChanges = true;
        }
        dragHandlingHash[editor.state](this, ev, editor.snapMode);
    }
}

