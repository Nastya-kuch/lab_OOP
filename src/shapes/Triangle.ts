import { Shape, type Bounds } from "./Shape";
import type { RasterRenderer, RGBA } from "../raster/RasterRenderer";
import type { Point2D } from "../math/mat3";

export class Tringle extends Shape {
    localA: Point2D;
    localB: Point2D;
    localC: Point2D;

    constructor(
        x1: number, y1: number,
        x2: number, y2: number,
        x3: number, y3: number
    ) {
        const cx = (x1 + x2 + x3) / 3;
        const cy = (y1 + y2 + y3) / 3;
        super(cx, cy);

        this.localA = {x: x1 - cx, y: y1 - cy};
        this.localB = {x: x2 - cx, y: y2 - cy};
        this.localC = {x: x3 - cx, y: y3 - cy};
    }

    getLocalBounds(): Bounds {
        const xs = [this.localA.x, this.localB.x, this.localC.x];
        const ys = [this.localA.y, this.localB.y, this.localC.y];
        return {
            minX: Math.min(...xs),
            minY: Math.min(...ys),
            maxX: Math.max(...xs),
            maxY: Math.max(...ys),
        };
    }

    getBounds(): Bounds {
        const dA = this.transformPointToDevice(this.localA.x, this.localA.y);
        const dB = this.transformPointToDevice(this.localB.x, this.localB.y);
        const dC = this.transformPointToDevice(this.localC.x, this.localC.y);

        const xs = [dA.x, dB.x, dC.x];
        const ys = [dA.y, dB.y, dC.y];
        return {
            minX: Math.min(...xs),
            minY: Math.min(...ys),
            maxX: Math.max(...xs),
            maxY: Math.max(...ys),
        };
    }

    hitTest(px: number, py: number): boolean {
        const local = this.transformPointToLocal(px, py);
        if (!local) return false;

        const sign = (
            ax: number, ay: number,
            bx: number, by: number,
            cx: number, cy: number
        ) => (ax - cx) * (by - cy) - (bx - cx) * (ay - cy);

        const d1 = sign(local.x, local.y, this.localA.x, this.localA.y, this.localB.x, this.localB.y);
        const d2 = sign(local.x, local.y, this.localB.x, this.localB.y, this.localC.x, this.localC.y);
        const d3 = sign(local.x, local.y, this.localC.x, this.localC.y, this.localA.x, this.localA.y);

        const hasNeg = (d1 < 0) || (d2 < 0) || (d3 < 0);
        const hasPos = (d1 > 0) || (d2 > 0) || (d3 > 0);

        return !(hasNeg && hasPos);
    }

    drawRaster(r: RasterRenderer): void {
        const dA = this.transformPointToDevice(this.localA.x, this.localA.y);
        const dB = this.transformPointToDevice(this.localB.x, this.localB.y);
        const dC = this.transformPointToDevice(this.localC.x, this.localC.y);

        const pts = [dA, dB, dC];

        const fill: RGBA = {
            ...this.fillStyle,
            a: Math.round(this.fillStyle.a * this.fillOpacity),
        };
        const stroke: RGBA = {
            ...this.strokeStyle,
            a: Math.round(this.strokeStyle.a * this.strokeOpacity),
        };

        r.fillPolygon(pts, fill);
        if(this.strokeWidth > 0) {
            r.strokePolygon(pts, stroke, this.strokeWidth);
        }
    }

    toJSON(): object {
        return {
            type: 'triangle',
            id: this.id,                              // ← id это отдельное поле
            x1: this.transform.x + this.localA.x,    // ← x1 было потеряно
            y1: this.transform.y + this.localA.y,
            x2: this.transform.x + this.localB.x,
            y2: this.transform.y + this.localB.y,
            x3: this.transform.x + this.localC.x,
            y3: this.transform.y + this.localC.y,
            fillStyle: this.fillStyle,
            strokeStyle: this.strokeStyle,
            strokeWidth: this.strokeWidth,
        };
    }
}