import type { EStatuses } from "../Common/enums";
import type { EShapeTypes, ESnapTypes } from "./consts";
import type Konva from "konva";
import type { ChangeEvent } from "react";
import type Editor from "./Components/EditorItem";

export interface IItemConfig {
    x: number;
    y: number;
    width: number;
    height: number;
    fill: string;
    stroke: string;
    strokeWidth: number;
    name: string;
    listening?: boolean
}

export interface IShapeConfig {
    shapeConfig: IItemConfig;
    shapeType?: EShapeTypes;
    shape?: Konva.Rect | Konva.Text;
}

export interface ISnappingEdge {
    guide: number,
    offset: number,
    snap: ESnapTypes,
}

export interface ISnappingEdges {
    vertical: ISnappingEdge[],
    horizontal: ISnappingEdge[]
}

export interface ILineGuideStops {
    vertical: number[],
    horizontal: number[],
}

export interface ILineGuide {
    lineGuide: number;
    diff: number;
    snap: ESnapTypes;
    offset: number;
}

export interface IGuide {
    lineGuide: number;
    offset: number;
    orientation: string;
    snap: ESnapTypes;
}

export interface IExtendedOption {
    value: number;
    label: string;
}

export interface IFont {
    family: string;
    variants: string[];
    subsets: string[];
    version: string;
    lastModified: string;
    files: Record<string, string>;
    category: string;
    kind: string;
    menu: string;
}

export type TFonts = {
    kind: string;
    items: IFont[]
}

export interface IFontsStore {
    items: IFont[];
    status: EStatuses;
}

export type TRequestStatus = 'loading' | 'success' | 'fail';

export interface IActiveShape {
    getAttrs?: () => Record<string, unknown>;
    setAttr?: (key: string, value: unknown) => void;
}

export interface IEditorLike {
    activeShape?: IActiveShape;
    activeShapeColor?: string | CanvasGradient;
}

export interface IEditorTextLike {
    activeShape?: {
        fontFamily: (() => string) & ((family: string) => void);
    };
    stage?: {
        draw?: () => void;
    };
}

export interface IFontItem {
    family: string;
    files: Record<string, string>;
}

export interface IColorProps {
    label: string;
    onChange: (value: string) => void;
    value: string | CanvasGradient;
}

export interface ICoordProps {
    label: string;
    onInput: (event: ChangeEvent<HTMLInputElement>) => void;
    value: number;
}

export interface IStrokeProps {
    label: string;
    onSelect: (event: Event) => void;
    value: number;
}

export interface IEditorStore {
    editor: Editor | null;
    currentProject: {
        id: string;
        title?: string;
    } | null;
    node: unknown | null;
    shapeConfig: Record<string, unknown> | null;
    shapeColor: string | CanvasGradient;
    status: EStatuses;
}

