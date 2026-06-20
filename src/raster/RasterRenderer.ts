export type RGBA = { r: number; g: number; b: number; a: number };
export type LineAlg = 'bresenham' | 'wu';

export function clampByte(v: number): number {
    return Math.max(0, Math.min(255, v));
}

export function hexToRGBA(hex: string, alpha = 255): RGBA {
    let hexClean = hex.startsWith('#') ? hex.slice(1) : hex;
    if (hexClean.length === 3) {
        hexClean = hexClean.split('').map(c => c + c).join('');
    }
    if (hexClean.length !== 6) {
        throw new Error('Invalid HEX color format');
    }
    const r = parseInt(hexClean.slice(0, 2), 16);
    const g = parseInt(hexClean.slice(2, 4), 16);
    const b = parseInt(hexClean.slice(4, 6), 16);
    return { r, g, b, a: alpha };
}

export class RasterRenderer {
    private ctx: CanvasRenderingContext2D;
    private imageData: ImageData | null = null;
    private buf!: Uint8ClampedArray;
    
    cssWidth = 800;
    cssHeight = 600;
    
    private physicalWidth = 0;
    private physicalHeight = 0;
    
    dpr = 1;

    private canvas: HTMLCanvasElement;
    private _onWindowResize: () => void;
    private lineAlg: LineAlg = 'bresenham';
    
    constructor(canvas: HTMLCanvasElement) {
        this.canvas = canvas;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
            throw new Error('No 2D context');
        }
        this.ctx = ctx;
        this._onWindowResize = () => this.resize();
        window.addEventListener('resize', this._onWindowResize);

        this.canvas.style.width = `${this.cssWidth}px`;
        this.canvas.style.height = `${this.cssHeight}px`;
        
        this.resize();
    }
    
    dispose() {
        window.removeEventListener('resize', this._onWindowResize);
    }
    
    setLineAlgorithm(a: LineAlg) {
        this.lineAlg = a;
    }
    
    getLineAlgorithm(): LineAlg {
        return this.lineAlg;
    }
    
    drawLine(x0: number, y0: number, x1: number, y1: number, color: RGBA) {
        if (this.lineAlg === 'wu') {
            this.drawLineWu(x0, y0, x1, y1, color);
        } else {
            this.drawLineBrassenham(x0, y0, x1, y1, color);
        }
    }
    
    private idx(x: number, y: number): number {
    
        return (y * this.physicalWidth + x) * 4;
    }
    
    setPixel(x: number, y: number, color: RGBA) {
    
        if (x < 0 || x >= this.physicalWidth || y < 0 || y >= this.physicalHeight) return;
        const i = this.idx(x, y);
        this.buf[i] = color.r;
        this.buf[i + 1] = color.g;
        this.buf[i + 2] = color.b;
        this.buf[i + 3] = color.a;
    }
    
private blendPixel(x: number, y: number, color: RGBA, alphaFactor = 1) {
    if (x < 0 || x >= this.physicalWidth || y < 0 || y >= this.physicalHeight) return;
    const i = this.idx(x, y);
    
    let srcAlpha = (color.a / 255) * alphaFactor;
    srcAlpha = Math.min(1, Math.max(0, srcAlpha));
    
    if (srcAlpha === 0) return;
    
    const dstAlpha = this.buf[i + 3] / 255;
    
    const srcR = (color.r / 255) * srcAlpha;
    const srcG = (color.g / 255) * srcAlpha;
    const srcB = (color.b / 255) * srcAlpha;
    
    const dstR = (this.buf[i] / 255) * dstAlpha;
    const dstG = (this.buf[i + 1] / 255) * dstAlpha;
    const dstB = (this.buf[i + 2] / 255) * dstAlpha;
    
    const outR = srcR + dstR * (1 - srcAlpha);
    const outG = srcG + dstG * (1 - srcAlpha);
    const outB = srcB + dstB * (1 - srcAlpha);
    const outAlpha = srcAlpha + dstAlpha * (1 - srcAlpha);
    
    if (outAlpha === 0) {
        this.buf[i] = 0;
        this.buf[i + 1] = 0;
        this.buf[i + 2] = 0;
        this.buf[i + 3] = 0;
    } else {
        this.buf[i] = Math.min(255, Math.max(0, Math.round((outR / outAlpha) * 255)));
        this.buf[i + 1] = Math.min(255, Math.max(0, Math.round((outG / outAlpha) * 255)));
        this.buf[i + 2] = Math.min(255, Math.max(0, Math.round((outB / outAlpha) * 255)));
        this.buf[i + 3] = Math.min(255, Math.max(0, Math.round(outAlpha * 255)));
    }
}
    
    resize() {
        const dpr = window.devicePixelRatio || 1;
        this.dpr = dpr;
        
        this.physicalWidth = Math.floor(this.cssWidth * dpr);
        this.physicalHeight = Math.floor(this.cssHeight * dpr);
        
        this.canvas.width = this.physicalWidth;
        this.canvas.height = this.physicalHeight;
        
        this.canvas.style.width = `${this.cssWidth}px`;
        this.canvas.style.height = `${this.cssHeight}px`;
        
        this.imageData = this.ctx.createImageData(this.physicalWidth, this.physicalHeight);
        this.buf = this.imageData.data;
    }
    
    beginFrame(clear = true) {
        if (clear && this.buf) {
            this.buf.fill(0);
        }
    }
    
    commit() {
        if (this.imageData) {
            this.ctx.putImageData(this.imageData, 0, 0);
        }
    }
    
    drawLineBrassenham(x0: number, y0: number, x1: number, y1: number, color: RGBA) {
        let x = Math.round(x0);
        let y = Math.round(y0);
        const x1r = Math.round(x1);
        const y1r = Math.round(y1);

        const dx = Math.abs(x1r - x);
        const dy = Math.abs(y1r - y);
        const sx = x < x1r ? 1 : -1;
        const sy = y < y1r ? 1 : -1;
        let err = dx - dy;

        while (true) {
            this.setPixel(x, y, color);
            if (x === x1r && y === y1r) break;
            const e2 = 2 * err;
            if (e2 > -dy) {
                err -= dy;
                x += sx;
            }
            if (e2 < dx) {
                err += dx;
                y += sy;
            }
        }
    }
    
drawLineWu(x0: number, y0: number, x1: number, y1: number, color: RGBA) {
    const ipart = (x: number) => Math.floor(x);
    const round = (x: number) => Math.round(x);
    const fpart = (x: number) => x - Math.floor(x);
    const rfpart = (x: number) => 1 - fpart(x);
    
    let steep = Math.abs(y1 - y0) > Math.abs(x1 - x0);
    
    if (steep) {
        [x0, y0] = [y0, x0];
        [x1, y1] = [y1, x1];
    }
    
    if (x0 > x1) {
        [x0, x1] = [x1, x0];
        [y0, y1] = [y1, y0];
    }
    
    const dx = x1 - x0;
    const dy = y1 - y0;
    const gradient = dy / dx;
    
    let xEnd = round(x0);
    let yEnd = y0 + gradient * (xEnd - x0);
    let xGap = rfpart(x0 + 0.5);
    let xPixel1 = xEnd;
    let yPixel1 = ipart(yEnd);
    
    if (steep) {
        this.blendPixel(yPixel1, xPixel1, color, rfpart(yEnd) * xGap);
        this.blendPixel(yPixel1 + 1, xPixel1, color, fpart(yEnd) * xGap);
    } else {
        this.blendPixel(xPixel1, yPixel1, color, rfpart(yEnd) * xGap);
        this.blendPixel(xPixel1, yPixel1 + 1, color, fpart(yEnd) * xGap);
    }
    
    let y = yEnd + gradient;
    
    xEnd = round(x1);
    yEnd = y1 + gradient * (xEnd - x1);
    xGap = fpart(x1 + 0.5);
    let xPixel2 = xEnd;
    let yPixel2 = ipart(yEnd);
    

    for (let x = xPixel1 + 1; x <= xPixel2 - 1; x++) {
        if (steep) {
            this.blendPixel(ipart(y), x, color, rfpart(y));
            this.blendPixel(ipart(y) + 1, x, color, fpart(y));
        } else {
            this.blendPixel(x, ipart(y), color, rfpart(y));
            this.blendPixel(x, ipart(y) + 1, color, fpart(y));
        }
        y += gradient;
    }
    
    if (steep) {
        this.blendPixel(yPixel2, xPixel2, color, rfpart(yEnd) * xGap);
        this.blendPixel(yPixel2 + 1, xPixel2, color, fpart(yEnd) * xGap);
    } else {
        this.blendPixel(xPixel2, yPixel2, color, rfpart(yEnd) * xGap);
        this.blendPixel(xPixel2, yPixel2 + 1, color, fpart(yEnd) * xGap);
    }
}
    
    private drawHSpan(y: number, x0: number, x1: number, color: RGBA) {
    let start = Math.round(Math.min(x0, x1));
    let end = Math.round(Math.max(x0, x1));

    if (y < 0 || y >= this.physicalHeight) return;

    for (let x = start; x <= end; x++) {
        this.blendPixel(x, y, color, 1);
    }
}
    
    fillPolygon(points: { x: number; y: number }[], color: RGBA) {
        if (points.length < 3) return;
        
        const roundedPoints = points.map(p => ({ x: Math.round(p.x), y: Math.round(p.y) }));
        
        let minY = Math.min(...roundedPoints.map(p => p.y));
        let maxY = Math.max(...roundedPoints.map(p => p.y));
        
        minY = Math.max(0, minY);
        maxY = Math.min(this.physicalHeight - 1, maxY);
        
        for (let y = minY; y <= maxY; y++) {
            const intersections: number[] = [];
            
            for (let i = 0; i < roundedPoints.length; i++) {
                const p1 = roundedPoints[i];
                const p2 = roundedPoints[(i + 1) % roundedPoints.length];
                
                if ((p1.y > y) !== (p2.y > y)) {
                    const t = (y - p1.y) / (p2.y - p1.y);
                    const x = p1.x + t * (p2.x - p1.x);
                    intersections.push(x);
                }
            }
            
            intersections.sort((a, b) => a - b);
            
            for (let i = 0; i < intersections.length; i += 2) {
                if (i + 1 < intersections.length) {
                    this.drawHSpan(y, intersections[i], intersections[i + 1], color);
                }
            }
        }
    }
    
    fillCircle(cx: number, cy: number, radius: number, color: RGBA) {
        const r = Math.round(radius);
        const centerX = Math.round(cx);
        const centerY = Math.round(cy);
        
        const minY = Math.max(0, centerY - r);
        const maxY = Math.min(this.physicalHeight - 1, centerY + r);
        
        for (let y = minY; y <= maxY; y++) {
            const dy = y - centerY;
            const dx = Math.sqrt(r * r - dy * dy);
            
            let x0 = centerX - dx;
            let x1 = centerX + dx;
            
            if (x0 < 0) x0 = 0;
            if (x1 >= this.physicalWidth) x1 = this.physicalWidth - 1;
            
            if (x0 <= x1) {
                this.drawHSpan(y, x0, x1, color);
            }
        }
    }
    
    strokeLine(x0: number, y0: number, x1: number, y1: number, color: RGBA, width = 1) {
        if (width <= 1) {
            this.drawLine(x0, y0, x1, y1, color);
            return;
        }

        const dx = x1 - x0;
        const dy = y1 - y0;
        const L = Math.hypot(dx, dy);

        if (L === 0) return;

        const nx = -dy / L;
        const ny = dx / L;
        const half = width / 2;

        const p1 = { x: x0 + nx * half, y: y0 + ny * half };
        const p2 = { x: x0 - nx * half, y: y0 - ny * half };
        const p3 = { x: x1 - nx * half, y: y1 - ny * half };
        const p4 = { x: x1 + nx * half, y: y1 + ny * half };

        this.fillPolygon([p1, p2, p3, p4], color);
        this.fillCircle(x0, y0, half, color);
        this.fillCircle(x1, y1, half, color);
    }
    
    strokePolygon(points: { x: number; y: number }[], color: RGBA, width = 1) {
        if (points.length < 2) return;

        for (let i = 0; i < points.length; i++) {
            const p1 = points[i];
            const p2 = points[(i + 1) % points.length];
            this.strokeLine(p1.x, p1.y, p2.x, p2.y, color, width);
        }

        if (width > 1) {
            const radius = width / 2;
            for (const p of points) {
                this.fillCircle(p.x, p.y, radius, color);
            }
        }
    }
}