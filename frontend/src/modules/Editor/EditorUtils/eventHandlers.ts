import {EEventTypes, EShapeTypes, ESnapModes, EStates } from "../consts";
import Editor from "../Components/EditorItem";
import Konva from "konva";
import type { KonvaEventObject } from "konva/lib/Node";
import type { Stage } from "konva/lib/Stage";
import { createTextInput } from "./textUtils";
import { getSnapCoord } from "./gridUtils";
import { saveEditorNode } from "./saveUtils";
import { handleDblClick } from "../EventHandlers/handleDblCklick";
import { textShapeInitialConfig } from "../consts";

/**
 * Обработчик нажатия кнопки мыши.
 * @param editor - ссылка на экземпляр класса редактора.
 * @returns void.
 */
export function handleMouseDown (editor: Editor) {
    return function (this: Stage, ev: KonvaEventObject<MouseEvent, Stage>) {
        if(editor.state !== EStates.ADD || !editor.shape) {
            return;
        }

        ev.cancelBubble = true;
        editor.prevEvent = EEventTypes.MOUSE_DOWN;
        editor.shape = {
            ...editor.shape,
            shapeConfig: {
                ...editor.shape.shapeConfig,
                height: 0,
                width: 0,
                x: editor.snapMode === ESnapModes.GRID ? getSnapCoord(ev.evt.layerX) : ev.evt.layerX,
                y: editor.snapMode === ESnapModes.GRID ? getSnapCoord(ev.evt.layerY) : ev.evt.layerY
            } 
        }
        
        const layer = this.getLayers()[0];
        //TODO изменить создание шейпа со свича на более быстродействующий вариант.
        switch(editor.shape.shapeType) {
            case EShapeTypes.rect:
                editor.shape.shape = new Konva[EShapeTypes.rect](editor.shape.shapeConfig);
                layer.add(editor.shape.shape);
                layer.draw();
                break;

            case EShapeTypes.text:
                editor.shape.shape = new Konva[EShapeTypes.text]({
                    ...textShapeInitialConfig,
                    fontSize: 13,
                    x: editor.snapMode === ESnapModes.GRID ? getSnapCoord(ev.evt.layerX) : ev.evt.layerX,
                    y: editor.snapMode === ESnapModes.GRID ? getSnapCoord(ev.evt.layerY) : ev.evt.layerY
                });
                editor.shape.shape.on(EEventTypes.DBLCLICK, handleDblClick(editor));
                layer.add(editor.shape.shape);
                layer.draw();
                editor.state = EStates.TEXT_EDIT
                createTextInput(editor.shape.shape, editor);
                break;
        }
    }
}

/**
 * Обработчик нажатия кнопки delete.
 * @param editor - ссылка на экземпляр класса редактора.
 * @returns void.
 */
export function handleKeyDown(editor: Editor) {
    return async function(e: KeyboardEvent) {
        if(e.key === 'Delete' && editor.activeShape) {
            const activeShape = editor.activeShape;
            editor.activeShape = null;
            activeShape.destroy();
            editor.stage.batchDraw();

            await saveEditorNode(editor);
        }
    }
}

