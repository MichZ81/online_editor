import { EStatuses } from 'modules/Common/enums';
import Editor from 'modules/Editor/Components/EditorItem';
import type { IEditorStore } from 'modules/Editor/Models';
import { create } from 'zustand';

interface IEditorState extends IEditorStore {
    reset: () => void;
    setActiveShapeColor: (color: string | CanvasGradient) => void;
    setCurrentProject: (project: { id: string; title?: string } | null) => void;
    setEditor: (editor: Editor | null) => void;
    setEditorUser: (email: string) => void;
    setNode: (node: unknown | null) => void;
    setShapeConfig: (config: Record<string, unknown> | undefined | null) => void;
    setStatus: (status: EStatuses) => void;
    setShapeColor: (color: string | CanvasGradient) => void;
}

const initialState: IEditorStore = {
    editor: null,
    currentProject: null,
    node: null,
    shapeConfig: null,
    status: EStatuses.WAIT,
    shapeColor: '',
};

export const useEditorStore = create<IEditorState>((set) => ({
    ...initialState,
    reset: () => set({ ...initialState }),
    setActiveShapeColor: (color) =>
        set((state) => {
            if (state.editor) {
                state.editor.activeShapeColor = color;
                return { editor: state.editor };
            }
            return state;
        }),
    setCurrentProject: (project) => set({ currentProject: project }),
    setEditor: (editor) => set({ editor }),
    setEditorUser: (email) =>
        set((state) => {
            if (state.editor && email) {
                state.editor.user = email;
                return { editor: state.editor };
            }
            return state;
        }),
    setNode: (node) => set({ node }),
    setShapeConfig: (config) => set({ shapeConfig: config ?? null }),
    setStatus: (status) => set({ status }),
    setShapeColor: (color) => set({ shapeColor: color }),
}));

