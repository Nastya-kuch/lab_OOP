// src/shapes/Shape.ts
import { mat3, type Mat3, type Point2D } from '../math/mat3';
import type { RasterRenderer, RGBA } from '../raster/RasterRenderer';

export interface Transform {
    x: number;
    y: number;
    rotation: number;
    scaleX: number;
    scaleY: number;
}

export interface Bounds {
    minX: number;
    minY: number;
    maxX: number;
    maxY: number;
}

let _nextId = 1;

export abstract class Shape {
    readonly id: number;
    transform: Transform;
    fillStyle: RGBA = { r: 100, g: 149, b: 237, a: 255 };
    fillOpacity: number = 1;
    strokeStyle: RGBA = {r: 255, g: 255, b: 255, a: 255};
    strokeWidth: number = 1;
    strokeOpacity: number = 1;

    constructor(x = 0, y = 0){
        this.id = _nextId++;
        this.transform = {
            x,
            y,
            rotation: 0,
            scaleX: 1,
            scaleY: 1,
        };
    }

    getLocalToDeviceMatrix(): Mat3 {
        const t = this.transform;
        return mat3.fromTransform(t.x, t.y, t.rotation, t.scaleX, t.scaleY);
    }

    getDeviceToLocalMatrix(): Mat3 | null {
        return mat3.invert(this.getLocalToDeviceMatrix());
    }

    transformPointToDevice(px: number, py: number): Point2D {
        const m = this.getLocalToDeviceMatrix();
        return mat3.transformPoint(m, px, py);
    }

    transformPointToLocal(px: number, py: number): Point2D | null {
        const m = this.getDeviceToLocalMatrix();
        if(!m) return null;
        return mat3.transformPoint(m, px, py);
    }

    getCenter(): Point2D {
        const b = this.getBounds();
        return {
            x: (b.minX + b.maxX) / 2,
            y: (b.minY + b.maxY) / 2,
        };
    }

    resizeFromDeviceAABB(minX: number, minY: number, maxX: number, maxY: number){
        this.transform.x = (minX + maxX) / 2;
        this.transform.y = (minY + maxY) / 2;

        const local = this.getLocalBounds();
        const localW = local.maxX - local.minX;
        const localH = local.maxY - local.minY;

        if (localW !== 0) this.transform.scaleX = (maxX - minX) / localW;
        if (localH !== 0) this.transform.scaleY = (maxY - minY) / localH;
    }

    setBounds(minX: number, minY: number, maxX: number, maxY: number){
        this.resizeFromDeviceAABB(minX, minY, maxX, maxY);
    }

    clone(): this {
        const copy = Object.create(Object.getPrototypeOf(this));
        Object.assign(copy, this);
        copy.id = _nextId++;
        copy.transform = {...this.transform};
        copy.fillStyle = {...this.fillStyle};
        copy.strokeStyle = {...this.strokeStyle};
        return copy;
    }

    
    getControlPoints(): Point2D[] {
        return []; 
    }

    setControlPoint(_index: number, _point: Point2D): void {
    }

    abstract drawRaster(r: RasterRenderer): void;
    abstract hitTest(px: number, py: number): boolean;
    abstract getBounds(): Bounds;
    abstract getLocalBounds(): Bounds;
    abstract toJSON(): object;
}