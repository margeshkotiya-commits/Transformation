
export interface Point {
  id: string;
  x: number;
  y: number;
  label: string;
}

export enum TransformationType {
  TRANSLATION = 'Translation',
  REFLECTION = 'Reflection',
  ROTATION = 'Rotation',
  ENLARGEMENT = 'Enlargement',
}

export interface TransformationParams {
  type: TransformationType;
  // Translation
  vectorX?: number;
  vectorY?: number;
  // Reflection
  reflectionLine?: 'x-axis' | 'y-axis' | 'y=x' | 'y=-x' | 'x=k' | 'y=k';
  lineConstant?: number; // for x=k or y=k
  // Rotation
  angle?: 90 | 180 | 270;
  direction?: 'clockwise' | 'anticlockwise';
  centerX?: number;
  centerY?: number;
  // Enlargement
  scaleFactor?: number;
  // Center is shared with Rotation
}

export interface QuizData {
  question: string;
  options: string[];
  correctAnswer: number; // Index of correct option
  explanation: string;
}

export interface AIResponse {
  explanation: string;
  steps: string[];
  quiz: QuizData;
}

export interface GameState {
  isActive: boolean;
  level: number;
  score: number;
  targetPoints: Point[]; // The ghost shape to match
  targetParams?: TransformationParams; // The secret params used to generate target
  message: string;
}

export interface GridConfig {
  showGrid: boolean;
  snapToGrid: boolean;
  zoom: number;
  panX: number;
  panY: number;
  showAngleGuides: boolean;
  showTrails: boolean;
}

export interface PracticeState {
  isActive: boolean;
  userGuesses: Record<string, Point>; // id -> Point
  feedback: Record<string, string>; // id -> error message
  isCorrect: boolean;
}

export const LESSON_CONTENT: Record<TransformationType, { title: string; content: string; example: string }> = {
  [TransformationType.TRANSLATION]: {
    title: "Translation (Slide)",
    content: "A translation moves a shape up, down, left, or right. It does not turn, flip, or resize the shape.",
    example: "Vector (3, 2) adds 3 to x and 2 to y."
  },
  [TransformationType.REFLECTION]: {
    title: "Reflection (Flip)",
    content: "A reflection creates a mirror image. Every point is the same distance from the mirror line but on the opposite side.",
    example: "Reflecting across the x-axis changes (x, y) to (x, -y)."
  },
  [TransformationType.ROTATION]: {
    title: "Rotation (Turn)",
    content: "A rotation turns a shape around a fixed point (center). You need an angle (degrees) and a direction (clockwise/anticlockwise).",
    example: "90° Clockwise turns (x, y) to (y, -x)."
  },
  [TransformationType.ENLARGEMENT]: {
    title: "Enlargement (Resize)",
    content: "An enlargement changes the size of a shape from a center point. A scale factor > 1 makes it bigger, < 1 makes it smaller.",
    example: "Scale factor 2 doubles the distance from the center."
  }
};
