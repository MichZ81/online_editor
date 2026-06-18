import { useRef } from 'react';
import { useEditorStore } from '../store/editorStore';
import { useEditorLifecycle } from './useEditorLifecycle';
import { useLoadFonts } from './useLoadFonts';

/**
 * Композиционный хук экрана редактора:
 * - загрузка списка шрифтов,
 * - жизненный цикл Editor.
 */
interface IUseEditorItemArgs {
    enabled?: boolean;
    requireNodeForInit?: boolean;
}

export const useEditorItem = ({ enabled = true, requireNodeForInit = false }: IUseEditorItemArgs = {}) => {
    const containerRef = useRef<HTMLDivElement | null>(null);

    const status = useEditorStore((state) => state.status);

    useLoadFonts({ enabled });
    useEditorLifecycle({ containerRef, enabled, requireNodeForInit });

    return {
        containerRef,
        status
    };
};
