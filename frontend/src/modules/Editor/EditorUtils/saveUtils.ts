import type Editor from "../Components/EditorItem";
import { queueProjectNodeSave } from "./projectRealtime";

/**
 * Сохраняет текущее состояние редактора на бэкенд.
 * Перед сериализацией временно убирает подсветку активной фигуры,
 * чтобы в сохраненный node не попадал "selection state".
 */
export async function saveEditorNode(editor?: Editor | null) {
    if (!editor?.stage) {
        return;
    }

    const activeShape = editor.activeShape;
    const previousStroke = activeShape?.stroke?.();
    const previousDraggable = activeShape?.draggable?.();

    if (activeShape) {
        activeShape.stroke(editor.activeShapeColor);
        activeShape.draggable(false);
    }

    const nodeAsJson = editor.stage.toJSON();

    if (activeShape) {
        activeShape.stroke(previousStroke ?? editor.activeShapeColor);
        activeShape.draggable(previousDraggable ?? true);
    }

    try {
        const nodePayload = JSON.parse(nodeAsJson) as unknown;
        queueProjectNodeSave(nodePayload);
    } catch (error) {
        console.error('Failed to serialize editor node for realtime save:', error);
    }
}

