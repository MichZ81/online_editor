import Konva from 'konva';
import { Select } from 'antd';
import { useMemo } from 'react';
import { EStatuses } from '../../../Common/enums';
import { saveEditorNode } from '../../EditorUtils/saveUtils';
import { useLoadFonts } from '../../hooks';
import { useEditorStore } from '../../store/editorStore';
import { useFontsStore } from '../../store/fontsStore';

/**
 * Виджет выбора шрифта для текстовой фигуры.
 */
const FontsList = () => {
    const currentEditor = useEditorStore((state) => state.editor);
    const fonts = useFontsStore((state) => state.items);
    const status = useFontsStore((state) => state.status);

    useLoadFonts();

    const options = useMemo(
        () => fonts.map((item) => ({ label: item.family, value: item.family })),
        [fonts]
    );

    const fontFamily =
        currentEditor?.activeShape instanceof Konva.Text ? currentEditor.activeShape.fontFamily() : '';

    return (
        <Select
            loading={status === EStatuses.LOADING}
            onChange={async (family) => {
                const currentFont = fonts.find((item) => item.family === family);
                if (!currentFont) {
                    return;
                }

                const url = Object.values(currentFont.files)[0];
                if (!url) {
                    return;
                }

                const fontFace = new FontFace(family, `url(${url})`);
                document.fonts.add(fontFace);

                try {
                    await fontFace.load();
                    if (currentEditor?.activeShape instanceof Konva.Text) {
                        currentEditor.activeShape.fontFamily(family);
                        currentEditor.stage.draw();
                        await saveEditorNode(currentEditor);
                    }
                } catch (error) {
                    console.error(error);
                }
            }}
            options={options}
            placeholder="Список шрифтов"
            className="editor-fonts-select"
            value={fontFamily || undefined}
        />
    );
};

export default FontsList;
