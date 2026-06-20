import { Shape, type Bounds } from './Shape';
import type { RasterRenderer, RGBA } from '../raster/RasterRenderer';
import type { Point2D } from '../math/mat3';

export type PathMode = 'polyline' | 'bezier' | 'catmull';

export class PathBezier extends Shape {
    anchors: Point2D[];
    mode: PathMode;
    closed: boolean;
    steps = 32;
    hitThreshold = 5;

    constructor(points: { x: number; y: number }[], mode: PathMode = 'polyline', closed = false) {
        const cx = points.reduce((s, p) => s + p.x, 0) / points.length;
        const cy = points.reduce((s, p) => s + p.y, 0) / points.length;
        super(cx, cy);


        this.anchors = points.map(p => ({ x: p.x - cx, y: p.y - cy }));
        this.mode = mode;
        this.closed = closed;
    }
    getControlPoints(): Point2D[] {
        return [...this.anchors];
    }

    setControlPoint(idx: number, pt: Point2D) {
        if (idx >= 0 && idx < this.anchors.length) {
            this.anchors[idx] = pt;
        }
    }

    addPointLocal(pt: Point2D, insertAtIndex?: number) {
        if (insertAtIndex === undefined) {
            this.anchors.push(pt);
        } else {
            this.anchors.splice(insertAtIndex, 0, pt);
        }
    }
    removePoint(index: number) {
        if (this.anchors.length > 2) {
            this.anchors.splice(index, 1);
        }
    }
    catmullToBeziers(): [Point2D, Point2D, Point2D, Point2D][] {
        const pts = this.closed
            ? [...this.anchors, this.anchors[0], this.anchors[1]] 
            : this.anchors;

        const segments: [Point2D, Point2D, Point2D, Point2D][] = [];
        const padded = this.closed
            ? [pts[pts.length - 1], ...pts]
            : [pts[0], ...pts, pts[pts.length - 1]];

        for (let i = 0; i < padded.length - 3; i++) {
            const p0 = padded[i];
            const p1 = padded[i + 1];
            const p2 = padded[i + 2];
            const p3 = padded[i + 3];
            const ctrl1: Point2D = {
                x: p1.x + (p2.x - p0.x) / 6,
                y: p1.y + (p2.y - p0.y) / 6,
            };
            const ctrl2: Point2D = {
                x: p2.x - (p3.x - p1.x) / 6,
                y: p2.y - (p3.y - p1.y) / 6,
            };

            segments.push([p1, ctrl1, ctrl2, p2]);
        }

        return segments;
    }
    flattenDevicePoints(): Point2D[] {
        if (this.anchors.length < 2) return [];

        if (this.mode === 'polyline') {
            return this._flattenPolyline();
        } else if (this.mode === 'bezier') {
            return this._flattenBezier();
        } else {
            return this._flattenCatmull();
        }
    }

    private _flattenPolyline(): Point2D[] {
        const pts = this.anchors.map(p =>
            this.transformPointToDevice(p.x, p.y)
        );
        if (this.closed && pts.length > 2) {
            pts.push(pts[0]);
        }
        return pts;
    }

    private _flattenBezier(): Point2D[] {
        const result: Point2D[] = [];
        const pts = this.anchors;

    
        for (let i = 0; i + 3 < pts.length; i += 3) {
            const p0 = pts[i];
            const p1 = pts[i + 1];
            const p2 = pts[i + 2];
            const p3 = pts[i + 3];

            for (let s = 0; s <= this.steps; s++) {
                const t = s / this.steps;
                const mt = 1 - t;
                const local: Point2D = {
                    x: mt*mt*mt * p0.x + 3*mt*mt*t * p1.x + 3*mt*t*t * p2.x + t*t*t * p3.x,
                    y: mt*mt*mt * p0.y + 3*mt*mt*t * p1.y + 3*mt*t*t * p2.y + t*t*t * p3.y,
                };
                result.push(this.transformPointToDevice(local.x, local.y));
            }
        }

        return result;
    }

    private _flattenCatmull(): Point2D[] {
        const segments = this.catmullToBeziers();
        const result: Point2D[] = [];

        for (const [p0, p1, p2, p3] of segments) {
            for (let s = 0; s <= this.steps; s++) {
                const t = s / this.steps;
                const mt = 1 - t;
                const local: Point2D = {
                    x: mt*mt*mt * p0.x + 3*mt*mt*t * p1.x + 3*mt*t*t * p2.x + t*t*t * p3.x,
                    y: mt*mt*mt * p0.y + 3*mt*mt*t * p1.y + 3*mt*t*t * p2.y + t*t*t * p3.y,
                };
                result.push(this.transformPointToDevice(local.x, local.y));
            }
        }

        return result;
    }
    getLocalBounds(): Bounds {
        const xs = this.anchors.map(p => p.x);
        const ys = this.anchors.map(p => p.y);
        return {
            minX: Math.min(...xs), minY: Math.min(...ys),
            maxX: Math.max(...xs), maxY: Math.max(...ys),
        };
    }

    getBounds(): Bounds {
        const pts = this.flattenDevicePoints();
        if (pts.length === 0) return { minX: 0, minY: 0, maxX: 0, maxY: 0 };

        const xs = pts.map(p => p.x);
        const ys = pts.map(p => p.y);
        return {
            minX: Math.min(...xs), minY: Math.min(...ys),
            maxX: Math.max(...xs), maxY: Math.max(...ys),
        };
    }

    hitTest(px: number, py: number): boolean {
        const pts = this.flattenDevicePoints();
        if (pts.length < 2) return false;

        let minDist = Infinity;
        for (let i = 0; i < pts.length - 1; i++) {
            const dist = distToSegment(px, py, pts[i], pts[i + 1]);
            if (dist < minDist) minDist = dist;
        }

        return minDist <= this.hitThreshold;
    }

    drawRaster(r: RasterRenderer): void {
        const pts = this.flattenDevicePoints();
        if (pts.length < 2) return;

        const stroke: RGBA = {
            ...this.strokeStyle,
            a: Math.round(this.strokeStyle.a * this.strokeOpacity),
        };

        for (let i = 0; i < pts.length - 1; i++) {
            r.strokeLine(pts[i].x, pts[i].y, pts[i+1].x, pts[i+1].y, stroke, this.strokeWidth);
        }

        if (this.closed && pts.length > 2) {
            const last = pts[pts.length - 1];
            r.strokeLine(last.x, last.y, pts[0].x, pts[0].y, stroke, this.strokeWidth);
        }
    }

    

    toJSON(): object {
        return {
            type: 'path-bezier',
            id: this.id,
            mode: this.mode,
            closed: this.closed,
            points: this.anchors.map(p => ({
                x: this.transform.x + p.x,
                y: this.transform.y + p.y,
            })),
            strokeStyle: this.strokeStyle,
            strokeWidth: this.strokeWidth,
        };
    }

    
}

function distToSegment(px: number, py: number, a: Point2D, b: Point2D): number {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const lenSq = dx * dx + dy * dy;
    if (lenSq === 0) return Math.hypot(px - a.x, py - a.y);
    const t = Math.max(0, Math.min(1, ((px - a.x) * dx + (py - a.y) * dy) / lenSq));
    return Math.hypot(px - (a.x + t * dx), py - (a.y + t * dy));
}