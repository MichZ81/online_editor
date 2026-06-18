import { EStates } from "../consts";
import type Editor from "../Components/EditorItem";
import Konva from "konva";
import type { Text } from "konva/lib/shapes/Text";
import { createTextInput } from "../EditorUtils/textUtils";

/**
 * Функция обработки события двойного клика ЛКМ мыши в состоянии редактора WAIT
 * @param ev - Событие.
 * @param ev.target - Таргет события
 * @param editor - Редактор.
 */
function handleWaitMouseDblClick (ev: { target: Text; }, editor: Editor) {
    if(!editor.shape) {
        return;
    }

    if (ev.target instanceof Konva.Stage) {
        return;
    }
    editor.state = EStates.TEXT_EDIT;

    createTextInput(ev.target as Konva.Text, editor)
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
    return function(ev: any) {
        mouseDblClickHash[editor.state](ev, editor)
    }
}

