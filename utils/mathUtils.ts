
import { Point, TransformationParams, TransformationType } from '../types';

export const transformPoint = (point: Point, params: TransformationParams): Point => {
  let newX = point.x;
  let newY = point.y;

  switch (params.type) {
    case TransformationType.TRANSLATION:
      newX += (params.vectorX || 0);
      newY += (params.vectorY || 0);
      break;

    case TransformationType.REFLECTION:
      if (params.reflectionLine === 'x-axis') { // y = 0
        newY = -point.y;
      } else if (params.reflectionLine === 'y-axis') { // x = 0
        newX = -point.x;
      } else if (params.reflectionLine === 'y=x') {
        newX = point.y;
        newY = point.x;
      } else if (params.reflectionLine === 'y=-x') {
        newX = -point.y;
        newY = -point.x;
      } else if (params.reflectionLine === 'x=k') {
        const k = params.lineConstant || 0;
        newX = 2 * k - point.x;
      } else if (params.reflectionLine === 'y=k') {
        const k = params.lineConstant || 0;
        newY = 2 * k - point.y;
      }
      break;

    case TransformationType.ROTATION:
      const cx = params.centerX || 0;
      const cy = params.centerY || 0;
      
      // Translate to origin relative to center
      const relX = point.x - cx;
      const relY = point.y - cy;
      
      let rotX = relX;
      let rotY = relY;

      // Normalize angle/direction to standard anticlockwise
      let degrees = params.angle || 90;
      if (params.direction === 'clockwise') {
        degrees = 360 - degrees;
      }
      degrees = degrees % 360;

      if (degrees === 90) { // 90 ACW
        rotX = -relY;
        rotY = relX;
      } else if (degrees === 180) {
        rotX = -relX;
        rotY = -relY;
      } else if (degrees === 270) { // 270 ACW = 90 CW
        rotX = relY;
        rotY = -relX;
      }

      // Translate back
      newX = rotX + cx;
      newY = rotY + cy;
      break;

    case TransformationType.ENLARGEMENT:
      const ecx = params.centerX || 0;
      const ecy = params.centerY || 0;
      const k = params.scaleFactor ?? 1; // Default to 1 if undefined, though 0 is valid but weird

      newX = ecx + k * (point.x - ecx);
      newY = ecy + k * (point.y - ecy);
      break;
  }

  // Round to avoid floating point errors in display
  newX = Math.round(newX * 100) / 100;
  newY = Math.round(newY * 100) / 100;

  return {
    ...point,
    x: newX,
    y: newY,
    label: point.label + "'", // Prime notation
  };
};

/**
 * Rotates a point around a center by a specific angle in degrees.
 * Positive angle = Anticlockwise.
 * Negative angle = Clockwise.
 */
export const rotatePointRaw = (p: Point, center: {x:number, y:number}, angleDeg: number): Point => {
    const rad = angleDeg * Math.PI / 180;
    const cos = Math.cos(rad);
    const sin = Math.sin(rad);
    
    const dx = p.x - center.x;
    const dy = p.y - center.y;
    
    // Standard 2D Rotation Matrix (Anticlockwise)
    // x' = x cos - y sin
    // y' = x sin + y cos
    return {
        ...p,
        x: center.x + (dx * cos - dy * sin),
        y: center.y + (dx * sin + dy * cos),
        label: p.label + "'"
    };
};

export const calculateBoundingBox = (points: Point[]) => {
  if (points.length === 0) return { minX: -10, maxX: 10, minY: -10, maxY: 10 };
  
  const xs = points.map(p => p.x);
  const ys = points.map(p => p.y);
  
  return {
    minX: Math.min(...xs),
    maxX: Math.max(...xs),
    minY: Math.min(...ys),
    maxY: Math.max(...ys),
  };
};

// Linear Interpolation for animation (Translation / Enlargement)
export const lerpPoint = (p1: Point, p2: Point, t: number): Point => {
  return {
    ...p1,
    x: p1.x + (p2.x - p1.x) * t,
    y: p1.y + (p2.y - p1.y) * t,
    label: p2.label 
  };
};

// Generate Real-time explanation string
export const getRealtimeDescription = (p: Point, pPrime: Point, params: TransformationParams): string => {
    const x1 = parseFloat(p.x.toFixed(2));
    const y1 = parseFloat(p.y.toFixed(2));
    const x2 = parseFloat(pPrime.x.toFixed(2));
    const y2 = parseFloat(pPrime.y.toFixed(2));

    switch (params.type) {
        case TransformationType.TRANSLATION:
            return `Adding vector (${params.vectorX}, ${params.vectorY}) to (${x1}, ${y1}) gives (${x2}, ${y2}).`;
        case TransformationType.REFLECTION:
            return `Reflecting (${x1}, ${y1}) across ${params.reflectionLine} lands at (${x2}, ${y2}).`;
        case TransformationType.ROTATION:
            return `Rotating (${x1}, ${y1}) ${params.angle}° ${params.direction} around center (${params.centerX}, ${params.centerY}).`;
        case TransformationType.ENLARGEMENT:
            return `Enlarging (${x1}, ${y1}) by factor ${params.scaleFactor} from center (${params.centerX}, ${params.centerY}).`;
        default:
            return "";
    }
};

export const checkShapesMatch = (current: Point[], target: Point[], tolerance = 0.5): boolean => {
    if (current.length !== target.length) return false;
    
    // Simple check: every point in current must be close to a point in target (assuming order is preserved for now)
    for (let i = 0; i < current.length; i++) {
        const c = current[i];
        const t = target[i];
        const dist = Math.hypot(c.x - t.x, c.y - t.y);
        if (dist > tolerance) return false;
    }
    return true;
};
