import type { KonvaEventObject } from "konva/lib/Node";
import type { Stage } from "konva/lib/Stage";

export interface EventHandlerFunction<T> {
    (this: Stage, event: KonvaEventObject<MouseEvent, Stage>, editor: T): Promise<void>;
}

export interface IHash<T> {
    [key: string]: EventHandlerFunction<T>;
};

export interface IMap<T> {
    [key: string]: T
}
