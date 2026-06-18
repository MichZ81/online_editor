import { ESnapModes } from "../consts";
import { getSnapCoord } from "./gridUtils";

/**
 * Функция расчета координаты.
 * @param shapeCoord - Значение координаты фигуры.
 * @param mouseCoord - Значение координаты мыши.
 * @param editorSnapMode - Режим привязки.
 * @returns number.
 */
export const calculateCoord = (shapeCoord: number, mouseCoord: number, editorSnapMode: ESnapModes) =>
    shapeCoord - (editorSnapMode === ESnapModes.GRID ? getSnapCoord(mouseCoord) : mouseCoord);

