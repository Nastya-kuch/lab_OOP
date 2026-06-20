import { Shape, type Bounds } from './Shape';
import type { RasterRenderer, RGBA } from '../raster/RasterRenderer';
import type { Point2D } from '../math/mat3';

export class CubicBezier extends Shape {

    p0: Point2D;
    p1: Point2D; 
    p2: Point2D; 
    p3: Point2D; 

    steps = 32;
    hitThreshold = 5;

    constructor(
        x0: number, y0: number,
        x1: number, y1: number,
        x2: number, y2: number,
        x3: number, y3: number
    ) {
        const cx = (x0 + x1 + x2 + x3) / 4;
        const cy = (y0 + y1 + y2 + y3) / 4;
        super(cx, cy);

        this.p0 = { x: x0 - cx, y: y0 - cy };
        this.p1 = { x: x1 - cx, y: y1 - cy };
        this.p2 = { x: x2 - cx, y: y2 - cy };
        this.p3 = { x: x3 - cx, y: y3 - cy };
    }


    evalLocal(t: number): Point2D {
        const mt = 1 - t;
        const mt2 = mt * mt;
        const mt3 = mt2 * mt;
        const t2 = t * t;
        const t3 = t2 * t;
        return {
            x: mt3 * this.p0.x + 3 * mt2 * t * this.p1.x + 3 * mt * t2 * this.p2.x + t3 * this.p3.x,
            y: mt3 * this.p0.y + 3 * mt2 * t * this.p1.y + 3 * mt * t2 * this.p2.y + t3 * this.p3.y,
        };
    }

    flattenDevicePoints(): Point2D[] {
        const pts: Point2D[] = [];
        for (let i = 0; i <= this.steps; i++) {
            const local = this.evalLocal(i / this.steps);
            pts.push(this.transformPointToDevice(local.x, local.y));
        }
        return pts;
    }

    getLocalBounds(): Bounds {
        const xs: number[] = [];
        const ys: number[] = [];
        for (let i = 0; i <= this.steps; i++) {
            const p = this.evalLocal(i / this.steps);
            xs.push(p.x); ys.push(p.y);
        }
        return {
            minX: Math.min(...xs), minY: Math.min(...ys),
            maxX: Math.max(...xs), maxY: Math.max(...ys),
        };
    }

    getBounds(): Bounds {
        const pts = this.flattenDevicePoints();
        const xs = pts.map(p => p.x);
        const ys = pts.map(p => p.y);
        return {
            minX: Math.min(...xs), minY: Math.min(...ys),
            maxX: Math.max(...xs), maxY: Math.max(...ys),
        };
    }

    hitTest(px: number, py: number): boolean {
        const pts = this.flattenDevicePoints();
        let minDist = Infinity;
        for (let i = 0; i < pts.length - 1; i++) {
            const dist = distToSegment(px, py, pts[i], pts[i + 1]);
            if (dist < minDist) minDist = dist;
        }
        return minDist <= this.hitThreshold;
    }

    getControlPoints(): Point2D[] {
        return [this.p0, this.p1, this.p2, this.p3];
    }
    setControlPoint(idx: number, pt: Point2D) {
        if (idx === 0) this.p0 = pt;
        else if (idx === 1) this.p1 = pt;
        else if (idx === 2) this.p2 = pt;
        else if (idx === 3) this.p3 = pt;
    }

    drawRaster(r: RasterRenderer): void {
        const pts = this.flattenDevicePoints();
        const stroke: RGBA = {
            ...this.strokeStyle,
            a: Math.round(this.strokeStyle.a * this.strokeOpacity),
        };
        for (let i = 0; i < pts.length - 1; i++) {
            r.strokeLine(pts[i].x, pts[i].y, pts[i+1].x, pts[i+1].y, stroke, this.strokeWidth);
        }
    }

    

    toJSON(): object {
        return {
            type: 'cubic-bezier',
            id: this.id,
            p0: { x: this.transform.x + this.p0.x, y: this.transform.y + this.p0.y },
            p1: { x: this.transform.x + this.p1.x, y: this.transform.y + this.p1.y },
            p2: { x: this.transform.x + this.p2.x, y: this.transform.y + this.p2.y },
            p3: { x: this.transform.x + this.p3.x, y: this.transform.y + this.p3.y },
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

