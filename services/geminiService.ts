import { Point, TransformationParams, AIResponse, TransformationType } from '../types';

/**
 * Generates an explanation and quiz locally without external AI API.
 */
export const fetchAIExplanation = async (
  originalPoints: Point[],
  transformedPoints: Point[],
  params: TransformationParams
): Promise<AIResponse> => {
  
  // Simulate a short thinking delay for better UX
  await new Promise(resolve => setTimeout(resolve, 500));

  const p = originalPoints[0] || { x: 0, y: 0, label: 'A' };
  const pPrime = transformedPoints[0] || { x: 0, y: 0, label: "A'" };

  let explanation = "";
  let steps: string[] = [];
  let quiz: AIResponse['quiz'] = {
      question: "",
      options: [],
      correctAnswer: 0,
      explanation: ""
  };

  switch (params.type) {
    case TransformationType.TRANSLATION:
      explanation = `A translation moves every point of the shape by the vector (${params.vectorX}, ${params.vectorY}). The shape maintains its orientation and size.`;
      steps = [
        `Take point ${p.label}(${p.x}, ${p.y}).`,
        `Add the vector components: (${p.x} + ${params.vectorX}, ${p.y} + ${params.vectorY}).`,
        `The new coordinate is ${pPrime.label}(${pPrime.x}, ${pPrime.y}).`
      ];
      quiz = {
          question: "Which of the following properties changes during a translation?",
          options: ["Position", "Orientation", "Size", "Shape"],
          correctAnswer: 0,
          explanation: "Translation only changes the position of the object. Orientation, size, and shape remain invariant."
      };
      break;

    case TransformationType.REFLECTION:
      let rule = "Reflect across line";
      let ruleDesc = "";
      
      if (params.reflectionLine === 'x-axis') {
        rule = "(x, -y)";
        ruleDesc = "negate the y-coordinate";
      } else if (params.reflectionLine === 'y-axis') {
        rule = "(-x, y)";
        ruleDesc = "negate the x-coordinate";
      } else if (params.reflectionLine === 'y=x') {
        rule = "(y, x)";
        ruleDesc = "swap x and y";
      } else if (params.reflectionLine === 'y=-x') {
        rule = "(-y, -x)";
        ruleDesc = "swap and negate both";
      } else {
        rule = "Distance to line is equal on both sides";
      }

      explanation = `A reflection creates a mirror image across the line ${params.reflectionLine}. The image is congruent to the original but 'flipped'. Rule applied: ${ruleDesc || rule}.`;
      
      steps = [
          `Reflect ${p.label}(${p.x}, ${p.y}) across ${params.reflectionLine}.`,
          `Apply the reflection rule: ${rule}.`,
          `The new coordinate is ${pPrime.label}(${pPrime.x}, ${pPrime.y}).`
      ];
      quiz = {
          question: `What is the image of (2, 3) when reflected in the x-axis?`,
          options: ["(-2, 3)", "(2, -3)", "(-2, -3)", "(3, 2)"],
          correctAnswer: 1,
          explanation: "Reflection in the x-axis negates the y-coordinate: (x, y) → (x, -y)."
      };
      break;

    case TransformationType.ROTATION:
      explanation = `A rotation turns the shape ${params.angle}° ${params.direction} around the center (${params.centerX}, ${params.centerY}). Orientation changes, but size stays the same.`;
      steps = [
          `Identify center of rotation C(${params.centerX}, ${params.centerY}).`,
          `Calculate relative position of ${p.label} to C: (${p.x - (params.centerX||0)}, ${p.y - (params.centerY||0)}).`,
          `Rotate this relative vector ${params.angle}° ${params.direction}.`,
          `Add center C back to get ${pPrime.label}(${pPrime.x}, ${pPrime.y}).`
      ];
      quiz = {
          question: "A rotation of 90° clockwise is the same as:",
          options: ["90° anticlockwise", "180° clockwise", "270° anticlockwise", "Reflection in y=x"],
          correctAnswer: 2,
          explanation: "Rotating 90° clockwise is geometrically equivalent to rotating 270° anticlockwise."
      };
      break;

    case TransformationType.ENLARGEMENT:
      explanation = `An enlargement resizes the shape by scale factor ${params.scaleFactor} from center (${params.centerX}, ${params.centerY}).`;
      steps = [
          `Identify center C(${params.centerX}, ${params.centerY}).`,
          `Vector C to ${p.label} is (${p.x - (params.centerX||0)}, ${p.y - (params.centerY||0)}).`,
          `Multiply vector by ${params.scaleFactor}: (${(p.x - (params.centerX||0)) * (params.scaleFactor||1)}, ${(p.y - (params.centerY||0)) * (params.scaleFactor||1)}).`,
          `Add to center to find ${pPrime.label}(${pPrime.x}, ${pPrime.y}).`
      ];
      quiz = {
          question: "Which scale factor produces an image smaller than the object?",
          options: ["2", "-2", "0.5", "1.5"],
          correctAnswer: 2,
          explanation: "A scale factor k where |k| < 1 results in a smaller image (diminution)."
      };
      break;
  }

  return { explanation, steps, quiz };
};
