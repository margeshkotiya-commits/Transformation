
import { Point, TransformationParams, TransformationType } from '../types';

export interface QuestionLevel {
  id: number;
  text: string;
  initialShape: Point[];
  params: TransformationParams;
}

export const PDF_QUESTIONS: QuestionLevel[] = [
  {
    id: 1,
    text: "1(a)(i) Reflect shape T in the y-axis.",
    initialShape: [
       { id: '1', x: 2, y: 1, label: 'A' }, { id: '2', x: 4, y: 1, label: 'B' }, { id: '3', x: 4, y: 2, label: 'C' }
    ],
    params: { type: TransformationType.REFLECTION, reflectionLine: 'y-axis' }
  },
  {
    id: 2,
    text: "1(a)(ii) Translate shape T by the vector (-5, 3).",
    initialShape: [
       { id: '1', x: 2, y: 1, label: 'A' }, { id: '2', x: 4, y: 1, label: 'B' }, { id: '3', x: 4, y: 2, label: 'C' }
    ],
    params: { type: TransformationType.TRANSLATION, vectorX: -5, vectorY: 3 }
  },
  {
      id: 3,
      text: "1(a)(iii) Enlarge shape T by scale factor 2, centre (2, 0).",
      initialShape: [
        { id: '1', x: 2, y: 1, label: 'A' }, { id: '2', x: 4, y: 1, label: 'B' }, { id: '3', x: 4, y: 2, label: 'C' }
      ],
      params: { type: TransformationType.ENLARGEMENT, scaleFactor: 2, centerX: 2, centerY: 0 }
  },
  {
      id: 4,
      text: "2(a) Translate triangle A by the vector (6, -3).",
      initialShape: [
        { id: '1', x: 2, y: 1, label: 'A' }, { id: '2', x: 5, y: 1, label: 'B' }, { id: '3', x: 3, y: 3, label: 'C' }
      ],
      params: { type: TransformationType.TRANSLATION, vectorX: 6, vectorY: -3 }
  },
  {
      id: 5,
      text: "3(b) Rotate triangle A through 90° anti-clockwise about (-1, 2).",
      initialShape: [
        { id: '1', x: 1, y: 3, label: 'A' }, { id: '2', x: 3, y: 3, label: 'B' }, { id: '3', x: 1, y: 5, label: 'C' }
      ],
      params: { type: TransformationType.ROTATION, angle: 90, direction: 'anticlockwise', centerX: -1, centerY: 2 }
  },
  {
      id: 6,
      text: "Translate triangle T by the vector (-2, 7).",
      initialShape: [
         { id: '1', x: 1, y: -3, label: 'A' }, { id: '2', x: 3, y: -3, label: 'B' }, { id: '3', x: 3, y: -5, label: 'C' }
      ],
      params: { type: TransformationType.TRANSLATION, vectorX: -2, vectorY: 7 }
  },
  {
      id: 7,
      text: "Reflect triangle T in the line x = -1.",
      initialShape: [
         { id: '1', x: 1, y: -3, label: 'A' }, { id: '2', x: 3, y: -3, label: 'B' }, { id: '3', x: 3, y: -5, label: 'C' }
      ],
      params: { type: TransformationType.REFLECTION, reflectionLine: 'x=k', lineConstant: -1 }
  },
  {
      id: 8,
      text: "Reflect shape T in the line y = -x.",
      initialShape: [
          { id: '1', x: 2, y: 1, label: 'A' }, { id: '2', x: 4, y: 1, label: 'B' }, { id: '3', x: 3, y: 2, label: 'C' }
      ],
      params: { type: TransformationType.REFLECTION, reflectionLine: 'y=-x' }
  },
  {
      id: 9,
      text: "Enlarge shape A with scale factor 2, centre (4, 4).",
      initialShape: [
          { id: '1', x: 2, y: 3, label: 'A' }, { id: '2', x: 3, y: 3, label: 'B' }, { id: '3', x: 3, y: 4, label: 'C' }, { id: '4', x: 2, y: 4, label: 'D' }
      ],
      params: { type: TransformationType.ENLARGEMENT, scaleFactor: 2, centerX: 4, centerY: 4 }
  }
];
