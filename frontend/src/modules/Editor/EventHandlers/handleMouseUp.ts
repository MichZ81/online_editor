import { ECursorTypes, EStates } from "../consts";
import { EDITING_LAYER_INDEX } from "common/consts";
import type Editor from "../Components/EditorItem";
import type { KonvaEventObject } from "konva/lib/Node";
import { Stage } from "konva/lib/Stage";
import { saveEditorNode } from "../EditorUtils/saveUtils";
import { shapeInitialConfig } from "../consts";

/** 
 * Функция обработки события отпускания ЛКМ мыши в состоянии редактора ADD.
 * @param _stage - Сцена.
 * @param _ev - Событие.
 * @param editor - Экземпляр редактора.
 */
async function handleAddMouseUp (_stage: Stage, _ev: KonvaEventObject<MouseEvent, Stage>, editor: Editor) {
    if (!editor.stage) {
        return;
    }
    editor.prevEvent = null;
    editor.hasDragChanges = false;
    editor.state = EStates.WAIT;
    editor.shape.shape = undefined;
    editor.shape.shapeConfig = shapeInitialConfig;
    editor.stage.container().style.cursor = ECursorTypes.DEFAULT;
    const selectStroke = editor.activeShape?.stroke();
    editor.activeShape?.stroke(editor.activeShapeColor);
    editor.activeShape?.draggable(false);
    editor.activeShape?.stroke(selectStroke ?? editor.activeShapeColor);
    editor.activeShape?.draggable(true);
    await saveEditorNode(editor);
}

/**
 * Функция обработки события отпускания ЛКМ мыши в состоянии редактора EDIT.
 * @param stage - Сцена.
 * @param _ev - Событие.
 * @param editor - Экземпляр редактора.
 */
async function handleEditMouseUp (stage: Stage, _ev: KonvaEventObject<MouseEvent, Stage>, editor: Editor) {
    if (!editor.stage || !editor.activeShape) {
        return;
    }

    const layer = stage.children[EDITING_LAYER_INDEX];
    layer.find('.guid-line').forEach((l) => l.destroy());
    const selectStroke = editor.activeShape.stroke();
    editor.activeShape.stroke(editor.activeShapeColor);
    editor.activeShape.draggable(false);
    editor.activeShape.stroke(selectStroke);
    editor.activeShape.draggable(true);

    if (editor.hasDragChanges) {
        editor.hasDragChanges = false;
        await saveEditorNode(editor);
    }
}

/** Хэш вызова частных обработчиков в зависимости от состояния редактора. */
const mouseUpHandlingHash = {
    [EStates.WAIT]: () => {},
    [EStates.ADD]: handleAddMouseUp,
    [EStates.EDIT]: handleEditMouseUp,
    [EStates.TEXT_EDIT]: () => {}
}

/**
 * Функция - производитель обработчика событий отпускания ЛКМ мыши.
 * @param editor - Экземпляр редактора.
 * @returns - Обработчик отпускания ЛКМ.
 */
export function handleMouseUp(editor: Editor) {
    return async function(this: Stage, ev: KonvaEventObject<MouseEvent, Stage>) {
        await mouseUpHandlingHash[editor.state](this, ev, editor)
    }
}

