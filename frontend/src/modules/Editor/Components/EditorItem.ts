import { ECursorTypes, EEventTypes, EShapeTypes, ESnapModes, EStates } from '../consts';
import type { Shape, ShapeConfig } from 'konva/lib/Shape';
import { handleDrag, handleMouseClick, handleMouseMove, handleMouseUp } from '../EventHandlers';
import { handleKeyDown, handleMouseDown } from '../EditorUtils/eventHandlers';
import type { IShapeConfig } from '../Models';
import Konva from 'konva';
import { defaultGridSize } from 'modules/Common/consts';
import { handleDblClick } from '../EventHandlers/handleDblCklick';
import { shapeInitialConfig } from '../consts';

const isSerializedKonvaNode = (node: unknown): node is { className: string } => {
    if (!node || typeof node !== 'object') {
        return false;
    }

    const candidate = node as { className?: unknown };
    return typeof candidate.className === 'string' && candidate.className.length > 0;
};

class Editor {
    public stage!: Konva.Stage;
    public state!: EStates;
    public snapMode!: ESnapModes;
    public prevEvent: EEventTypes | null = null;
    public shape: IShapeConfig = {
        shapeConfig: shapeInitialConfig
    };
    public activeShape!: Shape<ShapeConfig> | null;
    public activeShapeColor: string | CanvasGradient = "#000000";
    public hasDragChanges = false;
    public user: string = "";

    constructor(itemId: string, width: number, height: number, user: string, node?: unknown) {
        if (!itemId) {
            return;
        }

        if (!isSerializedKonvaNode(node)) {
            this.stage = new Konva.Stage({
                container: itemId,
                height: height,
                width: width
            });
        } else {
            this.stage = Konva.Node.create(node, itemId);
            this.stage.width(width);
            this.stage.height(height);
            const currentGridLayer = this.stage.find('.grid');
            if (currentGridLayer.length > 0) {
                currentGridLayer[0].destroy();
            }
            const layer = this.getLayer();
            const children = layer.getChildren();
            children.forEach((item) => {
                if (item instanceof Konva.Text) {
                    item.on(EEventTypes.DBLCLICK, handleDblClick(this));
                }
            })
        }

        this.snapMode = ESnapModes.NONE;

        this.user = user;
        this.state = EStates.WAIT;
        this.stage.on(EEventTypes.MOUSE_DOWN, handleMouseDown(this));
        this.stage.on(EEventTypes.MOUSE_MOVE, handleMouseMove(this));
        this.stage.on(EEventTypes.MOUSE_UP, handleMouseUp(this));
        this.stage.on(EEventTypes.CLICK, handleMouseClick(this));
        this.stage.on(EEventTypes.DRAG_MOVE, handleDrag(this));
        window.addEventListener('keydown', handleKeyDown(this));
    }

    private getLayer() {
        if (this.stage.children?.length > 0) {
            return this.stage?.children[0]
        }
        const layer = new Konva.Layer();
        this.stage?.add(layer);
        return layer;
    }

    public run() {
        if (!this.stage) {
            return;
        }

        const layer = this.getLayer();
        layer.draw();
    }

    public createShape(type: EShapeTypes) {
        if (!this.stage) {
            return;
        }
        this.state = EStates.ADD;
        this.stage.container().style.cursor = ECursorTypes.CROSSHAIR;
        this.shape = {
            ...this.shape,
            shapeType: type
        }
        if(this.shape.shapeType === EShapeTypes.text) {
            this.shape.shapeConfig.listening = true;
        }
    }

    public addGrid() {
        if(!this.stage) {
            return;
        }

        const currentGridLayer = this.stage.findOne('.grid');
        if (currentGridLayer) {
            currentGridLayer.visible(true);
            return;
        }

        const gridLayer = new Konva.Layer({name: 'grid'});
        const padding = defaultGridSize;
        for (let i = 0; i < (this.stage.width() / padding); i++) {
            gridLayer.add(new Konva.Line({
                points: [Math.round(i * padding) + 0.5, 0, Math.round(i * padding) + 0.5, this.stage.height()],
                stroke: '#ddd',
                strokeWidth: 0.5,
              }));
        }

        gridLayer.add(new Konva.Line({points: [0,0,10,10]}));
        for (let j = 0; j < this.stage.height() / padding; j++) {
            gridLayer.add(new Konva.Line({
                points: [0, Math.round(j * padding), this.stage.width(), Math.round(j * padding)],
                stroke: '#ddd',
                strokeWidth: 0.5
            }));
        }
        this.stage.add(gridLayer);
        gridLayer.cache();
    }

    public deleteGrid() {
        const gridLayer = this.stage.findOne('.grid');
        if (!gridLayer) {
            return;
        }

        gridLayer.visible(false);
    }
}

export default Editor;

