import { EStates } from "../consts";
import type Editor from "../Components/EditorItem";
import Konva from "konva";
import type { KonvaEventObject } from "konva/lib/Node";
import { createTextInput } from "../EditorUtils/textUtils";

/**
 * Функция обработки события двойного клика ЛКМ мыши в состоянии редактора WAIT
 * @param ev - Событие.
 * @param ev.target - Таргет события
 * @param editor - Редактор.
 */
function handleWaitMouseDblClick (ev: KonvaEventObject<MouseEvent>, editor: Editor) {
    if(!editor.shape) {
        return;
    }

    if (!(ev.target instanceof Konva.Text)) {
        return;
    }
    editor.state = EStates.TEXT_EDIT;

    createTextInput(ev.target, editor)
}

/** Хэш вызова частных обработчиков в зависимости от состояния редактора */
const mouseDblClickHash = {
    [EStates.WAIT]: () => {},
    [EStates.ADD]: () => {},
    [EStates.EDIT]: handleWaitMouseDblClick,
    [EStates.TEXT_EDIT]: () => {}
}

/**
 * Функция - производитель обработчика событий двойного клика ЛКМ
 * @param editor - Экземпляр редактора.
 * @returns - Обработчик двойного клика
 */
export function handleDblClick(editor: Editor) {
    return function(ev: KonvaEventObject<MouseEvent>) {
        mouseDblClickHash[editor.state](ev, editor)
    }
}

