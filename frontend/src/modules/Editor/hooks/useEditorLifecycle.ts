import Konva from 'konva';
import { useEffect, type MutableRefObject } from 'react';
import { EStatuses } from '../../Common/enums';
import { useAccountDataStore } from '../../User/Store/store';
import Editor from '../Components/EditorItem';
import type { IFontItem } from '../Models';
import { useEditorStore } from '../store/editorStore';
import { useFontsStore } from '../store/fontsStore';

interface IUseEditorLifecycleArgs {
    containerRef: MutableRefObject<HTMLDivElement | null>;
    enabled?: boolean;
    requireNodeForInit?: boolean;
}

/**
 * Управляет жизненным циклом экземпляра Editor и гидрацией шрифтов.
 */
export const useEditorLifecycle = ({
    containerRef,
    enabled = true,
    requireNodeForInit = false
}: IUseEditorLifecycleArgs) => {
    const status = useEditorStore((state) => state.status);
    const currentEditor = useEditorStore((state) => state.editor);
    const currentNode = useEditorStore((state) => state.node);
    const setEditor = useEditorStore((state) => state.setEditor);
    const setEditorUser = useEditorStore((state) => state.setEditorUser);
    const setNode = useEditorStore((state) => state.setNode);
    const resetEditorStore = useEditorStore((state) => state.reset);

    const userEmail = useAccountDataStore((state) => state.email);

    const fontsItems = useFontsStore((state) => state.items);
    const fontsStatus = useFontsStore((state) => state.status);

    useEffect(() => {
        if (!enabled) {
            return;
        }

        if (!currentEditor || !userEmail) {
            return;
        }

        if (currentEditor.user !== userEmail) {
            setEditorUser(userEmail);
        }
    }, [currentEditor, enabled, setEditorUser, userEmail]);

    // Аналог onBeforeUnmount: очищаем zustand-сторы и ref-ссылки.
    useEffect(() => {
        return () => {
            resetEditorStore();
            containerRef.current = null;
        };
    }, [containerRef, resetEditorStore]);

    // Создание экземпляра редактора после загрузки node.
    useEffect(() => {
        if (!enabled) {
            return;
        }

        if (!containerRef.current || status === EStatuses.LOADING) {
            return;
        }

        if (currentEditor) {
            return;
        }

        const isProjectLoaded = status === EStatuses.SUCCESS;
        if (requireNodeForInit && !isProjectLoaded) {
            return;
        }

        const nodeForInit = currentNode ?? undefined;
        const editor = new Editor(
            'container',
            containerRef.current.clientWidth,
            containerRef.current.clientHeight,
            userEmail || '',
            nodeForInit
        );

        editor.run();
        setEditor(editor);
        setNode(null);
    }, [containerRef, currentEditor, currentNode, enabled, requireNodeForInit, setEditor, setNode, status, userEmail]);

    // Гидрация шрифтов у текстовых узлов после инициализации редактора.
    useEffect(() => {
        if (!enabled) {
            return;
        }

        if (!currentEditor || fontsStatus !== EStatuses.SUCCESS || fontsItems.length === 0) {
            return;
        }

        let cancelled = false;

        const hydrateFontsForTexts = async () => {
            try {
                await document.fonts.ready;

                const layer = currentEditor.stage.getLayers()[0];
                const children = layer?.getChildren() ?? [];

                const textChildren = children.filter((child) => child instanceof Konva.Text) as Konva.Text[];
                if (!textChildren.length) {
                    return;
                }

                const fontsMap = new Map((fontsItems as IFontItem[]).map((item) => [item.family, item]));
                const loadedFonts = [...document.fonts];

                for (const child of textChildren) {
                    const currentFont = fontsMap.get(child.fontFamily());
                    if (!currentFont) {
                        continue;
                    }

                    const fontExists = loadedFonts.some((fontFace) => fontFace.family === currentFont.family);
                    if (fontExists) {
                        continue;
                    }

                    const url = Object.values(currentFont.files)[0];
                    if (!url) {
                        continue;
                    }

                    const fontFace = new FontFace(currentFont.family, `url(${url})`);
                    document.fonts.add(fontFace);

                    await fontFace.load().catch((error) => {
                        console.error(error);
                    });
                }

                if (!cancelled) {
                    currentEditor.stage.draw();
                }
            } catch (error) {
                console.error('Font hydration failed:', error);
            }
        };

        void hydrateFontsForTexts();

        return () => {
            cancelled = true;
        };
    }, [currentEditor, enabled, fontsItems, fontsStatus]);
};
