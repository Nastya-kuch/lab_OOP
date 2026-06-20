import React from 'react';
import type { Shape } from '../shapes/Shape';
import type { ResizeHandle } from './EditorState';

interface SelectionHandlesProps {
  shape: Shape;
  mode: string;
  dpr: number; 
  onStartResize: (handle: ResizeHandle, x: number, y: number) => void;
  onStartRotate: (x: number, y: number) => void;
  onStartEditPoint: (index: number, x: number, y: number) => void;
}

export const SelectionHandles: React.FC<SelectionHandlesProps> = ({
  shape,
  dpr,
  onStartResize,
  onStartRotate,
  onStartEditPoint,
}) => {
  const bounds = shape.getBounds();
  const minX = bounds.minX / dpr;
  const minY = bounds.minY / dpr;
  const maxX = bounds.maxX / dpr;
  const maxY = bounds.maxY / dpr;

  const handleSize = 8;
  const centerX = (minX + maxX) / 2;
  const centerY = (minY + maxY) / 2;

  const resizeHandles: { handle: ResizeHandle; x: number; y: number }[] = [
    { handle: 'tl', x: minX,    y: minY    },
    { handle: 'tc', x: centerX, y: minY    },
    { handle: 'tr', x: maxX,    y: minY    },
    { handle: 'ml', x: minX,    y: centerY },
    { handle: 'mr', x: maxX,    y: centerY },
    { handle: 'bl', x: minX,    y: maxY    },
    { handle: 'bc', x: centerX, y: maxY    },
    { handle: 'br', x: maxX,    y: maxY    },
  ];

  const controlPoints = shape.getControlPoints() ?? [];
  const controlPointPositions = controlPoints.map((pt: any) => {
    const dp = shape.transformPointToDevice(pt.x, pt.y);
    return { x: dp.x / dpr, y: dp.y / dpr };
  });

  const handleMouseDown = (e: React.MouseEvent, handler: () => void) => {
    e.stopPropagation();
    handler();
  };

  return (
    <svg
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        width: '100%',
        height: '100%',
        pointerEvents: 'none',
        overflow: 'visible',
      }}
    >
      {/* Рамка */}
      <rect
        x={minX}
        y={minY}
        width={maxX - minX}
        height={maxY - minY}
        fill="none"
        stroke="#3b82f6"
        strokeWidth={2}
        strokeDasharray="5,5"
        pointerEvents="none"
      />

      {/* Ручки resize */}
      {resizeHandles.map((h) => (
        <circle
          key={h.handle}
          cx={h.x}
          cy={h.y}
          r={handleSize}
          fill="white"
          stroke="#3b82f6"
          strokeWidth={2}
          style={{ cursor: getResizeCursor(h.handle), pointerEvents: 'auto' }}
          onMouseDown={(e) =>
            handleMouseDown(e, () => onStartResize(h.handle, h.x * dpr, h.y * dpr))
          }
        />
      ))}

      {/* Ручка поворота */}
      <line
        x1={centerX}
        y1={minY}
        x2={centerX}
        y2={minY - 20}
        stroke="#10b981"
        strokeWidth={2}
        pointerEvents="none"
      />
      <circle
        cx={centerX}
        cy={minY - 20}
        r={handleSize}
        fill="white"
        stroke="#10b981"
        strokeWidth={2}
        style={{ cursor: 'grab', pointerEvents: 'auto' }}
        onMouseDown={(e) =>
          handleMouseDown(e, () => onStartRotate(centerX * dpr, (minY - 20) * dpr))
        }
      />

      {/* Контрольные точки */}
      {controlPointPositions.map((pt, idx) => (
        <circle
          key={`cp-${idx}`}
          cx={pt.x}
          cy={pt.y}
          r={6}
          fill="#f59e0b"
          stroke="white"
          strokeWidth={2}
          style={{ cursor: 'pointer', pointerEvents: 'auto' }}
          onMouseDown={(e) =>
            handleMouseDown(e, () => onStartEditPoint(idx, pt.x * dpr, pt.y * dpr))
          }
        />
      ))}
    </svg>
  );
};

function getResizeCursor(handle: ResizeHandle): string {
  switch (handle) {
    case 'tl': return 'nw-resize';
    case 'tc': return 'n-resize';
    case 'tr': return 'ne-resize';
    case 'ml': return 'w-resize';
    case 'mr': return 'e-resize';
    case 'bl': return 'sw-resize';
    case 'bc': return 's-resize';
    case 'br': return 'se-resize';
    default: return 'default';
  }
}