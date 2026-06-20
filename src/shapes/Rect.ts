import { Shape, type Bounds} from './Shape';
import type { RasterRenderer, RGBA } from '../raster/RasterRenderer';

export class Rect extends Shape {
    w: number;
    h: number;

    constructor(x: number, y: number, w: number, h:number){
        super(x, y);
        this.w = w;
        this.h = h;
    }

    getLocalBounds(): Bounds {
        return{
            minX: -this.w / 2,
            minY: -this.h / 2,
            maxX: this.w / 2,
            maxY: this.h / 2,
        };
    }

    getBounds(): Bounds {
        const corners = [
            {x: -this.w / 2, y: -this.h / 2},
            {x:  this.w / 2, y: -this.h / 2},
            {x:  this.w / 2, y:  this.h / 2},
            {x: -this.w / 2, y:  this.h / 2},
        ];

        const deviceCorners = corners.map( p=>
            this.transformPointToDevice(p.x, p.y)
        );

        const xs = deviceCorners.map(p => p.x);
        const ys = deviceCorners.map(p => p.y);

        return {
            minX: Math.min(...xs),
            minY: Math.min(...ys),
            maxX: Math.max(...xs),
            maxY: Math.max(...ys),
        };
    }

    hitTest(px: number, py: number): boolean {
        const local = this.transformPointToLocal(px,py);
        if(!local) return false;

        return (
            local.x >= -this.w / 2 &&
            local.x <= this.w / 2 &&
            local.y >= -this.h / 2 &&
            local.y <= this.h / 2
        );
    }

    drawRaster(r: RasterRenderer): void {
        const corners = [
            {x: -this.w / 2, y: -this.h / 2},
            {x:  this.w / 2, y: -this.h / 2},
            {x:  this.w / 2, y:  this.h / 2},
            {x: -this.w / 2, y: this.h / 2},
        ];

        const pts = corners.map(p => this.transformPointToDevice(p.x, p.y));

        const fill: RGBA = {
            ...this.fillStyle,
            a: Math.round(this.fillStyle.a * this.fillOpacity),
        };
        const stroke: RGBA = {
            ...this.strokeStyle,
            a: Math.round(this.strokeStyle.a * this.strokeOpacity),
        };

        r.fillPolygon(pts, fill);

        if(this.strokeWidth > 0){
            r.strokePolygon(pts, stroke, this.strokeWidth);
        }
    }

    toJSON(): object {
        return {
            type: 'react',
            id: this.id,
            x: this.transform.x,
            y: this.transform.y,
            rotation: this.transform.rotation,
            scaleX: this.transform.scaleX,
            scaleY: this.transform.scaleY,
            w: this.w,
            h: this.h,
            fillStyle: this.fillStyle,
            fillOpacity: this.fillOpacity,
            strokeStyle: this.strokeStyle,
            strokeWidth: this.strokeWidth,
            strokeOpacity: this.strokeOpacity,
        };
    }
}