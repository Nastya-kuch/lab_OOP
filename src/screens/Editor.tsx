import { useParams, useNavigate } from "react-router-dom";
import { ArrowLeft, Save, Plus, Trash2 } from "lucide-react";
import { useEffect, useRef, useState, useCallback } from "react";
import type { LineAlg } from "../raster/RasterRenderer";
import { RasterRenderer } from "../raster/RasterRenderer";
import { useEditor } from "../editor/useEditor";
import { SelectionHandles } from "../editor/SelectionHandles";
import { LayerPanel } from "../components/LayerPanel";
import { Rect } from "../shapes/Rect";
import { Oval } from "../shapes/Oval";
import { Line } from "../shapes/Line";
import { PathBezier } from "../shapes/PathBezier";
import type { Shape } from "../shapes/Shape";
import type { ResizeHandle } from "../editor/EditorState";
import { saveProject, loadProject } from '../lib/projectStorage';
import { shapeFromJSON } from '../lib/shapeFromJSON';

export default function Editor() {
    const { id } = useParams();
    const navigate = useNavigate();

    const canvasRef = useRef<HTMLCanvasElement>(null);
    const rendererRef = useRef<RasterRenderer | null>(null);
    const containerRef = useRef<HTMLDivElement>(null);
    const rafRef = useRef<number>(0);

    const [lineAlg, setLineAlg] = useState<LineAlg>("bresenham");
    const [showAddMenu, setShowAddMenu] = useState(false);

    const {
        editorState,
        tick,
        onMouseDown,
        onMouseMove,
        onMouseUp,
        addShape,
        deleteSelected,
        moveUp,
        moveDown,
        moveToTop,
        moveToBottom,
        forceUpdate,
    } = useEditor();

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

        return () => {
            renderer.dispose();
        };
    }, []);

    useEffect(() => {
        const loop = () => {
            const r = rendererRef.current;
            if (!r) { rafRef.current = requestAnimationFrame(loop); return; }

            r.beginFrame(true);
            for (const shape of editorState.shapes) {
                shape.drawRaster(r);
            }
            if (editorState.selectedShape) {
                drawSelectionOverlay(r, editorState.selectedShape);
            }

            r.commit();
            rafRef.current = requestAnimationFrame(loop);
        };

        rafRef.current = requestAnimationFrame(loop);
        return () => cancelAnimationFrame(rafRef.current);
    }, [editorState, tick]);
    useEffect(() => {
        rendererRef.current?.setLineAlgorithm(lineAlg);
    }, [lineAlg]);
    const toScene = useCallback((e: MouseEvent) => {
        const canvas = canvasRef.current;
        const r = rendererRef.current;
        if (!canvas || !r) return { x: 0, y: 0 };

        const rect = canvas.getBoundingClientRect();
        const scaleX = canvas.width / rect.width;
        const scaleY = canvas.height / rect.height;

        return {
            x: (e.clientX - rect.left) * scaleX,
            y: (e.clientY - rect.top) * scaleY,
        };
    }, []);
    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;

        const handleDown = (e: MouseEvent) => {
            const { x, y } = toScene(e);
            onMouseDown(x, y);
        };

        const handleMove = (e: MouseEvent) => {
            const { x, y } = toScene(e);
            onMouseMove(x, y);
        };

        const handleUp = () => onMouseUp();

        canvas.addEventListener('mousedown', handleDown);
        window.addEventListener('mousemove', handleMove);
        window.addEventListener('mouseup', handleUp);

        return () => {
            canvas.removeEventListener('mousedown', handleDown);
            window.removeEventListener('mousemove', handleMove);
            window.removeEventListener('mouseup', handleUp);
        };
    }, [toScene, onMouseDown, onMouseMove, onMouseUp]);

    //Загрузка проекта 
useEffect(() => {
    if (!id || id === 'new') return;

    loadProject(id).then(data => {
        if (!data) return;

        // Очищаем текущие фигуры
        editorState.shapes = [];

        // Восстанавливаем фигуры из JSON
        for (const shapeData of data.shapes) {
            const shape = shapeFromJSON(shapeData);
            if (shape) editorState.shapes.push(shape);
        }

        // Восстанавливаем алгоритм
        if (data.lineAlg) setLineAlg(data.lineAlg as LineAlg);

        forceUpdate();
    }).catch(err => {
        console.error('Ошибка загрузки проекта:', err);
    });
}, [id]);

    const addRect = () => {
        const s = new Rect(300, 300, 120, 80);
        s.fillStyle = { r: 59, g: 130, b: 246, a: 255 };
        s.strokeStyle = { r: 255, g: 255, b: 255, a: 255 };
        s.strokeWidth = 2;
        addShape(s);
        setShowAddMenu(false);
    };

    const addOval = () => {
        const s = new Oval(400, 300, 90, 55);
        s.fillStyle = { r: 16, g: 185, b: 129, a: 255 };
        s.strokeStyle = { r: 255, g: 255, b: 255, a: 255 };
        s.strokeWidth = 2;
        addShape(s);
        setShowAddMenu(false);
    };

    const addLine = () => {
        const s = new Line(200, 200, 450, 300);
        s.strokeStyle = { r: 251, g: 191, b: 36, a: 255 };
        s.strokeWidth = 3;
        addShape(s);
        setShowAddMenu(false);
    };

    const addPath = () => {
        const s = new PathBezier([
            { x: 200, y: 400 },
            { x: 300, y: 300 },
            { x: 400, y: 400 },
            { x: 500, y: 300 },
        ], 'catmull');
        s.strokeStyle = { r: 167, g: 139, b: 250, a: 255 };
        s.strokeWidth = 3;
        addShape(s);
        setShowAddMenu(false);
    };
    const addPathPoint = () => {
        const s = editorState.selectedShape;
        if (!(s instanceof PathBezier)) return;
        const b = s.getBounds();
        const local = s.transformPointToLocal(
            (b.minX + b.maxX) / 2,
            (b.minY + b.maxY) / 2
        );
        if (local) { s.addPointLocal(local); forceUpdate(); }
    };

    const removePathPoint = () => {
        const s = editorState.selectedShape;
        if (!(s instanceof PathBezier)) return;
        if (s.anchors.length > 2) {
            s.removePoint(s.anchors.length - 1);
            forceUpdate();
        }
    };
    const selectFromPanel = (shape: Shape) => {
        editorState.selectedShape = shape;
        editorState.mode = 'idle';
        forceUpdate();
    };

    const handleStartResize = (handle: ResizeHandle, x: number, y: number) => {
        const s = editorState.selectedShape;
        if (!s) return;
        editorState.mode = 'resize';
        editorState.dragStart = {
            sceneX: x, sceneY: y,
            originalTransform: { ...s.transform },
            handle,
        };
    };

    const handleStartRotate = (x: number, y: number) => {
        const s = editorState.selectedShape;
        if (!s) return;
        const b = s.getBounds();
        const center = { x: (b.minX + b.maxX) / 2, y: (b.minY + b.maxY) / 2 };
        editorState.mode = 'rotate';
        editorState.dragStart = {
            sceneX: x, sceneY: y,
            originalTransform: { ...s.transform },
        };
        (editorState.dragStart as any).startAngle = Math.atan2(y - center.y, x - center.x);
        (editorState.dragStart as any).center = center;
    };

    const handleStartEditPoint = (idx: number, x: number, y: number) => {
        const s = editorState.selectedShape;
        if (!s) return;
        editorState.mode = 'editPoints';
        editorState.dragStart = {
            sceneX: x, sceneY: y,
            originalTransform: { ...s.transform },
            pointIndex: idx,
            originalPoints: s.getControlPoints().map(p => ({ ...p })),
        };
    };

    const goBack = () => navigate(-1);
const saveAndGoHome = async () => {
    try {
        const isNew = !id || id === 'new';
        const projectId = isNew ? Date.now().toString() : id;

        // Если проект уже существует — подгружаем его createdAt
        let createdAt = new Date().toISOString();
        if (!isNew) {
            const existing = await loadProject(projectId!);
            if (existing) {
                createdAt = existing.createdAt;
            }
        }

        await saveProject({
            id: projectId!,
            name: `Проект ${projectId}`,
            createdAt,
            updatedAt: new Date().toISOString(),
            lineAlg,
            shapes: editorState.shapes.map(s => s.toJSON()),
        });

        navigate('/', { replace: true });
    } catch (err) {
        console.error('Ошибка сохранения:', err);
        alert('Не удалось сохранить проект');
    }
};
    const shapes = editorState.shapes;
    const selectedShape = editorState.selectedShape;
    const mode = editorState.mode;

    return (
        <div className="h-screen flex flex-col">
            {/* Шапка */}
            <header className="h-14 border-b border-slate-800 bg-slate-900 flex items-center justify-between px-4 shrink-0">
                <button onClick={goBack} className="text-white hover:text-blue-400 flex items-center gap-2">
                    <ArrowLeft size={20} /> Назад
                </button>
                <h1 className="text-white font-medium">
                    {id === "new" ? "Новый проект" : `Проект №${id}`}
                </h1>
                <div className="flex gap-2 items-center">
                    <div className="relative">
                        <button
                            onClick={() => setShowAddMenu(v => !v)}
                            className="bg-green-600 hover:bg-green-700 text-white px-3 py-1.5 rounded flex items-center gap-1"
                        >
                            <Plus size={16} /> Добавить
                        </button>
                        {showAddMenu && (
                            <div className="absolute right-0 mt-1 w-44 bg-slate-800 border border-slate-700 rounded-lg shadow-xl z-20">
                                <button onClick={addRect}  className="w-full text-left px-4 py-2 text-white hover:bg-slate-700 rounded-t-lg">Прямоугольник</button>
                                <button onClick={addOval}  className="w-full text-left px-4 py-2 text-white hover:bg-slate-700">Эллипс</button>
                                <button onClick={addLine}  className="w-full text-left px-4 py-2 text-white hover:bg-slate-700">Линия</button>
                                <button onClick={addPath}  className="w-full text-left px-4 py-2 text-white hover:bg-slate-700 rounded-b-lg">Путь Безье</button>
                            </div>
                        )}
                    </div>
                    {selectedShape && (
                        <button onClick={deleteSelected} className="bg-red-600 hover:bg-red-700 text-white px-3 py-1.5 rounded flex items-center gap-1">
                            <Trash2 size={16} /> Удалить
                        </button>
                    )}
                    <button onClick={saveAndGoHome} className="text-white hover:text-green-400 flex items-center gap-2">
                        <Save size={20} /> Сохранить
                    </button>
                </div>
            </header>

            <div className="flex flex-1 overflow-hidden">

                {/* Канвас */}
                <main className="flex-1 bg-slate-800 overflow-hidden relative" ref={containerRef}>
                    <canvas
                        ref={canvasRef}
                        style={{ display: 'block', cursor: mode === 'move' ? 'grabbing' : 'default' }}
                    />

                    {/* SVG ручки поверх канваса */}
                    {selectedShape && (
                        <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
                            <SelectionHandles
                                shape={selectedShape}
                                mode={mode}
                                dpr={rendererRef.current?.dpr ?? 1}
                                onStartResize={handleStartResize}
                                onStartRotate={handleStartRotate}
                                onStartEditPoint={handleStartEditPoint}
                            />
                        </div>
                    )}
                </main>

                {/* Правая панель */}
                <aside className="w-72 border-l border-slate-800 bg-slate-900 p-4 overflow-auto flex flex-col shrink-0">
                    {/* Алгоритм */}
                    <div className="mb-4">
                        <h3 className="text-slate-400 text-xs mb-2 uppercase tracking-wide">Алгоритм линий</h3>
                        <div className="flex gap-2">
                            <button onClick={() => setLineAlg("bresenham")} className={`flex-1 py-1 rounded text-sm text-white ${lineAlg === "bresenham" ? "bg-blue-600" : "bg-slate-700"}`}>Брезенхем</button>
                            <button onClick={() => setLineAlg("wu")} className={`flex-1 py-1 rounded text-sm text-white ${lineAlg === "wu" ? "bg-blue-600" : "bg-slate-700"}`}>Ву</button>
                        </div>
                    </div>

                    {/* Инфо о выбранном */}
                    {selectedShape && (
                        <div className="mb-4 p-3 bg-slate-800 rounded-lg border border-slate-700">
                            <h3 className="text-white text-sm font-medium mb-1">Выбран объект</h3>
                            <p className="text-slate-400 text-xs">Тип: {(selectedShape as any).constructor.name}</p>
                            <p className="text-slate-400 text-xs">X: {Math.round(selectedShape.transform.x)}, Y: {Math.round(selectedShape.transform.y)}</p>
                            <p className="text-slate-400 text-xs">Поворот: {Math.round(selectedShape.transform.rotation * 180 / Math.PI)}°</p>
                        </div>
                    )}

                    {/* PathBezier управление точками */}
                    {selectedShape instanceof PathBezier && (
                        <div className="mb-4 p-3 bg-slate-800 rounded-lg">
                            <h4 className="text-white text-sm mb-2">Точки пути</h4>
                            <div className="flex gap-2">
                                <button onClick={addPathPoint} className="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-1 rounded text-sm">+ Точка</button>
                                <button onClick={removePathPoint} className="flex-1 bg-red-600 hover:bg-red-700 text-white py-1 rounded text-sm">− Точка</button>
                            </div>
                        </div>
                    )}

                    {/* Слои */}
                    <div className="flex-1 min-h-0">
                        <LayerPanel
                            shapes={shapes}
                            selectedShape={selectedShape}
                            onSelectShape={selectFromPanel}
                            onMoveUp={moveUp}
                            onMoveDown={moveDown}
                            onMoveToTop={moveToTop}
                            onMoveToBottom={moveToBottom}
                            onDelete={deleteSelected}
                        />
                    </div>
                </aside>
            </div>
        </div>
    );
}
function drawSelectionOverlay(r: RasterRenderer, shape: Shape) {
    const b = shape.getBounds();
    const blue = { r: 59, g: 130, b: 246, a: 220 };
    const white = { r: 255, g: 255, b: 255, a: 255 };
    const hs = 6;

    r.strokeLine(b.minX, b.minY, b.maxX, b.minY, blue, 2);
    r.strokeLine(b.maxX, b.minY, b.maxX, b.maxY, blue, 2);
    r.strokeLine(b.maxX, b.maxY, b.minX, b.maxY, blue, 2);
    r.strokeLine(b.minX, b.maxY, b.minX, b.minY, blue, 2);

    const cx = (b.minX + b.maxX) / 2;
    const cy = (b.minY + b.maxY) / 2;
    for (const { x, y } of [
        { x: b.minX, y: b.minY }, { x: cx, y: b.minY }, { x: b.maxX, y: b.minY },
        { x: b.minX, y: cy },                             { x: b.maxX, y: cy },
        { x: b.minX, y: b.maxY }, { x: cx, y: b.maxY }, { x: b.maxX, y: b.maxY },
    ]) {
        r.fillPolygon([
            { x: x - hs, y: y - hs }, { x: x + hs, y: y - hs },
            { x: x + hs, y: y + hs }, { x: x - hs, y: y + hs },
        ], white);
    }

    const rotateY = b.minY - 24;
    r.strokeLine(cx, b.minY, cx, rotateY, blue, 1);
    r.fillCircle(cx, rotateY, 6, { r: 16, g: 185, b: 129, a: 255 });
}