import { Drawer } from 'antd';
import Konva from 'konva';
import { useCallback, useEffect} from 'react';
import type { SyntheticEvent } from 'react';
import Color from '../Components/widgets/Color';
import Coord from '../Components/widgets/Coord';
import FontsList from '../Components/widgets/FontsList';
import { saveEditorNode } from '../EditorUtils/saveUtils';
import Stroke from '../Components/widgets/Stroke/Stroke';
import type { IActiveShape, IEditorLike } from '../Models';
import { useEditorStore } from '../store/editorStore';

const EMPTY_SHAPE_CONFIG: Record<string, unknown> = {};

const isTextShape = (shape?: IActiveShape) => {
    const attrs = shape?.getAttrs?.() ?? {};
    return (
        attrs.className === 'Text' ||
        attrs.name === 'Text' ||
        typeof (shape as { fontFamily?: unknown })?.fontFamily === 'function'
    );
};

/**
 * Панель настроек активной фигуры.
 */
export const ShapeSettings = () => {
    const shapeColor = useEditorStore((state) => state.shapeColor);
    const setShapeColor = useEditorStore((state) => state.setShapeColor);

    const currentEditor = useEditorStore((state) => state.editor);
    const shapeConfig = useEditorStore((state) => state.shapeConfig);
    const setActiveShapeColor = useEditorStore((state) => state.setActiveShapeColor);
    const setShapeConfig = useEditorStore((state) => state.setShapeConfig);
    const resolvedShapeConfig = shapeConfig ?? EMPTY_SHAPE_CONFIG;
    const hasSelectedShape = Boolean(shapeConfig && currentEditor?.activeShape);

    const getActiveAttrs = useCallback(() => {
        const editor = currentEditor as unknown as IEditorLike | null;
        const attrs = editor?.activeShape?.getAttrs?.();

        if (!attrs) {
            setShapeConfig(null);
            setShapeColor('');
            return;
        }

        setShapeConfig(attrs);
        setShapeColor(editor?.activeShapeColor ?? '');
    }, [currentEditor, setShapeColor, setShapeConfig]);

    const updateShapeAttr = useCallback(
        (key: string, value: unknown) => {
            const editor = currentEditor as unknown as IEditorLike | null;
            editor?.activeShape?.setAttr?.(key, value);
            const nextAttrs = {
                ...(editor?.activeShape?.getAttrs?.() ?? {}),
                [key]: value
            };
            setShapeConfig(nextAttrs);
            void saveEditorNode(currentEditor);
        },
        [currentEditor, setShapeConfig]
    );

    const handleXValueChange = useCallback(
        (event: React.ChangeEvent<HTMLInputElement>) => {
            updateShapeAttr('x', Number(event.target.value ?? 0));
        },
        [updateShapeAttr]
    );

    const handleYValueChange = useCallback(
        (event: React.ChangeEvent<HTMLInputElement>) => {
            updateShapeAttr('y', Number(event.target.value ?? 0));
        },
        [updateShapeAttr]
    );

    const setStrokeWidth = useCallback(
        (event: Event) => {
            const evTarget = event.currentTarget as HTMLSelectElement;
            updateShapeAttr('strokeWidth', Number(evTarget.value ?? 1));
        },
        [updateShapeAttr]
    );

    const setStrokeCornerRadius = useCallback(
        (event: Event) => {
            const evTarget = event.currentTarget as HTMLSelectElement;
            updateShapeAttr('cornerRadius', Number(evTarget.value ?? 0));
        },
        [updateShapeAttr]
    );

    const setStrokeColor = useCallback(
        (value: string) => {
            if (currentEditor) {
                setActiveShapeColor(value || '#000000');
                setShapeColor(value || '#000000');
                void saveEditorNode(currentEditor);
            }
        },
        [currentEditor, setActiveShapeColor, setShapeColor]
    );

    const setFillColor = useCallback(
        (value: string) => {
            updateShapeAttr('fill', value || '#FFFFFF');
        },
        [updateShapeAttr]
    );

    const handleClose = useCallback(() => {
        currentEditor?.stage?.fire?.('click');
        setShapeConfig(null);
        setShapeColor('');
    }, [currentEditor?.stage, setShapeColor, setShapeConfig]);

    const stopEventPropagation = useCallback((event: SyntheticEvent) => {
        event.stopPropagation();
    }, []);

    useEffect(() => {
        const stageContainer = currentEditor?.stage?.container?.();
        if (!stageContainer) {
            return;
        }

        stageContainer.addEventListener('click', getActiveAttrs);
        return () => {
            stageContainer.removeEventListener('click', getActiveAttrs);
        };
    }, [currentEditor?.stage, getActiveAttrs]);

    if (!hasSelectedShape) {
        return null;
    }

    return (
        <Drawer
            mask={false}
            onClose={handleClose}
            open={hasSelectedShape}
            placement="right"
            size="default"
            title="Настройки фигуры"
        >
            <div
                onClick={stopEventPropagation}
                onMouseDown={stopEventPropagation}
                onPointerDown={stopEventPropagation}
            >
                <Coord label="X" onInput={handleXValueChange} value={Number(resolvedShapeConfig.x ?? 0)} />
                <Coord label="Y" onInput={handleYValueChange} value={Number(resolvedShapeConfig.y ?? 0)} />
                <Stroke
                    label="Толщина линии"
                    onSelect={setStrokeWidth}
                    value={Number(resolvedShapeConfig.strokeWidth ?? 0)}
                />
                <Stroke
                    label="Радиус контура"
                    onSelect={setStrokeCornerRadius}
                    value={Number(resolvedShapeConfig.cornerRadius ?? 0)}
                />
                <Color label="Цвет обводки" onChange={setStrokeColor} value={shapeColor} />
                <Color
                    label="Цвет фона"
                    onChange={setFillColor}
                    value={(resolvedShapeConfig.fill as string) ?? ''}
                />
                {currentEditor?.activeShape instanceof Konva.Text ||
                isTextShape(currentEditor?.activeShape as unknown as IActiveShape)
                    ? <FontsList />
                    : null}
            </div>
        </Drawer>
    );
};

