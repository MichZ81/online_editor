import Konva from "konva";
import type { Vector2d } from "konva/lib/types";
import { ESnapTypes } from "../consts";
import type { IGuide, ILineGuide, ILineGuideStops, ISnappingEdge, ISnappingEdges } from "../Models";
import type { Stage } from "konva/lib/Stage";
import type { IMap } from "modules/Common/models";
import type { KonvaEventObject } from "konva/lib/Node";

const GUIDELINE_OFFSET = 5;

/**
 * Функция поиска объектов привязки
 * @param skipShape - Перетаскиваемый объект.
 * @param stage - Сцена.
 * @returns - Списки координат точек привязки.
 */
export function getLineGuideStops(skipShape: Konva.Node, stage: Stage): ILineGuideStops {
    const vertical: number[][] = [];
    const horizontal: number[][] = [];

    stage.find('.object').forEach((guideItem) => {
        if (guideItem === skipShape) {
            return;
        }

        const box = guideItem.getClientRect();        
        vertical.push([box.x, box.x + box.width, box.x + box.width / 2]);
        horizontal.push([box.y, box.y + box.height, box.y + box.height / 2]);
    });
    return {
        horizontal: horizontal.flat(),
        vertical: vertical.flat()
    };
  }


/**
 * Функция расчета точек привязки.
 * @param node - Объект konva.
 * @returns - Параметры привязки объекта.
 */
export function getObjectSnappingEdges(node: Konva.Node): ISnappingEdges {
    const box = node.getClientRect();
    const absPos = node.absolutePosition();

    return {
        
        horizontal: [
            {
                guide: Math.round(box.y),
                offset: Math.round(absPos.y - box.y),
                snap: ESnapTypes.START
            },
            {
                guide: Math.round(box.y + box.height / 2),
                offset: Math.round(absPos.y - box.y - box.height / 2),
                snap: ESnapTypes.CENTER
            },
            {
                guide: Math.round(box.y + box.height),
                offset: Math.round(absPos.y - box.y - box.height),
                snap: ESnapTypes.END
            }
        ],
        vertical: [
            {
                guide: Math.round(box.x),
                offset: Math.round(absPos.x - box.x),
                snap: ESnapTypes.START
            },
            {
                guide: Math.round(box.x + box.width / 2),
                offset: Math.round(absPos.x - box.x - box.width / 2),
                snap: ESnapTypes.CENTER
            },
            {
                guide: Math.round(box.x + box.width),
                offset: Math.round(absPos.x - box.x - box.width),
                snap: ESnapTypes.END
            }
        ]
    };
  }

/**
 * Функция создания массива гайдлайнов.
 * @param lineGuideStops - Точки останова гайдлайна.
 * @param itemBounds - Параметры объекта.
 * @returns Массив гайдлайнов.
 */
function createLineGuideArray (lineGuideStops: number[], itemBounds: ISnappingEdge[]) {
    const result: ILineGuide[] = [];

    lineGuideStops.forEach((lineGuide: number) => {
        itemBounds.forEach((itemBound: ISnappingEdge) => {
        const diff = Math.abs(lineGuide - itemBound.guide);
        if (diff < GUIDELINE_OFFSET) {
            result.push({
                lineGuide: lineGuide,
                diff: diff,
                snap: itemBound.snap,
                offset: itemBound.offset,
                });
            }
        });
    });
    return result;
}

/**
 * Функция поиска всех возможных привязок.
 * @param lineGuideStops - Точки останова гайдлайна.
 * @param itemBounds - Параметры объекта.
 */
export function getGuides(lineGuideStops: ILineGuideStops, itemBounds: ISnappingEdges): IGuide[] {
    const resultV = createLineGuideArray(lineGuideStops.vertical, itemBounds.vertical);
    const resultH = createLineGuideArray(lineGuideStops.horizontal, itemBounds.horizontal);

    const guides: IGuide[] = [];

    const minV = resultV.sort((a, b) => a.diff - b.diff)[0];
    const minH = resultH.sort((a, b) => a.diff - b.diff)[0];
    if (minV) {
        guides.push({
            lineGuide: minV.lineGuide,
            offset: minV.offset,
            orientation: 'V',
            snap: minV.snap,
        });
    }
    if (minH) {
        guides.push({
            lineGuide: minH.lineGuide,
            offset: minH.offset,
            orientation: 'H',
            snap: minH.snap,
        });
    }

    return guides;
}

/**
 * Функция отрисовки гайдлайна.
 * @param lineGuide - Параметры линии.
 * @param layer - Слой.
 * @param points - Точки.
 * @param position - Позиция линии.
 */
export function drawGuide(layer: Konva.Layer, points: number[], position: Vector2d) {
    const line = new Konva.Line({
        points: points,
        stroke: 'rgb(0, 161, 255)',
        strokeWidth: 1,
        name: 'guid-line',
        dash: [4, 6],
    })

    layer.add(line);
    line.absolutePosition(position)
}

/**
 * Функция отрисовки гайдлайнов.
 * @param guides - гайдлайны
 * @param layer - слой, в котором идет отрисовка
 */
export function drawGuides(guides: IGuide[], layer: Konva.Layer) {
    guides.forEach((lineGuide: IGuide) => {
        switch(lineGuide.orientation) {
            case 'H':
                drawGuide(layer, [-6000, 0, 6000, 0], {x: 0, y: lineGuide.lineGuide});
                break;
            case 'V':
                drawGuide(layer, [0, -6000, 0, 6000], {x: lineGuide.lineGuide, y: 0});
                break;
        }
    })
}

/** Функция пересчета позиции гайдлайнов.
 * @param lineGuide - Гайдлайн,
 * @param absPos - Абсолютная позиция.
 */
export function getLineGuidePosition (lineGuide: IGuide, absPos: Vector2d) {
    const lineGuidePositionCalculateHash: IMap<number> = {
        'V': absPos.x = lineGuide.lineGuide + lineGuide.offset,
        'H': absPos.y = lineGuide.lineGuide + lineGuide.offset,
    }

    return lineGuidePositionCalculateHash[lineGuide.orientation]
}

export function snapToLineGuides(stage: Stage, ev: KonvaEventObject<MouseEvent, Stage>) {
    const layer = stage.children[0];
    layer.find('.guid-line').forEach((l) => l.destroy());

    const lineGuideStops = getLineGuideStops(ev.target, stage);

    const itemBounds = getObjectSnappingEdges(ev.target);

    const guides = getGuides(lineGuideStops, itemBounds);

    if (!guides.length) {
        return;
    }

    drawGuides(guides, layer);

    const absPos = ev.target.absolutePosition();

    guides.forEach((lg) => {
        switch (lg.orientation) {
        case 'V': {
            absPos.x = lg.lineGuide + lg.offset;
            break;
        }
        case 'H': {
            absPos.y = lg.lineGuide + lg.offset;
            break;
        }
        }
    });
    ev.target.absolutePosition(absPos);
}

