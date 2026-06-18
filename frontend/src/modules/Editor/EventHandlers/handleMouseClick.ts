import type { Shape, ShapeConfig } from "konva/lib/Shape";
import { EStates } from "../consts";
import type Editor from "../Components/EditorItem";
import Konva from "konva";
import type { KonvaEventObject } from "konva/lib/Node";
import { Stage } from "konva/lib/Stage";

/** 
 * Функция обработки события клика ЛКМ мыши в состоянии редактора WAIT.
 * @param _stage - Сцена.
 * @param ev - Событие.
 * @param editor - Экземпляр редактора.
 */
function handleWaitMouseClick (_stage: Stage, ev: KonvaEventObject<MouseEvent, Stage>, editor: Editor) {
    if (!editor.stage) {
        return;
    }

    if (ev.target instanceof Konva.Stage) {
        return;
    }

    editor.activeShape = ev.target;
    editor.activeShape.draggable(true);
    editor.activeShapeColor = editor.activeShape.stroke() ?? "#000000";
    editor.activeShape.stroke("violet");
    editor.hasDragChanges = false;
    editor.state = EStates.EDIT;
}

/**
 * Функция обработки события клика ЛКМ мыши в состоянии редактора EDIT и TEXT_EDIT.
 * @param _stage - Сцена.
 * @param ev - Событие.
 * @param editor - Редактор.
 */
function handleEditMouseClick (_stage: Stage, ev: KonvaEventObject<MouseEvent, Stage>, editor: Editor) {
    if (!editor.stage) {
        return;
    }

    if (ev.target instanceof Stage && editor.state !== EStates.WAIT) {
        editor.activeShape?.draggable(false);
        editor.activeShape?.stroke(editor.activeShapeColor);
        editor.activeShape = null;
        editor.hasDragChanges = false;
        editor.state = EStates.WAIT;
        return;
    } else {
        editor.activeShape?.draggable(false);
        editor.activeShape?.stroke(editor.activeShapeColor);
        editor.activeShape = ev.target as Shape<ShapeConfig>;
        editor.activeShapeColor = editor.activeShape.stroke() ?? "#000000";
        editor.activeShape.draggable(true);
        editor.activeShape.stroke("violet");
        editor.hasDragChanges = false;
    }
}

/** Хэш вызова частных обработчиков в зависимости от состояния редактора. */
const mouseClickHandlingHash = {
    [EStates.WAIT]: handleWaitMouseClick,
    [EStates.ADD]: () => {},
    [EStates.EDIT]: handleEditMouseClick,
    [EStates.TEXT_EDIT]: handleEditMouseClick
}

/**
 * Функция - производитель обработчика событий клика ЛКМ. 
 * @param editor - Экземпляр редактора.
 * @returns - Обработчик клика ЛКМ.
 */
export function handleMouseClick(editor: Editor) {
    return function(this: Stage, ev: KonvaEventObject<MouseEvent, Stage>) {
        mouseClickHandlingHash[editor.state](this, ev, editor);
    }
}

