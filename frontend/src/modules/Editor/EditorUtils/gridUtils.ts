import { defaultGridSize } from "modules/Common/consts";

/**
 * Функция пересчета координат при привязке к сетке.
 * @param coord - Координата.
 * @returns - Координата привязки.
 */
export const getSnapCoord = (coord: number): number => 
    Math.round(coord / defaultGridSize) * defaultGridSize;
