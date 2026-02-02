
import React, { useRef, useEffect, useState, useCallback, useMemo } from 'react';
import { Point, TransformationParams, GridConfig } from '../types';
import { calculateBoundingBox } from '../utils/mathUtils';
import { ZoomIn, ZoomOut, Maximize, Lock, Unlock } from 'lucide-react';

interface CoordinateGridProps {
  originalPoints: Point[];
  transformedPoints: Point[];
  params: TransformationParams;
  targetPoints?: Point[];
  isAnimating?: boolean;
  gridConfig: GridConfig;
  setGridConfig: (config: GridConfig) => void;
  onPointsChange: (points: Point[]) => void;
  onDragEnd: () => void;
  hideTransformed?: boolean;
  trailPath?: Point[];
}

const CoordinateGrid: React.FC<CoordinateGridProps> = ({
  originalPoints,
  transformedPoints,
  params,
  targetPoints,
  isAnimating,
  gridConfig,
  setGridConfig,
  onPointsChange,
  onDragEnd,
  hideTransformed,
  trailPath
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const draggingIdRef = useRef<string | null>(null); 
  const isPanningRef = useRef<boolean>(false);
  const lastMousePosRef = useRef<{x: number, y: number} | null>(null);
  
  const [draggingId, setDraggingId] = useState<string | null>(null);
  
  const width = 800;
  const height = 800;
  const padding = 60;

  // Calculate base bounds from content
  const contentBounds = useMemo(() => {
    const allPoints = [...originalPoints, ...(hideTransformed ? [] : transformedPoints), ...(targetPoints || [])];
    
    if (params.centerX !== undefined) {
        allPoints.push({ x: params.centerX, y: params.centerY || 0, id: 'center', label: '' });
    }
    allPoints.push({ x: 0, y: 0, id: 'origin', label: '' });

    return calculateBoundingBox(allPoints);
  }, [originalPoints, transformedPoints, targetPoints, params, hideTransformed]);

  // Determine Visible Area based on Zoom and Pan
  const viewState = useMemo(() => {
    // Base range from content (add some padding)
    let minX = Math.floor(contentBounds.minX - 2);
    let maxX = Math.ceil(contentBounds.maxX + 2);
    let minY = Math.floor(contentBounds.minY - 2);
    let maxY = Math.ceil(contentBounds.maxY + 2);

    // Ensure aspect ratio of the grid view is roughly square to match canvas
    const rangeXRaw = maxX - minX;
    const rangeYRaw = maxY - minY;
    const maxRange = Math.max(rangeXRaw, rangeYRaw, 10); // Minimum 10 units

    const centerX = (minX + maxX) / 2 - gridConfig.panX; // Pan moves the center
    const centerY = (minY + maxY) / 2 - gridConfig.panY;

    // Apply Zoom
    const range = maxRange / gridConfig.zoom;

    const visibleMinX = centerX - range / 2;
    const visibleMaxX = centerX + range / 2;
    const visibleMinY = centerY - range / 2;
    const visibleMaxY = centerY + range / 2;

    return { 
        minX: visibleMinX, 
        maxX: visibleMaxX, 
        minY: visibleMinY, 
        maxY: visibleMaxY, 
        rangeX: range, 
        rangeY: range 
    };
  }, [contentBounds, gridConfig.zoom, gridConfig.panX, gridConfig.panY]);

  const { minX, maxX, minY, maxY, rangeX, rangeY } = viewState;

  const toScreenX = useCallback((x: number) => {
    return ((x - minX) / rangeX) * (width - 2 * padding) + padding;
  }, [minX, rangeX]);

  const toScreenY = useCallback((y: number) => {
    return height - (((y - minY) / rangeY) * (height - 2 * padding) + padding);
  }, [minY, rangeY]);
  
  const toWorldX = useCallback((sx: number) => {
    return ((sx - padding) / (width - 2 * padding)) * rangeX + minX;
  }, [minX, rangeX]);

  const toWorldY = useCallback((sy: number) => {
    return ((height - sy - padding) / (height - 2 * padding)) * rangeY + minY;
  }, [minY, rangeY]);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, width, height);
    
    // Background
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);

    ctx.font = '14px Inter, sans-serif'; // Larger font
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Fixed Grid Lines Step
    const step = 1;
    
    const startX = Math.floor(minX / step) * step;
    const endX = Math.ceil(maxX / step) * step;
    const startY = Math.floor(minY / step) * step;
    const endY = Math.ceil(maxY / step) * step;

    for (let x = startX; x <= endX; x += step) {
      const sx = toScreenX(x);
      ctx.beginPath();
      ctx.moveTo(sx, padding / 2);
      ctx.lineTo(sx, height - padding / 2);
      ctx.strokeStyle = x === 0 ? '#334155' : '#e2e8f0';
      ctx.lineWidth = x === 0 ? 2 : 1;
      ctx.stroke();
      
      // Axis labels
      ctx.fillStyle = '#64748b';
      if (Math.abs(x) < 0.001) continue; // Don't draw 0 twice
      ctx.fillText(x.toString(), sx, toScreenY(0) + 20);
    }

    for (let y = startY; y <= endY; y += step) {
      const sy = toScreenY(y);
      ctx.beginPath();
      ctx.moveTo(padding / 2, sy);
      ctx.lineTo(width - padding / 2, sy);
      ctx.strokeStyle = y === 0 ? '#334155' : '#e2e8f0';
      ctx.lineWidth = y === 0 ? 2 : 1;
      ctx.stroke();

      if (Math.abs(y) < 0.001) continue;
      ctx.fillStyle = '#64748b';
      ctx.textAlign = 'right';
      ctx.fillText(y.toString(), toScreenX(0) - 10, sy + 4);
    }

    // Aux Lines
    ctx.save();
    ctx.setLineDash([5, 5]);
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    
    if (params.reflectionLine === 'x=k') {
        const k = params.lineConstant || 0;
        ctx.moveTo(toScreenX(k), 0);
        ctx.lineTo(toScreenX(k), height);
    } else if (params.reflectionLine === 'y=k') {
        const k = params.lineConstant || 0;
        ctx.moveTo(0, toScreenY(k));
        ctx.lineTo(width, toScreenY(k));
    } else if (params.reflectionLine === 'y=x') {
        ctx.moveTo(toScreenX(minX), toScreenY(minX));
        ctx.lineTo(toScreenX(maxX), toScreenY(maxX));
    } else if (params.reflectionLine === 'y=-x') {
        ctx.moveTo(toScreenX(minX), toScreenY(-minX));
        ctx.lineTo(toScreenX(maxX), toScreenY(-maxX));
    }
    ctx.stroke();
    
    // Center Point
    if ((params.type === 'Rotation' || params.type === 'Enlargement') && params.centerX !== undefined) {
        const cx = toScreenX(params.centerX);
        const cy = toScreenY(params.centerY || 0);
        ctx.setLineDash([]);
        ctx.beginPath();
        ctx.arc(cx, cy, 6, 0, Math.PI * 2);
        ctx.fillStyle = '#f59e0b';
        ctx.fill();
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = '#b45309';
        ctx.fillText("Center", cx, cy - 15);
    }
    ctx.restore();

    // Helper: Draw Arrow
    const drawArrow = (fromX: number, fromY: number, toX: number, toY: number, color: string) => {
        const headlen = 10;
        const dx = toX - fromX;
        const dy = toY - fromY;
        const angle = Math.atan2(dy, dx);
        
        ctx.beginPath();
        ctx.moveTo(fromX, fromY);
        ctx.lineTo(toX, toY);
        ctx.lineTo(toX - headlen * Math.cos(angle - Math.PI / 6), toY - headlen * Math.sin(angle - Math.PI / 6));
        ctx.moveTo(toX, toY);
        ctx.lineTo(toX - headlen * Math.cos(angle + Math.PI / 6), toY - headlen * Math.sin(angle + Math.PI / 6));
        ctx.strokeStyle = color;
        ctx.lineWidth = 2;
        ctx.stroke();
    };

    // Determine Game Mode
    const isGameMode = targetPoints && targetPoints.length > 0;

    // Draw Motion Trails (Animation)
    // Only show if NOT game mode, and trails enabled
    if (!isGameMode && gridConfig.showTrails && trailPath && trailPath.length > 1) {
        ctx.save();
        ctx.beginPath();
        const start = trailPath[0];
        ctx.moveTo(toScreenX(start.x), toScreenY(start.y));
        for (let i = 1; i < trailPath.length; i++) {
            ctx.lineTo(toScreenX(trailPath[i].x), toScreenY(trailPath[i].y));
        }
        ctx.strokeStyle = 'rgba(245, 158, 11, 0.4)'; // Orange-ish trail
        ctx.lineWidth = 2;
        ctx.lineJoin = 'round';
        ctx.stroke();
        ctx.restore();
    }

    // Draw Vector Trails / Angle Guides (Static)
    if (!isAnimating && draggingId === null && !hideTransformed && !isGameMode) {
         ctx.save();
         for(let i=0; i<originalPoints.length; i++) {
             const p1 = originalPoints[i];
             const p2 = transformedPoints[i];
             if (!p2) continue;

             if (params.type === 'Translation') {
                 ctx.setLineDash([2, 4]);
                 drawArrow(toScreenX(p1.x), toScreenY(p1.y), toScreenX(p2.x), toScreenY(p2.y), 'rgba(100, 116, 139, 0.4)');
             } else if (params.type === 'Enlargement') {
                  // Ray lines from center
                  const cx = params.centerX || 0;
                  const cy = params.centerY || 0;
                  ctx.setLineDash([2, 4]);
                  ctx.beginPath();
                  ctx.moveTo(toScreenX(cx), toScreenY(cy));
                  ctx.lineTo(toScreenX(p2.x), toScreenY(p2.y));
                  ctx.strokeStyle = 'rgba(100, 116, 139, 0.3)';
                  ctx.stroke();
             } else if (params.type === 'Reflection') {
                 ctx.setLineDash([2, 4]);
                 ctx.beginPath();
                 ctx.moveTo(toScreenX(p1.x), toScreenY(p1.y));
                 ctx.lineTo(toScreenX(p2.x), toScreenY(p2.y));
                 ctx.strokeStyle = 'rgba(100, 116, 139, 0.3)';
                 ctx.stroke();
             } else if (params.type === 'Rotation') {
                // Static Rotation Arc
                const cx = toScreenX(params.centerX || 0);
                const cy = toScreenY(params.centerY || 0);
                const r = Math.hypot(toScreenX(p1.x) - cx, toScreenY(p1.y) - cy);
                
                if (r > 5) {
                    const startAngle = Math.atan2(toScreenY(p1.y) - cy, toScreenX(p1.x) - cx);
                    const endAngle = Math.atan2(toScreenY(p2.y) - cy, toScreenX(p2.x) - cx);
                    
                    ctx.beginPath();
                    // Determine direction for arc drawing
                    const isAntiClockwise = params.direction === 'anticlockwise';
                    ctx.arc(cx, cy, r, startAngle, endAngle, !isAntiClockwise); 
                    
                    ctx.strokeStyle = 'rgba(245, 158, 11, 0.6)'; // Orange dashed
                    ctx.setLineDash([5, 5]);
                    ctx.stroke();
                }
             }
         }
         ctx.restore();
    }

    // Draw Shape Helper
    const drawShape = (pts: Point[], color: string, fill: string, type: 'original' | 'transformed' | 'target') => {
        if (pts.length === 0) return;
        
        ctx.beginPath();
        ctx.moveTo(toScreenX(pts[0].x), toScreenY(pts[0].y));
        for (let i = 1; i < pts.length; i++) {
            ctx.lineTo(toScreenX(pts[i].x), toScreenY(pts[i].y));
        }
        ctx.closePath();
        ctx.fillStyle = fill;
        ctx.fill();
        
        if (type === 'target') {
             ctx.setLineDash([10, 5]);
             ctx.lineWidth = 3;
        } else {
             ctx.setLineDash([]);
             ctx.lineWidth = 2;
        }
        
        ctx.strokeStyle = color;
        ctx.stroke();
        ctx.setLineDash([]);

        // Points
        pts.forEach(p => {
            const px = toScreenX(p.x);
            const py = toScreenY(p.y);
            
            ctx.beginPath();

            if (type === 'transformed') {
                ctx.arc(px, py, 7, 0, Math.PI * 2);
                ctx.save();
                ctx.fillStyle = color;
                ctx.shadowColor = color;
                ctx.shadowBlur = 15;
                ctx.fill();
                ctx.restore();
                ctx.strokeStyle = '#fff';
                ctx.lineWidth = 2;
                ctx.stroke();
            } else if (type === 'original') {
                ctx.arc(px, py, 8, 0, Math.PI * 2);
                ctx.fillStyle = color;
                ctx.fill();
                ctx.strokeStyle = '#fff';
                ctx.lineWidth = 2;
                ctx.stroke();
            } else {
                ctx.arc(px, py, 5, 0, Math.PI * 2);
                ctx.fillStyle = color;
                ctx.fill();
            }

            // Labels
            if (!isAnimating) {
                let labelX = px + 14;
                let labelY = py - 14;
                ctx.textAlign = 'left';
                ctx.textBaseline = 'bottom';

                // Label Overlap Prevention for Transformed Points
                if (type === 'transformed') {
                    const originalP = originalPoints.find(op => op.id === p.id);
                    if (originalP) {
                        const opx = toScreenX(originalP.x);
                        const opy = toScreenY(originalP.y);
                        const dist = Math.hypot(px - opx, py - opy);
                        
                        // Overlap threshold (pixels)
                        if (dist < 30) {
                            // Move label to bottom-right to avoid top-right overlap
                            ctx.textBaseline = 'top';
                            labelY = py + 14;
                            
                            // If X coords are also very close, shift text align
                            if (Math.abs(px - opx) < 10) {
                                ctx.textAlign = 'right';
                                labelX = px - 14;
                            }
                        }
                    }
                }

                if (type === 'transformed') {
                    ctx.font = 'bold 16px Inter, sans-serif';
                    ctx.fillStyle = color;
                    
                    const edgeMargin = 40;
                    if (px > width - edgeMargin) {
                        ctx.textAlign = 'right';
                        labelX = px - 14;
                    }
                    if (py < edgeMargin) {
                        ctx.textBaseline = 'top';
                        labelY = py + 14;
                    }
                } else if (type === 'original') {
                    ctx.fillStyle = '#1e293b';
                    ctx.font = 'bold 14px Inter, sans-serif';
                    if (px > width - 40) {
                        ctx.textAlign = 'right';
                        labelX = px - 12;
                    }
                    if (py < 40) {
                       ctx.textBaseline = 'top';
                       labelY = py + 12;
                    }
                } else {
                    ctx.fillStyle = '#15803d';
                    ctx.font = 'italic 12px Inter, sans-serif';
                    labelX = px + 12;
                    labelY = py - 12;
                }
                ctx.fillText(p.label, labelX, labelY);
            }
            
            // Drag coordinates tooltip
            if (draggingId === p.id && type === 'original') {
               ctx.fillStyle = '#0f172a';
               ctx.font = 'bold 12px Inter';
               ctx.textAlign = 'left';
               ctx.textBaseline = 'alphabetic';
               ctx.fillText(`(${p.x.toFixed(1)}, ${p.y.toFixed(1)})`, px + 15, py + 15);
            }
        });
    };

    if (targetPoints) drawShape(targetPoints, '#16a34a', 'rgba(34, 197, 94, 0.15)', 'target');
    drawShape(originalPoints, '#3b82f6', 'rgba(59, 130, 246, 0.2)', 'original');
    if (!hideTransformed) {
        drawShape(transformedPoints, '#ef4444', 'rgba(239, 68, 68, 0.2)', 'transformed');
    }

  }, [minX, maxX, minY, maxY, params, originalPoints, transformedPoints, targetPoints, draggingId, isAnimating, gridConfig, hideTransformed, toScreenX, toScreenY, trailPath]);

  useEffect(() => {
    draw();
  }, [draw]);

  // Input Handling
  const getPointerPos = (e: React.MouseEvent | React.TouchEvent) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const scaleX = width / rect.width;
    const scaleY = height / rect.height;
    
    let clientX, clientY;
    if ('touches' in e) {
        clientX = e.touches[0].clientX;
        clientY = e.touches[0].clientY;
    } else {
        clientX = (e as React.MouseEvent).clientX;
        clientY = (e as React.MouseEvent).clientY;
    }

    return {
        x: (clientX - rect.left) * scaleX,
        y: (clientY - rect.top) * scaleY
    };
  };

  const handleStart = (e: React.MouseEvent | React.TouchEvent) => {
    e.preventDefault(); 
    if (isAnimating) return;
    
    const { x, y } = getPointerPos(e);
    
    for (let i = originalPoints.length - 1; i >= 0; i--) {
        const p = originalPoints[i];
        const px = toScreenX(p.x);
        const py = toScreenY(p.y);
        const dist = Math.hypot(x - px, y - py);
        
        if (dist < 20) {
            draggingIdRef.current = p.id;
            setDraggingId(p.id);
            return;
        }
    }

    isPanningRef.current = true;
    lastMousePosRef.current = { x, y };
  };

  const handleMove = (e: React.MouseEvent | React.TouchEvent) => {
    e.preventDefault();
    const { x, y } = getPointerPos(e);

    if (draggingIdRef.current) {
        let wx = toWorldX(x);
        let wy = toWorldY(y);

        if (gridConfig.snapToGrid) {
            wx = Math.round(wx);
            wy = Math.round(wy);
        } else {
            wx = Math.round(wx * 2) / 2;
            wy = Math.round(wy * 2) / 2;
        }

        const newPoints = originalPoints.map(p => 
            p.id === draggingIdRef.current ? { ...p, x: wx, y: wy } : p
        );
        onPointsChange(newPoints);
        return;
    }

    if (isPanningRef.current && lastMousePosRef.current) {
        const dxScreen = x - lastMousePosRef.current.x;
        const dyScreen = y - lastMousePosRef.current.y;
        const dxWorld = dxScreen * (rangeX / (width - 2 * padding));
        const dyWorld = -dyScreen * (rangeY / (height - 2 * padding));

        setGridConfig({
            ...gridConfig,
            panX: gridConfig.panX - dxWorld,
            panY: gridConfig.panY - dyWorld
        });

        lastMousePosRef.current = { x, y };
    }
  };

  const handleEnd = () => {
    if (draggingIdRef.current) {
        draggingIdRef.current = null;
        setDraggingId(null);
        onDragEnd();
    }
    isPanningRef.current = false;
    lastMousePosRef.current = null;
  };

  const handleZoom = (delta: number) => {
      const newZoom = Math.max(0.5, Math.min(5, gridConfig.zoom + delta));
      setGridConfig({ ...gridConfig, zoom: newZoom });
  };

  return (
    <div className="w-full h-full flex items-center justify-center relative touch-none select-none group bg-white/50 rounded-xl overflow-hidden">
      <canvas
        ref={canvasRef}
        width={width}
        height={height}
        className={`max-w-full max-h-full aspect-square shadow-lg bg-white rounded-lg ${isPanningRef.current ? 'cursor-grabbing' : (draggingId ? 'cursor-none' : 'cursor-grab')}`}
        onMouseDown={handleStart}
        onMouseMove={handleMove}
        onMouseUp={handleEnd}
        onMouseLeave={handleEnd}
        onTouchStart={handleStart}
        onTouchMove={handleMove}
        onTouchEnd={handleEnd}
      />
      
      {/* HUD Info */}
      <div className="absolute top-2 left-2 flex gap-3 text-xs font-semibold pointer-events-none select-none bg-white/90 p-1.5 rounded-md backdrop-blur-sm shadow-sm border border-slate-100">
        <div className="flex items-center gap-1">
            <div className="w-2.5 h-2.5 bg-blue-500 rounded-full"></div> Original
        </div>
        {!hideTransformed && (
            <div className="flex items-center gap-1">
                <div className="w-2.5 h-2.5 bg-red-500 rounded-full shadow-[0_0_5px_rgba(239,68,68,0.8)]"></div> Result
            </div>
        )}
        {targetPoints && (
            <div className="flex items-center gap-1">
                <div className="w-2.5 h-2.5 border-2 border-green-500 border-dashed bg-green-100 rounded-full"></div> Target
            </div>
        )}
      </div>

      {/* Grid Controls */}
      <div className="absolute top-2 right-2 flex flex-col gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
         <button 
             onClick={() => setGridConfig({...gridConfig, snapToGrid: !gridConfig.snapToGrid})} 
             className={`p-2 rounded shadow bg-white hover:bg-slate-50 border ${gridConfig.snapToGrid ? 'border-blue-500 text-blue-600' : 'border-slate-200 text-slate-500'}`}
             title="Toggle Snap to Grid"
         >
             {gridConfig.snapToGrid ? <Lock size={16} /> : <Unlock size={16} />}
         </button>
         <button onClick={() => handleZoom(0.2)} className="p-2 rounded shadow bg-white border border-slate-200 hover:bg-slate-50 text-slate-600" title="Zoom In">
            <ZoomIn size={16} />
         </button>
         <button onClick={() => handleZoom(-0.2)} className="p-2 rounded shadow bg-white border border-slate-200 hover:bg-slate-50 text-slate-600" title="Zoom Out">
            <ZoomOut size={16} />
         </button>
         <button 
            onClick={() => setGridConfig({ ...gridConfig, zoom: 1, panX: 0, panY: 0 })} 
            className="p-2 rounded shadow bg-white border border-slate-200 hover:bg-slate-50 text-slate-600" 
            title="Reset View"
         >
            <Maximize size={16} />
         </button>
      </div>
    </div>
  );
};

export default CoordinateGrid;
