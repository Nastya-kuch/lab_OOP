import React from 'react';
import type { Shape } from '../shapes/Shape';
import { ArrowUp, ArrowDown, Trash2 } from 'lucide-react';

interface LayerPanelProps {
  shapes: Shape[];
  selectedShape: Shape | null;
  onSelectShape: (shape: Shape) => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onMoveToTop: () => void;
  onMoveToBottom: () => void;
  onDelete: () => void;
}

export const LayerPanel: React.FC<LayerPanelProps> = ({
  shapes,
  selectedShape,
  onSelectShape,
  onMoveUp,
  onMoveDown,
  onDelete,
}) => {
  const getShapeType = (shape: Shape): string => {
    const type = (shape as any).constructor.name;
    const typeMap: Record<string, string> = {
      Rect: 'Прямоугольник',
      Oval: 'Эллипс',
      Line: 'Линия',
      Tringle: 'Треугольник',
      QuadraticBezier: 'Квадр. Безье',
      CubicBezier: 'Куб. Безье',
      PathBezier: 'Путь',
    };
    return typeMap[type] || type;
  };

  return (
    <div className="h-full flex flex-col">
      <h3 className="text-white font-medium mb-4">Слои</h3>

      <div className="flex-1 overflow-auto space-y-1">
        {[...shapes].reverse().map((shape, idx) => {
          const isSelected = selectedShape?.id === shape.id;
          const actualIndex = shapes.length - 1 - idx;
          return (
            <div
              key={shape.id}
              onClick={() => onSelectShape(shape)}
              className={`p-2 rounded cursor-pointer transition-colors ${
                isSelected ? 'bg-blue-600' : 'bg-slate-800 hover:bg-slate-700'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-white text-sm">
                  {getShapeType(shape)} #{shape.id}
                </span>
                <span className="text-slate-400 text-xs">слой {actualIndex + 1}</span>
              </div>
            </div>
          );
        })}

        {shapes.length === 0 && (
          <div className="text-slate-500 text-sm text-center py-8">
            Нет объектов
          </div>
        )}
      </div>

      {selectedShape && (
        <div className="mt-4 pt-4 border-t border-slate-700">
          <h4 className="text-slate-400 text-sm mb-2">Управление слоем</h4>
          <div className="flex gap-2 mb-4">
            <button
              onClick={onMoveUp}
              className="flex-1 bg-slate-700 hover:bg-slate-600 text-white py-1 rounded flex items-center justify-center gap-1 text-sm"
              title="На слой выше"
            >
              <ArrowUp size={14} /> ↑
            </button>
            <button
              onClick={onMoveDown}
              className="flex-1 bg-slate-700 hover:bg-slate-600 text-white py-1 rounded flex items-center justify-center gap-1 text-sm"
              title="На слой ниже"
            >
              <ArrowDown size={14} /> ↓
            </button>
          </div>
          <button
            onClick={onDelete}
            className="w-full bg-red-600 hover:bg-red-700 text-white py-2 rounded flex items-center justify-center gap-2 transition"
          >
            <Trash2 size={16} />
            Удалить объект
          </button>
        </div>
      )}
    </div>
  );
};