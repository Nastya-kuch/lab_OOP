import type { Shape, Transform } from '../shapes/Shape';
import type { Point2D } from '../math/mat3';

export type EditorMode =
    | 'idle'
    | 'move'
    | 'resize'
    | 'rotate'
    | 'editPoints';


export type ResizeHandle =
    | 'tl' | 'tc' | 'tr'
    | 'ml' | 'mr'
    | 'bl' | 'bc' | 'br';


export interface DragStart {
    sceneX: number;
    sceneY: number;
    originalTransform: Transform;
    handle?: ResizeHandle;
    pointIndex?: number;
    originalPoints?: Point2D[];
}

export class EditorState {

    shapes: Shape[] = [];
    selectedShape: Shape | null = null;
    mode: EditorMode = 'idle';
    dragStart: DragStart | null = null;
    mouseX: number = 0;
    mouseY: number = 0;

    addShape(shape: Shape) {
        this.shapes.push(shape);
    }

    deleteSelected() {
        if (!this.selectedShape) return;
        this.shapes = this.shapes.filter(s => s !== this.selectedShape);
        this.selectedShape = null;
        this.mode = 'idle';
        this.dragStart = null;
    }

    moveSelectedUp() {
        if (!this.selectedShape) return;
        const idx = this.shapes.indexOf(this.selectedShape);
        if (idx === this.shapes.length - 1) return;
        const tmp = this.shapes[idx + 1];
        this.shapes[idx + 1] = this.shapes[idx];
        this.shapes[idx] = tmp;
    }

    moveSelectedDown() {
        if (!this.selectedShape) return;
        const idx = this.shapes.indexOf(this.selectedShape);
        if (idx === 0) return;
        const tmp = this.shapes[idx - 1];
        this.shapes[idx - 1] = this.shapes[idx];
        this.shapes[idx] = tmp;
    }

    moveSelectedToTop() {
        if (!this.selectedShape) return;
        this.shapes = this.shapes.filter(s => s !== this.selectedShape);
        this.shapes.push(this.selectedShape);
    }

    moveSelectedToBottom() {
        if (!this.selectedShape) return;
        this.shapes = this.shapes.filter(s => s !== this.selectedShape);
        this.shapes.unshift(this.selectedShape);
    }

    hitTestAt(sceneX: number, sceneY: number): Shape | null {
        for (let i = this.shapes.length - 1; i >= 0; i--) {
            if (this.shapes[i].hitTest(sceneX, sceneY)) {
                return this.shapes[i];
            }
        }
        return null;
    }

    getSelectedIndex(): number {
        if (!this.selectedShape) return -1;
        return this.shapes.indexOf(this.selectedShape);
    }
}