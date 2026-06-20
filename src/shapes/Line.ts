import { Shape, type Bounds } from './Shape';
import type { RasterRenderer, RGBA } from '../raster/RasterRenderer';
import type { Point2D } from '../math/mat3';

export class Line extends Shape {
    localA: Point2D;
    localB: Point2D;
    hitThreshold = 5;

    constructor(x0: number, y0: number, x1: number, y1: number) {
        const cx = (x0 + x1) / 2;
        const cy = (y0 + y1) / 2;
        super(cx, cy);

        this.localA = { x: x0 - cx, y: y0 - cy };
        this.localB = { x: x1 - cx, y: y1 - cy };
    }

    getLocalBounds(): Bounds {
        return {
            minX: Math.min(this.localA.x, this.localB.x),
            minY: Math.min(this.localA.y, this.localB.y),
            maxX: Math.max(this.localA.x, this.localB.x),
            maxY: Math.max(this.localA.y, this.localB.y),
        };
    }

    getBounds(): Bounds {
        const dA = this.transformPointToDevice(this.localA.x, this.localA.y);
        const dB = this.transformPointToDevice(this.localB.x, this.localB.y);

        return {
            minX: Math.min(dA.x, dB.x),
            minY: Math.min(dA.y, dB.y),
            maxX: Math.max(dA.x, dB.x),
            maxY: Math.max(dA.y, dB.y),
        };
    }

    hitTest(px: number, py: number): boolean {
        const local = this.transformPointToLocal(px, py);
        if (!local) return false;

        const dx = this.localB.x - this.localA.x;
        const dy = this.localB.y - this.localA.y;
        const lenSq = dx * dx + dy * dy;

        if (lenSq === 0) {
            return Math.hypot(local.x - this.localA.x, local.y - this.localA.y) <= this.hitThreshold;
        }

        const t = Math.max(0, Math.min(1,
            ((local.x - this.localA.x) * dx + (local.y - this.localA.y) * dy) / lenSq
        ));

        const closestX = this.localA.x + t * dx;
        const closestY = this.localA.y + t * dy;

        return Math.hypot(local.x - closestX, local.y - closestY) <= this.hitThreshold;
    }

    drawRaster(r: RasterRenderer): void {
        const dA = this.transformPointToDevice(this.localA.x, this.localA.y);
        const dB = this.transformPointToDevice(this.localB.x, this.localB.y);

        const stroke: RGBA = {
            ...this.strokeStyle,
            a: Math.round(this.strokeStyle.a * this.strokeOpacity),
        };

        r.strokeLine(dA.x, dA.y, dB.x, dB.y, stroke, this.strokeWidth);
    }

    toJSON(): object {
        return {
            type: 'line',
            id: this.id,
            x0: this.transform.x + this.localA.x,
            y0: this.transform.y + this.localA.y,
            x1: this.transform.x + this.localB.x,
            y1: this.transform.y + this.localB.y,
            strokeStyle: this.strokeStyle,
            strokeWidth: this.strokeWidth,
            strokeOpacity: this.strokeOpacity,
        };
    }
}