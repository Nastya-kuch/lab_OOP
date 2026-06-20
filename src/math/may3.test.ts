import { describe, test, expect } from 'vitest';
import { mat3, type Mat3 } from './mat3';

function expectMatCloseTo(actual: Mat3, expected: Mat3, eps = 1e-9) {
    for (let i = 0; i < 9; i++) {
        expect(actual[i]).toBeCloseTo(expected[i], Math.log10(1 / eps));
    }
}

function expectAffine(m: Mat3) {
    expect(m[6]).toBeCloseTo(0);
    expect(m[7]).toBeCloseTo(0);
    expect(m[8]).toBeCloseTo(1);
}

describe('mat3', () => {
    
    test('identity: full matrix', () => {
        const I = mat3.identity();
        const expected: Mat3 = [1, 0, 0, 0, 1, 0, 0, 0, 1];
        expectMatCloseTo(I, expected);
        expectAffine(I);
    });

    test('translate: exact matrix and transformPoint', () => {
        const tx = 10, ty = -5;
        const T = mat3.translate(tx, ty);
        const expected: Mat3 = [1, 0, tx, 0, 1, ty, 0, 0, 1];
        expectMatCloseTo(T, expected);
        expectAffine(T);

        const p = mat3.transformPoint(T, 3, 4);
        expect(p.x).toBeCloseTo(3 + tx);
        expect(p.y).toBeCloseTo(4 + ty);
    });

    test('scale: exact matrix and point behavior', () => {
        const sx = 2, sy = 0.5;
        const S = mat3.scale(sx, sy);
        const expected: Mat3 = [sx, 0, 0, 0, sy, 0, 0, 0, 1];
        expectMatCloseTo(S, expected);
        expectAffine(S);

        const p = mat3.transformPoint(S, 4, 6);
        expect(p.x).toBeCloseTo(4 * sx);
        expect(p.y).toBeCloseTo(6 * sy);
    });

    test('rotate: zero rotation gives identity', () => {
        const r0 = mat3.rotate(0);
        const I = mat3.identity();
        expectMatCloseTo(r0, I);
        expectAffine(r0);
    });

    test('rotate: 90 degrees rotation of point (1,0) to (0,1)', () => {
        const r90 = mat3.rotate(Math.PI / 2);
        const p = mat3.transformPoint(r90, 1, 0);
        expect(p.x).toBeCloseTo(0);
        expect(p.y).toBeCloseTo(1);
    });

    test('multiply: identity multiplication', () => {
        const T = mat3.translate(10, 5);
        const I = mat3.identity();
        const result = mat3.multiply(T, I);
        expectMatCloseTo(result, T);
    });

    test('multiply: composition T * R matches manual calculation', () => {
        const tx = 10, ty = 20;
        const angle = Math.PI / 4;
        
        const T = mat3.translate(tx, ty);
        const R = mat3.rotate(angle);
        const TR = mat3.multiply(T, R);
        
        const p = mat3.transformPoint(TR, 1, 0);
        

        const expectedX = Math.cos(angle) + tx;
        const expectedY = Math.sin(angle) + ty;
        
        expect(p.x).toBeCloseTo(expectedX);
        expect(p.y).toBeCloseTo(expectedY);
    });

    test('fromTransform: combines translation, rotation, scale correctly', () => {
        const tx = 100, ty = 50;
        const angle = Math.PI / 4;
        const sx = 2, sy = 1.5;
        
        const M = mat3.fromTransform(tx, ty, angle, sx, sy);
        expectAffine(M);
        
        
        const p = mat3.transformPoint(M, 1, 0);
        
    
        const scaledX = 1 * sx;
        const scaledY = 0 * sy;
        const rotatedX = scaledX * Math.cos(angle) - scaledY * Math.sin(angle);
        const rotatedY = scaledX * Math.sin(angle) + scaledY * Math.cos(angle);
        const expectedX = rotatedX + tx;
        const expectedY = rotatedY + ty;
        
        expect(p.x).toBeCloseTo(expectedX);
        expect(p.y).toBeCloseTo(expectedY);
    });

    test('invert: translation matrix inversion', () => {
        const T = mat3.translate(10, 20);
        const invT = mat3.invert(T);
        
        expect(invT).not.toBeNull();
        if (invT) {
            const expected = mat3.translate(-10, -20);
            expectMatCloseTo(invT, expected);
            
    
            const I = mat3.multiply(T, invT);
            const identity = mat3.identity();
            expectMatCloseTo(I, identity);
        }
    });

    test('invert: scale matrix inversion', () => {
        const S = mat3.scale(2, 3);
        const invS = mat3.invert(S);
        
        expect(invS).not.toBeNull();
        if (invS) {
            const expected = mat3.scale(0.5, 1/3);
            expectMatCloseTo(invS, expected);
            
        
            const I = mat3.multiply(S, invS);
            const identity = mat3.identity();
            expectMatCloseTo(I, identity);
        }
    });

    test('invert: rotation matrix inversion', () => {
        const angle = Math.PI / 6;
        const R = mat3.rotate(angle);
        const invR = mat3.invert(R);
        
        expect(invR).not.toBeNull();
        if (invR) {
            const expected = mat3.rotate(-angle);
            expectMatCloseTo(invR, expected);
            

            const I = mat3.multiply(R, invR);
            const identity = mat3.identity();
            expectMatCloseTo(I, identity);
        }
    });

    test('invert: degenerate matrix should return null', () => {
        
        expect(mat3.invert(mat3.scale(0, 1))).toBeNull();
    
        expect(mat3.invert(mat3.scale(1, 0))).toBeNull();
    
        expect(mat3.invert(mat3.scale(0, 0))).toBeNull();
    });

    test('transformPoint: point transformation with composite matrix', () => {
        const tx = 10, ty = 20;
        const angle = Math.PI / 3;
        const sx = 1.5, sy = 0.8;
        
        const M = mat3.fromTransform(tx, ty, angle, sx, sy);
        
    
        const testPoints = [
            { x: 0, y: 0 },
            { x: 1, y: 0 },
            { x: 0, y: 1 },
            { x: 2, y: 3 },
            { x: -1, y: -1 }
        ];
        
        for (const point of testPoints) {
            const result = mat3.transformPoint(M, point.x, point.y);
            
        
            const scaledX = point.x * sx;
            const scaledY = point.y * sy;
            const rotatedX = scaledX * Math.cos(angle) - scaledY * Math.sin(angle);
            const rotatedY = scaledX * Math.sin(angle) + scaledY * Math.cos(angle);
            const expectedX = rotatedX + tx;
            const expectedY = rotatedY + ty;
            
            expect(result.x).toBeCloseTo(expectedX);
            expect(result.y).toBeCloseTo(expectedY);
        }
    });

    test('randomized sanity: transformPoint matches manual steps for many deterministic cases', () => {
        for (let i = 0; i < 30; i++) {
            const tx = (i % 7) - 3;
            const ty = ((i * 3) % 11) - 5;
            const angle = (i * 0.37) % (2 * Math.PI);
            const sx = 0.2 + ((i % 5) * 0.6);
            const sy = 0.3 + ((i % 3) * 0.8);
            
            const M = mat3.fromTransform(tx, ty, angle, sx, sy);
            
            const px = (i % 5) - 2.5;
            const py = ((i * 2) % 7) - 3.5;
            
            const pFromM = mat3.transformPoint(M, px, py);
            
    
            const scaled = { x: px * sx, y: py * sy };
            const rotated = {
                x: scaled.x * Math.cos(angle) - scaled.y * Math.sin(angle),
                y: scaled.x * Math.sin(angle) + scaled.y * Math.cos(angle),
            };
            const manual = { x: rotated.x + tx, y: rotated.y + ty };
            
            expect(pFromM.x).toBeCloseTo(manual.x);
            expect(pFromM.y).toBeCloseTo(manual.y);
            expectAffine(M);
        }
    });
});