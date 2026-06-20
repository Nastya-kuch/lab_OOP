import { describe, test, expect } from 'vitest';
import { Rect } from './Rect';
import { Line } from './Line';
import { Oval } from './Oval';

describe('Rect', () => {

    describe('hitTest', () => {

        test('точка в центре — попадание', () => {
            const rect = new Rect(100, 100, 80, 40);
            expect(rect.hitTest(100, 100)).toBe(true);
        });

        test('точка внутри — попадание', () => {
            const rect = new Rect(100, 100, 80, 40);
            // rect занимает [60,140] по X и [80,120] по Y
            expect(rect.hitTest(110, 105)).toBe(true);
        });

        test('точка снаружи по X — промах', () => {
            const rect = new Rect(100, 100, 80, 40);
            expect(rect.hitTest(200, 100)).toBe(false);
        });

        test('точка снаружи по Y — промах', () => {
            const rect = new Rect(100, 100, 80, 40);
            expect(rect.hitTest(100, 50)).toBe(false);
        });

        test('точка на границе — попадание', () => {
            const rect = new Rect(100, 100, 80, 40);
            // правая граница = 100 + 40 = 140
            expect(rect.hitTest(140, 100)).toBe(true);
        });

        test('повёрнутый rect — точка которая была внутри теперь снаружи', () => {
            const rect = new Rect(100, 100, 80, 20);
            rect.transform.rotation = Math.PI / 2; // поворот 90°

            // До поворота точка (130, 100) была внутри (по X: 130 < 140)
            // После поворота 90° фигура стала высокой и узкой
            // по X теперь только [-10, 10] от центра
            expect(rect.hitTest(130, 100)).toBe(false);
        });

        test('масштабированный rect', () => {
            const rect = new Rect(0, 0, 100, 100);
            rect.transform.scaleX = 2; // растянули в 2 раза по X

            // Теперь по X фигура от -100 до 100
            expect(rect.hitTest(90, 0)).toBe(true);
            expect(rect.hitTest(110, 0)).toBe(false);
        });
    });
    describe('getBounds', () => {

        test('без трансформации — bounds равны геометрии', () => {
            const rect = new Rect(100, 100, 80, 40);
            const b = rect.getBounds();

            expect(b.minX).toBeCloseTo(60);  // 100 - 40
            expect(b.minY).toBeCloseTo(80);  // 100 - 20
            expect(b.maxX).toBeCloseTo(140); // 100 + 40
            expect(b.maxY).toBeCloseTo(120); // 100 + 20
        });

        test('поворот 90° — ширина и высота меняются местами', () => {
            const rect = new Rect(100, 100, 80, 40);
            rect.transform.rotation = Math.PI / 2;
            const b = rect.getBounds();

            // После поворота 90° ширина стала высотой и наоборот
            const width  = b.maxX - b.minX;
            const height = b.maxY - b.minY;

            expect(width).toBeCloseTo(40);
            expect(height).toBeCloseTo(80);
        });

        test('центр bounds совпадает с позицией фигуры', () => {
            const rect = new Rect(200, 150, 60, 30);
            rect.transform.rotation = Math.PI / 6; // 30°
            const b = rect.getBounds();

            const cx = (b.minX + b.maxX) / 2;
            const cy = (b.minY + b.maxY) / 2;

            expect(cx).toBeCloseTo(200);
            expect(cy).toBeCloseTo(150);
        });
    });
});

describe('Line', () => {

    describe('hitTest', () => {

        test('точка прямо на линии — попадание', () => {
            const line = new Line(0, 0, 100, 0);
            // середина горизонтальной линии
            expect(line.hitTest(50, 0)).toBe(true);
        });

        test('точка близко к линии — попадание', () => {
            const line = new Line(0, 0, 100, 0);
            // 3px от линии — меньше hitThreshold (5)
            expect(line.hitTest(50, 3)).toBe(true);
        });

        test('точка далеко от линии — промах', () => {
            const line = new Line(0, 0, 100, 0);
            // 20px от линии — больше hitThreshold
            expect(line.hitTest(50, 20)).toBe(false);
        });

        test('точка за пределом отрезка — промах', () => {
            const line = new Line(0, 0, 100, 0);
            // далеко правее конца линии
            expect(line.hitTest(200, 0)).toBe(false);
        });

        test('точка у конца отрезка — попадание', () => {
            const line = new Line(0, 0, 100, 0);
            expect(line.hitTest(0, 0)).toBe(true);
            expect(line.hitTest(100, 0)).toBe(true);
        });
    });

    describe('getBounds', () => {

        test('горизонтальная линия', () => {
            const line = new Line(0, 0, 100, 0);
            const b = line.getBounds();

            expect(b.minX).toBeCloseTo(0);
            expect(b.maxX).toBeCloseTo(100);
            expect(b.minY).toBeCloseTo(0);
            expect(b.maxY).toBeCloseTo(0);
        });

        test('вертикальная линия', () => {
            const line = new Line(50, 0, 50, 200);
            const b = line.getBounds();

            expect(b.minX).toBeCloseTo(50);
            expect(b.maxX).toBeCloseTo(50);
            expect(b.minY).toBeCloseTo(0);
            expect(b.maxY).toBeCloseTo(200);
        });

        test('диагональная линия', () => {
            const line = new Line(0, 0, 100, 100);
            const b = line.getBounds();

            expect(b.minX).toBeCloseTo(0);
            expect(b.minY).toBeCloseTo(0);
            expect(b.maxX).toBeCloseTo(100);
            expect(b.maxY).toBeCloseTo(100);
        });
    });
});

describe('Oval', () => {

    describe('hitTest', () => {

        test('центр эллипса — попадание', () => {
            const oval = new Oval(100, 100, 60, 30);
            expect(oval.hitTest(100, 100)).toBe(true);
        });

        test('точка внутри — попадание', () => {
            // Из лабораторной: rx=100, ry=50, точка (50,25) → 0.5 ≤ 1
            const oval = new Oval(0, 0, 100, 50);
            expect(oval.hitTest(50, 25)).toBe(true);
        });

        test('точка снаружи — промах', () => {
            // Из лабораторной: rx=100, ry=50, точка (120,60) → 2.88 > 1
            const oval = new Oval(0, 0, 100, 50);
            expect(oval.hitTest(120, 60)).toBe(false);
        });

        test('точка на оси X у границы — попадание', () => {
            const oval = new Oval(0, 0, 60, 30);
            expect(oval.hitTest(60, 0)).toBe(true);  // ровно на границе
            expect(oval.hitTest(61, 0)).toBe(false); // за границей
        });

        test('точка на оси Y у границы — попадание', () => {
            const oval = new Oval(0, 0, 60, 30);
            expect(oval.hitTest(0, 30)).toBe(true);
            expect(oval.hitTest(0, 31)).toBe(false);
        });

        test('угол эллипса с поворотом', () => {
            const oval = new Oval(0, 0, 60, 30);
            oval.transform.rotation = Math.PI / 2; // поворот 90°

            // После поворота rx и ry меняются ролями на экране
            // Точка (0, 55) теперь внутри (было бы снаружи без поворота)
            expect(oval.hitTest(0, 55)).toBe(true);
            expect(oval.hitTest(0, 65)).toBe(false);
        });
    });

    describe('getBounds', () => {

        test('без поворота — bounds по радиусам', () => {
            const oval = new Oval(100, 100, 60, 30);
            const b = oval.getBounds();

            expect(b.minX).toBeCloseTo(40);  // 100 - 60
            expect(b.maxX).toBeCloseTo(160); // 100 + 60
            expect(b.minY).toBeCloseTo(70);  // 100 - 30
            expect(b.maxY).toBeCloseTo(130); // 100 + 30
        });

        test('поворот 90° — rx и ry меняются ролями', () => {
            const oval = new Oval(0, 0, 60, 30);
            oval.transform.rotation = Math.PI / 2;
            const b = oval.getBounds();

            const width  = b.maxX - b.minX;
            const height = b.maxY - b.minY;

            // После поворота 90° ширина = 2*ry, высота = 2*rx
            expect(width).toBeCloseTo(60);
            expect(height).toBeCloseTo(120);
        });

        test('центр bounds совпадает с позицией', () => {
            const oval = new Oval(200, 150, 60, 30);
            oval.transform.rotation = Math.PI / 4; // 45°
            const b = oval.getBounds();

            expect((b.minX + b.maxX) / 2).toBeCloseTo(200);
            expect((b.minY + b.maxY) / 2).toBeCloseTo(150);
        });
    });
});

