import { useRef, useEffect, forwardRef, useImperativeHandle } from 'react';
import { RasterRenderer, type LineAlg } from '../raster/RasterRenderer';
import type { Shape } from '../shapes/Shape';

interface CanvasSceneProps {
  lineAlg: LineAlg;
  shapes?: Shape[]; 
}

export interface CanvasSceneRef {
  resize: () => void;
}

export const CanvasScene = forwardRef<CanvasSceneRef, CanvasSceneProps>(
  ({ lineAlg, shapes = [] }, ref) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const rendererRef = useRef<RasterRenderer | null>(null);
    const containerRef = useRef<HTMLDivElement>(null);

    useImperativeHandle(ref, () => ({
      resize: () => rendererRef.current?.resize(),
    }));

    useEffect(() => {
      if (rendererRef.current) {
        rendererRef.current.setLineAlgorithm(lineAlg);
      }
    }, [lineAlg]);

    useEffect(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;

      const renderer = new RasterRenderer(canvas);
      renderer.setLineAlgorithm(lineAlg);
      renderer.cssWidth = 1200;
      renderer.cssHeight = 800;
      canvas.style.width = `${renderer.cssWidth}px`;
      canvas.style.height = `${renderer.cssHeight}px`;
      renderer.resize();
      rendererRef.current = renderer;

      const ro = new ResizeObserver(() => rendererRef.current?.resize());
      const container = containerRef.current;
      if (container) ro.observe(container);
      else ro.observe(canvas);

      let rafId: number;
      const frame = () => {
        const r = rendererRef.current;
        if (r) {
          r.beginFrame(true);
          for (const shape of shapes) {
            shape.drawRaster(r);
          }
          r.commit();
        }
        rafId = requestAnimationFrame(frame);
      };
      rafId = requestAnimationFrame(frame);

      return () => {
        cancelAnimationFrame(rafId);
        ro.disconnect();
        renderer.dispose();
      };
    }, [shapes]); 

    return (
      <div ref={containerRef} className="w-full h-full bg-slate-800">
        <canvas ref={canvasRef} className="w-full h-full" />
      </div>
    );
  }
);

CanvasScene.displayName = 'CanvasScene';