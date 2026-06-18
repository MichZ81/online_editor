import type Editor from "../Components/EditorItem";
import type Konva from "konva";
import { ECursorTypes, EStates } from "../consts";
import { saveEditorNode } from "./saveUtils";

export const createTextInput = (textNode: Konva.Text, editor: Editor) => {
    const nodePosition = textNode.getAbsolutePosition();
    const stageBox = editor.stage.container().getBoundingClientRect();

    const inputPosition = {
        x: stageBox.left + nodePosition.x,
        y: stageBox.top + nodePosition.y
    };

    const textArea = document.createElement('textarea');
    document.body.appendChild(textArea);

    textArea.value = textNode.text();
    textNode.text('');
    textArea.style.position = 'absolute';
    textArea.style.top = inputPosition.y + 'px';
    textArea.style.left = inputPosition.x + 'px';
    textArea.style.width = '150px';
 
    textArea.focus();

    textArea.addEventListener('keydown', async function (e) {
        // hide on enter
        if (e.key === 'Enter') {
            textNode.setText(textArea.value);
            editor.stage.draw();
            document.body.removeChild(textArea);
            editor.state = EStates.WAIT;
            editor.stage.getLayers()[0].draw();
            textNode.stroke(editor.activeShapeColor);
            editor.stage.container().style.cursor = ECursorTypes.DEFAULT;
            await saveEditorNode(editor);
        }
    });
};

