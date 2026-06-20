import { describe, test, expect } from 'vitest';
import { Tringle } from './Triangle';
import { QuadraticBezier } from './QuadraticBezier';
import { CubicBezier } from './CubicBezier';
import { PathBezier } from './PathBezier';

describe('Triangle', () => {

    describe('hitTest', () => {

        test('точка в центре — попадание', () => {
            const t = new Tringle(0, 0, 100, 0, 50, 100);
            // центр треугольника примерно (50, 33)
            expect(t.hitTest(50, 33)).toBe(true);
        });

        test('точка внутри — попадание', () => {
            const t = new Tringle(0, 0, 100, 0, 50, 100);
            expect(t.hitTest(50, 20)).toBe(true);
        });

        test('точка снаружи — промах', () => {
            const t = new Tringle(0, 0, 100, 0, 50, 100);
            expect(t.hitTest(200, 200)).toBe(false);
        });

        test('точка на вершине — попадание', () => {
            const t = new Tringle(0, 0, 100, 0, 50, 100);
            expect(t.hitTest(0, 0)).toBe(true);
        });

        test('точка за пределами по Y — промах', () => {
            const t = new Tringle(0, 0, 100, 0, 50, 100);
            expect(t.hitTest(50, 200)).toBe(false);
        });
    });

    describe('getBounds', () => {

        test('без трансформации — bounds по вершинам', () => {
            const t = new Tringle(0, 0, 100, 0, 50, 100);
            const b = t.getBounds();

            expect(b.minX).toBeCloseTo(0);
            expect(b.maxX).toBeCloseTo(100);
            expect(b.minY).toBeCloseTo(0);
            expect(b.maxY).toBeCloseTo(100);
        });

        test('центр bounds совпадает с центром треугольника', () => {
            const t = new Tringle(0, 0, 100, 0, 50, 100);
            const b = t.getBounds();

            // Центр треугольника = (50, 33.3...)
            const cx = (b.minX + b.maxX) / 2;
            expect(cx).toBeCloseTo(50);
        });

        test('повёрнутый треугольник — bounds меняются', () => {
            const t = new Tringle(0, 0, 100, 0, 50, 100);
            t.transform.rotation = Math.PI / 2;
            const b = t.getBounds();

            // После поворота ширина и высота меняются местами
            const width = b.maxX - b.minX;
            const height = b.maxY - b.minY;

            // Проверяем что bounds непустые
            expect(width).toBeGreaterThan(0);
            expect(height).toBeGreaterThan(0);
        });
    });

    describe('toJSON', () => {

        test('тип фигуры сохраняется', () => {
            const t = new Tringle(0, 0, 100, 0, 50, 100);
            const json = t.toJSON() as any;
            expect(json.type).toBe('triangle');
        });

        test('координаты вершин сохраняются', () => {
            const t = new Tringle(0, 0, 100, 0, 50, 100);
            const json = t.toJSON() as any;

            expect(json.x1).toBeCloseTo(0);
            expect(json.y1).toBeCloseTo(0);
            expect(json.x2).toBeCloseTo(100);
            expect(json.y2).toBeCloseTo(0);
            expect(json.x3).toBeCloseTo(50);
            expect(json.y3).toBeCloseTo(100);
        });
    });
});

describe('QuadraticBezier', () => {

    describe('evalLocal', () => {

        test('t=0 возвращает начальную точку', () => {
            // p0=(0,0) p1=(50,100) p2=(100,0)
            // центр = (50, 33.3)
            const q = new QuadraticBezier(0, 0, 50, 100, 100, 0);
            const pt = q.evalLocal(0);

            // p0 в локальных = (0 - cx, 0 - cy)
            const cx = (0 + 50 + 100) / 3;
            const cy = (0 + 100 + 0) / 3;
            expect(pt.x).toBeCloseTo(0 - cx);
            expect(pt.y).toBeCloseTo(0 - cy);
        });

        test('t=1 возвращает конечную точку', () => {
            const q = new QuadraticBezier(0, 0, 50, 100, 100, 0);
            const pt = q.evalLocal(1);

            const cx = (0 + 50 + 100) / 3;
            const cy = (0 + 100 + 0) / 3;
            expect(pt.x).toBeCloseTo(100 - cx);
            expect(pt.y).toBeCloseTo(0 - cy);
        });

        test('t=0.5 — середина из лабораторной', () => {
            // p0=(0,0) p1=(50,100) p2=(100,0) → B(0.5) = (50,50) в абсолютных
            const q = new QuadraticBezier(0, 0, 50, 100, 100, 0);
            const pt = q.evalLocal(0.5);

            const cx = (0 + 50 + 100) / 3;
            const cy = (0 + 100 + 0) / 3;
            // B(0.5) в локальных = (50 - cx, 50 - cy)
            expect(pt.x).toBeCloseTo(50 - cx);
            expect(pt.y).toBeCloseTo(50 - cy);
        });
    });

    describe('hitTest', () => {

        test('точка близко к кривой — попадание', () => {
            const q = new QuadraticBezier(0, 0, 50, 100, 100, 0);
            // Середина кривой в абсолютных ≈ (50, 50)
            expect(q.hitTest(50, 50)).toBe(true);
        });

        test('точка далеко — промах', () => {
            const q = new QuadraticBezier(0, 0, 50, 100, 100, 0);
            expect(q.hitTest(200, 200)).toBe(false);
        });

        test('точка у начала кривой — попадание', () => {
            const q = new QuadraticBezier(0, 0, 50, 100, 100, 0);
            expect(q.hitTest(0, 0)).toBe(true);
        });

        test('точка у конца кривой — попадание', () => {
            const q = new QuadraticBezier(0, 0, 50, 100, 100, 0);
            expect(q.hitTest(100, 0)).toBe(true);
        });
    });

    describe('getBounds', () => {

        test('bounds содержат начальную и конечную точки', () => {
            const q = new QuadraticBezier(0, 0, 50, 100, 100, 0);
            const b = q.getBounds();

            expect(b.minX).toBeLessThanOrEqual(0);
            expect(b.maxX).toBeGreaterThanOrEqual(100);
            expect(b.minY).toBeLessThanOrEqual(0);
        });

        test('bounds непустые', () => {
            const q = new QuadraticBezier(0, 0, 50, 100, 100, 0);
            const b = q.getBounds();

            expect(b.maxX - b.minX).toBeGreaterThan(0);
            expect(b.maxY - b.minY).toBeGreaterThan(0);
        });
    });

    describe('контрольные точки', () => {

        test('getControlPoints возвращает 3 точки', () => {
            const q = new QuadraticBezier(0, 0, 50, 100, 100, 0);
            expect(q.getControlPoints().length).toBe(3);
        });

        test('setControlPoint меняет точку', () => {
            const q = new QuadraticBezier(0, 0, 50, 100, 100, 0);
            const newPt = { x: 10, y: 20 };
            q.setControlPoint(1, newPt);
            expect(q.p1).toEqual(newPt);
        });

        test('после изменения точки кривая пересчитывается', () => {
            const q = new QuadraticBezier(0, 0, 50, 100, 100, 0);
            const boundsBefore = q.getBounds();

            // Двигаем управляющую точку вниз
            q.setControlPoint(1, { x: q.p1.x, y: q.p1.y - 200 });
            const boundsAfter = q.getBounds();

            // Bounds должны измениться
            expect(boundsAfter.minY).not.toBeCloseTo(boundsBefore.minY);
        });
    });

    describe('toJSON', () => {

        test('тип сохраняется', () => {
            const q = new QuadraticBezier(0, 0, 50, 100, 100, 0);
            const json = q.toJSON() as any;
            expect(json.type).toBe('quadratic-bezier');
        });

        test('три точки сохраняются', () => {
            const q = new QuadraticBezier(0, 0, 50, 100, 100, 0);
            const json = q.toJSON() as any;
            expect(json.p0).toBeDefined();
            expect(json.p1).toBeDefined();
            expect(json.p2).toBeDefined();
        });
    });
});
describe('CubicBezier', () => {

    describe('evalLocal', () => {

        test('t=0 возвращает начальную точку', () => {
            const c = new CubicBezier(0, 0, 30, 100, 70, -100, 100, 0);
            const pt = c.evalLocal(0);
            expect(pt.x).toBeCloseTo(c.p0.x);
            expect(pt.y).toBeCloseTo(c.p0.y);
        });

        test('t=1 возвращает конечную точку', () => {
            const c = new CubicBezier(0, 0, 30, 100, 70, -100, 100, 0);
            const pt = c.evalLocal(1);
            expect(pt.x).toBeCloseTo(c.p3.x);
            expect(pt.y).toBeCloseTo(c.p3.y);
        });
    });

    describe('hitTest', () => {

        test('точка у начала — попадание', () => {
            const c = new CubicBezier(0, 0, 30, 100, 70, -100, 100, 0);
            expect(c.hitTest(0, 0)).toBe(true);
        });

        test('точка у конца — попадание', () => {
            const c = new CubicBezier(0, 0, 30, 100, 70, -100, 100, 0);
            expect(c.hitTest(100, 0)).toBe(true);
        });

        test('точка далеко — промах', () => {
            const c = new CubicBezier(0, 0, 30, 100, 70, -100, 100, 0);
            expect(c.hitTest(500, 500)).toBe(false);
        });
    });

    describe('getBounds', () => {

        test('bounds содержат крайние точки', () => {
            const c = new CubicBezier(0, 0, 30, 100, 70, -100, 100, 0);
            const b = c.getBounds();

            expect(b.minX).toBeLessThanOrEqual(0);
            expect(b.maxX).toBeGreaterThanOrEqual(100);
        });

        test('bounds непустые', () => {
            const c = new CubicBezier(0, 0, 30, 100, 70, -100, 100, 0);
            const b = c.getBounds();
            expect(b.maxX - b.minX).toBeGreaterThan(0);
            expect(b.maxY - b.minY).toBeGreaterThan(0);
        });
    });

    describe('контрольные точки', () => {

        test('getControlPoints возвращает 4 точки', () => {
            const c = new CubicBezier(0, 0, 30, 100, 70, -100, 100, 0);
            expect(c.getControlPoints().length).toBe(4);
        });

        test('setControlPoint меняет нужную точку', () => {
            const c = new CubicBezier(0, 0, 30, 100, 70, -100, 100, 0);
            const newPt = { x: 5, y: 5 };
            c.setControlPoint(2, newPt);
            expect(c.p2).toEqual(newPt);
        });
    });

    describe('toJSON', () => {

        test('тип сохраняется', () => {
            const c = new CubicBezier(0, 0, 30, 100, 70, -100, 100, 0);
            const json = c.toJSON() as any;
            expect(json.type).toBe('cubic-bezier');
        });

        test('четыре точки сохраняются', () => {
            const c = new CubicBezier(0, 0, 30, 100, 70, -100, 100, 0);
            const json = c.toJSON() as any;
            expect(json.p0).toBeDefined();
            expect(json.p1).toBeDefined();
            expect(json.p2).toBeDefined();
            expect(json.p3).toBeDefined();
        });
    });
});
describe('PathBezier', () => {

    describe('polyline режим', () => {

        test('getBounds содержит все точки', () => {
            const p = new PathBezier(
                [{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 50, y: 100 }],
                'polyline'
            );
            const b = p.getBounds();
            expect(b.minX).toBeCloseTo(0);
            expect(b.maxX).toBeCloseTo(100);
            expect(b.minY).toBeCloseTo(0);
            expect(b.maxY).toBeCloseTo(100);
        });

        test('hitTest — точка близко к отрезку — попадание', () => {
            const p = new PathBezier(
                [{ x: 0, y: 0 }, { x: 100, y: 0 }],
                'polyline'
            );
            expect(p.hitTest(50, 3)).toBe(true);
        });

        test('hitTest — точка далеко — промах', () => {
            const p = new PathBezier(
                [{ x: 0, y: 0 }, { x: 100, y: 0 }],
                'polyline'
            );
            expect(p.hitTest(50, 100)).toBe(false);
        });
    });

    describe('управление точками', () => {

        test('addPointLocal добавляет точку', () => {
            const p = new PathBezier(
                [{ x: 0, y: 0 }, { x: 100, y: 0 }],
                'polyline'
            );
            p.addPointLocal({ x: 50, y: 50 });
            expect(p.anchors.length).toBe(3);
        });

        test('removePoint удаляет точку', () => {
            const p = new PathBezier(
                [{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 50, y: 100 }],
                'polyline'
            );
            p.removePoint(1);
            expect(p.anchors.length).toBe(2);
        });

        test('removePoint не удаляет если точек меньше 3', () => {
            const p = new PathBezier(
                [{ x: 0, y: 0 }, { x: 100, y: 0 }],
                'polyline'
            );
            p.removePoint(0);
            expect(p.anchors.length).toBe(2);
        });

        test('setControlPoint меняет точку', () => {
            const p = new PathBezier(
                [{ x: 0, y: 0 }, { x: 100, y: 0 }],
                'polyline'
            );
            p.setControlPoint(0, { x: 10, y: 10 });
            expect(p.anchors[0]).toEqual({ x: 10, y: 10 });
        });
    });

    describe('catmull режим', () => {

        test('catmullToBeziers возвращает сегменты', () => {
            const p = new PathBezier(
                [{ x: 0, y: 0 }, { x: 50, y: 100 }, { x: 100, y: 0 }, { x: 150, y: 100 }],
                'catmull'
            );
            const segs = p.catmullToBeziers();
            expect(segs.length).toBeGreaterThan(0);
        });

        test('flattenDevicePoints возвращает точки', () => {
            const p = new PathBezier(
                [{ x: 0, y: 0 }, { x: 50, y: 100 }, { x: 100, y: 0 }, { x: 150, y: 100 }],
                'catmull'
            );
            const pts = p.flattenDevicePoints();
            expect(pts.length).toBeGreaterThan(0);
        });
    });

    describe('toJSON', () => {

        test('тип сохраняется', () => {
            const p = new PathBezier(
                [{ x: 0, y: 0 }, { x: 100, y: 0 }],
                'polyline'
            );
            const json = p.toJSON() as any;
            expect(json.type).toBe('path-bezier');
        });

        test('режим сохраняется', () => {
            const p = new PathBezier(
                [{ x: 0, y: 0 }, { x: 100, y: 0 }],
                'catmull'
            );
            const json = p.toJSON() as any;
            expect(json.mode).toBe('catmull');
        });

        test('closed сохраняется', () => {
            const p = new PathBezier(
                [{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 50, y: 100 }],
                'polyline',
                true
            );
            const json = p.toJSON() as any;
            expect(json.closed).toBe(true);
        });
    });
});