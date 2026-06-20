import type { Shape } from '../shapes/Shape';
import { Rect } from '../shapes/Rect';
import { Line } from '../shapes/Line';
import { Oval } from '../shapes/Oval';
import { Tringle } from '../shapes/Triangle';
import { QuadraticBezier } from '../shapes/QuadraticBezier';
import { CubicBezier } from '../shapes/CubicBezier';
import { PathBezier } from '../shapes/PathBezier';

export function shapeFromJSON(data: any): Shape | null {
    if (!data || !data.type) return null;

    let shape: Shape | null = null;

    switch (data.type) {
        case 'rect':
            shape = new Rect(data.x, data.y, data.w, data.h);
            break;

        case 'line':
            shape = new Line(data.x0, data.y0, data.x1, data.y1);
            break;

        case 'oval':
            shape = new Oval(data.x, data.y, data.rx, data.ry);
            break;

        case 'triangle':
            shape = new Tringle(
                data.x1, data.y1,
                data.x2, data.y2,
                data.x3, data.y3
            );
            break;

        case 'quadratic-bezier':
            shape = new QuadraticBezier(
                data.p0.x, data.p0.y,
                data.p1.x, data.p1.y,
                data.p2.x, data.p2.y,
            );
            break;

        case 'cubic-bezier':
            shape = new CubicBezier(
                data.p0.x, data.p0.y,
                data.p1.x, data.p1.y,
                data.p2.x, data.p2.y,
                data.p3.x, data.p3.y,
            );
            break;

        case 'path-bezier':
            shape = new PathBezier(
                data.points,
                data.mode,
                data.closed
            );
            break;

        default:
            console.warn('Неизвестный тип:', data.type);
            return null;
    }

    if (shape) {
        shape.transform.rotation = data.rotation ?? 0;
        shape.transform.scaleX   = data.scaleX   ?? 1;
        shape.transform.scaleY   = data.scaleY   ?? 1;

        if (data.fillStyle)                    shape.fillStyle    = data.fillStyle;
        if (data.fillOpacity   !== undefined)  shape.fillOpacity  = data.fillOpacity;
        if (data.strokeStyle)                  shape.strokeStyle  = data.strokeStyle;
        if (data.strokeWidth   !== undefined)  shape.strokeWidth  = data.strokeWidth;
        if (data.strokeOpacity !== undefined)  shape.strokeOpacity = data.strokeOpacity;
    }

    return shape;
}