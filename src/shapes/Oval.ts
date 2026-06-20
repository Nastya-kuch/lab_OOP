import {Shape, type Bounds} from './Shape';
import type { RasterRenderer, RGBA } from '../raster/RasterRenderer';

export class Oval extends Shape{
    rx: number;
    ry: number;

    constructor(x: number, y: number, rx: number, ry: number){
        super(x, y);
        this.rx = rx;
        this.ry = ry;
    }

    getLocalBounds(): Bounds {
        return {
            minX: -this.rx,
            minY: -this.ry,
            maxX:  this.rx,
            maxY:  this.ry,
        };
    }

    private static STEPS = 64;

    getBounds(): Bounds {
        const pts = this.getDevicePoints();

        const xs = pts.map(p => p.x);
        const ys = pts.map(p => p.y);

        return {
            minX: Math.min(...xs),
            minY: Math.min(...ys),
            maxX: Math.max(...xs),
            maxY: Math.max(...ys),
        };
    }

    private getDevicePoints(){
        const pts = [];
        for (let i = 0; i < Oval.STEPS; i++){
            const angle = (2 * Math.PI * i) / Oval.STEPS;

            const lx = this.rx * Math.cos(angle);
            const ly = this.ry * Math.sin(angle);

            pts.push(this.transformPointToDevice(lx, ly));
        }
        return pts;
    }

    hitTest(px: number, py: number): boolean {
        const local = this.transformPointToLocal(px, py);
        if(!local) return false;

        const nx = local.x / this.rx;
        const ny = local.y / this.ry;

        return nx * nx + ny * ny <= 1;
    }

    drawRaster(r: RasterRenderer): void {
        const pts = this.getDevicePoints();

        const fill: RGBA = {
            ...this.fillStyle,
            a: Math.round(this.fillStyle.a * this.fillOpacity),
        };
        const stroke: RGBA = {
            ...this.strokeStyle,
            a: Math.round(this.strokeStyle.a * this.strokeOpacity),
        };

        r.fillPolygon(pts, fill);

        if (this.strokeWidth > 0){
            r.strokePolygon(pts, stroke, this.strokeWidth);
        }
    }

    toJSON(): object {
        return {
            type: 'oval',
            id: this.id,
            x: this.transform.x,
            y: this.transform.y,
            rotation: this.transform.rotation,
            scaleX: this.transform.scaleX,
            scaleY: this.transform.scaleY,
            rx: this.rx,
            ry: this.ry,
            fillStyle: this.fillStyle,
            fillOpacity: this.fillOpacity,
            strokeStyle: this.strokeStyle,
            strokeWidth: this.strokeWidth,
            strokeOpacity: this.strokeOpacity,
        };
    }
}