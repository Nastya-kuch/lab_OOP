import { useState, useCallback } from 'react';
import type { Shape } from '../shapes/Shape';
import type { ResizeHandle } from './EditorState';
import { EditorState } from './EditorState';
import type { Point2D } from '../math/mat3';

export function useEditor() {
    const [editorState] = useState(() => new EditorState());
    const [tick, setTick] = useState(0);
    const forceUpdate = useCallback(() => setTick(t => t + 1), []);


    const hitTestResizeHandle = useCallback((
        shape: Shape,
        sceneX: number,
        sceneY: number
    ): ResizeHandle | null => {
        const bounds = shape.getBounds();
        const hs = 10; 
        const cx = (bounds.minX + bounds.maxX) / 2;
        const cy = (bounds.minY + bounds.maxY) / 2;

        const handles: { handle: ResizeHandle; x: number; y: number }[] = [
            { handle: 'tl', x: bounds.minX, y: bounds.minY },
            { handle: 'tc', x: cx,          y: bounds.minY },
            { handle: 'tr', x: bounds.maxX, y: bounds.minY },
            { handle: 'ml', x: bounds.minX, y: cy          },
            { handle: 'mr', x: bounds.maxX, y: cy          },
            { handle: 'bl', x: bounds.minX, y: bounds.maxY },
            { handle: 'bc', x: cx,          y: bounds.maxY },
            { handle: 'br', x: bounds.maxX, y: bounds.maxY },
        ];

        for (const h of handles) {
            if (Math.abs(sceneX - h.x) <= hs && Math.abs(sceneY - h.y) <= hs) {
                return h.handle;
            }
        }
        return null;
    }, []);
    const hitTestRotateHandle = useCallback((
        shape: Shape,
        sceneX: number,
        sceneY: number
    ): boolean => {
        const bounds = shape.getBounds();
        const cx = (bounds.minX + bounds.maxX) / 2;
        const ry = bounds.minY - 24;
        return Math.abs(sceneX - cx) <= 10 && Math.abs(sceneY - ry) <= 10;
    }, []);

    const hitTestControlPoint = useCallback((
        shape: Shape,
        sceneX: number,
        sceneY: number
    ): number | null => {
        const pts = shape.getControlPoints();
        if (!pts.length) return null;

        for (let i = 0; i < pts.length; i++) {
            const dp = shape.transformPointToDevice(pts[i].x, pts[i].y);
            if (Math.abs(sceneX - dp.x) <= 8 && Math.abs(sceneY - dp.y) <= 8) {
                return i;
            }
        }
        return null;
    }, []);

    const onMouseDown = useCallback((sceneX: number, sceneY: number) => {
        const state = editorState;


        if (state.selectedShape) {

            if (hitTestRotateHandle(state.selectedShape, sceneX, sceneY)) {
                const bounds = state.selectedShape.getBounds();
                const center = {
                    x: (bounds.minX + bounds.maxX) / 2,
                    y: (bounds.minY + bounds.maxY) / 2,
                };
                state.mode = 'rotate';
                state.dragStart = {
                    sceneX,
                    sceneY,
                    originalTransform: { ...state.selectedShape.transform },
                };
                (state.dragStart as any).startAngle = Math.atan2(
                    sceneY - center.y,
                    sceneX - center.x
                );
                (state.dragStart as any).center = center;
                forceUpdate();
                return;
            }


            const handle = hitTestResizeHandle(state.selectedShape, sceneX, sceneY);
            if (handle) {
                state.mode = 'resize';
                state.dragStart = {
                    sceneX,
                    sceneY,
                    originalTransform: { ...state.selectedShape.transform },
                    handle,
                };
                forceUpdate();
                return;
            }

            const ptIdx = hitTestControlPoint(state.selectedShape, sceneX, sceneY);
            if (ptIdx !== null) {
                const originalPoints = state.selectedShape
                    .getControlPoints()
                    .map((p: Point2D) => ({ ...p }));
                state.mode = 'editPoints';
                state.dragStart = {
                    sceneX,
                    sceneY,
                    originalTransform: { ...state.selectedShape.transform },
                    pointIndex: ptIdx,
                    originalPoints,
                };
                forceUpdate();
                return;
            }
        }
        const hit = state.hitTestAt(sceneX, sceneY);

        if (hit) {
            state.selectedShape = hit;
            state.mode = 'move';
            state.dragStart = {
                sceneX,
                sceneY,
                originalTransform: { ...hit.transform },
            };
        } else {
            state.selectedShape = null;
            state.mode = 'idle';
            state.dragStart = null;
        }

        forceUpdate();
    }, [editorState, forceUpdate, hitTestResizeHandle, hitTestRotateHandle, hitTestControlPoint]);

    const onMouseMove = useCallback((sceneX: number, sceneY: number) => {
        const state = editorState;
        if (!state.dragStart || !state.selectedShape) return;

        const shape = state.selectedShape;
        const start = state.dragStart;
        const dx = sceneX - start.sceneX;
        const dy = sceneY - start.sceneY;

        if (state.mode === 'move') {
            shape.transform.x = start.originalTransform.x + dx;
            shape.transform.y = start.originalTransform.y + dy;
        }

        else if (state.mode === 'resize' && start.handle) {
            const local = shape.getLocalBounds();
            const localW = local.maxX - local.minX;
            const localH = local.maxY - local.minY;
            if (localW === 0 || localH === 0) return;

            let newScaleX = start.originalTransform.scaleX;
            let newScaleY = start.originalTransform.scaleY;
            const h = start.handle;

            if (h.includes('r')) newScaleX = (localW * start.originalTransform.scaleX + dx) / localW;
            if (h.includes('l')) newScaleX = (localW * start.originalTransform.scaleX - dx) / localW;
            if (h.includes('b')) newScaleY = (localH * start.originalTransform.scaleY + dy) / localH;
            if (h.includes('t')) newScaleY = (localH * start.originalTransform.scaleY - dy) / localH;

            const minScale = 0.05;
            shape.transform.scaleX = Math.max(minScale, newScaleX);
            shape.transform.scaleY = Math.max(minScale, newScaleY);
        }

        else if (state.mode === 'rotate') {
            const center = (start as any).center;
            const startAngle = (start as any).startAngle;
            if (center) {
                const currentAngle = Math.atan2(sceneY - center.y, sceneX - center.x);
                shape.transform.rotation = start.originalTransform.rotation + (currentAngle - startAngle);
            }
        }

        else if (state.mode === 'editPoints' &&
            start.pointIndex !== undefined &&
            start.originalPoints
        ) {
            const localCurrent = shape.transformPointToLocal(sceneX, sceneY);
            const localStart = shape.transformPointToLocal(start.sceneX, start.sceneY);
            if (localCurrent && localStart) {
                const orig = start.originalPoints[start.pointIndex];
                shape.setControlPoint(start.pointIndex, {
                    x: orig.x + (localCurrent.x - localStart.x),
                    y: orig.y + (localCurrent.y - localStart.y),
                });
            }
        }
    }, [editorState]);

    const onMouseUp = useCallback(() => {
        const state = editorState;
        state.dragStart = null;
        state.mode = state.selectedShape ? 'idle' : 'idle';
        forceUpdate();
    }, [editorState, forceUpdate]);

    const addShape = useCallback((shape: Shape) => {
        editorState.addShape(shape);
        editorState.selectedShape = shape;
        forceUpdate();
    }, [editorState, forceUpdate]);

    const deleteSelected = useCallback(() => {
        editorState.deleteSelected();
        forceUpdate();
    }, [editorState, forceUpdate]);

    const moveUp = useCallback(() => {
        editorState.moveSelectedUp();
        forceUpdate();
    }, [editorState, forceUpdate]);

    const moveDown = useCallback(() => {
        editorState.moveSelectedDown();
        forceUpdate();
    }, [editorState, forceUpdate]);

    const moveToTop = useCallback(() => {
        editorState.moveSelectedToTop();
        forceUpdate();
    }, [editorState, forceUpdate]);

    const moveToBottom = useCallback(() => {
        editorState.moveSelectedToBottom();
        forceUpdate();
    }, [editorState, forceUpdate]);

    return {
        editorState,
        tick,
        onMouseDown,
        onMouseMove,
        onMouseUp,
        addShape,
        deleteSelected,
        moveUp,
        moveDown,
        moveToTop,
        moveToBottom,
        forceUpdate,
    };
}