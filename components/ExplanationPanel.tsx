import React, { useState } from 'react';
import { AIResponse, GameState } from '../types';
import { CheckCircle2, XCircle, BrainCircuit, BookOpen, Activity, Trophy } from 'lucide-react';

interface Props {
  data: AIResponse | null;
  realtimeText: string;
  gameState: GameState;
}

const ExplanationPanel: React.FC<Props> = ({ data, realtimeText, gameState }) => {
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
  const [showResult, setShowResult] = useState(false);

  // Reset quiz state when data changes
  React.useEffect(() => {
    setSelectedAnswer(null);
    setShowResult(false);
  }, [data]);

  // Game Mode View
  if (gameState.isActive) {
      return (
        <div className="bg-purple-50 border border-purple-200 p-6 rounded-lg shadow-sm space-y-4 animate-fade-in">
             <div className="flex items-center justify-between">
                <h2 className="text-xl font-bold text-purple-900 flex items-center gap-2">
                    <Trophy className="text-yellow-500" />
                    Level {gameState.level} Challenge
                </h2>
                <span className="bg-purple-200 text-purple-800 px-3 py-1 rounded-full font-bold text-sm">Score: {gameState.score}</span>
             </div>
             
             <div className="bg-white p-4 rounded border border-purple-100">
                 <p className="text-slate-800 font-medium mb-2">Mission:</p>
                 <p className="text-slate-600 mb-4">
                    Drag the <span className="text-blue-600 font-bold">Blue Original Shape</span> so that when the current transformation is applied, the <span className="text-red-500 font-bold">Red Result</span> matches the <span className="text-green-600 font-bold">Green Target</span>!
                 </p>
                 <div className="p-3 bg-slate-100 rounded text-center font-mono text-sm">
                    {gameState.message || "Adjust the original points..."}
                 </div>
             </div>
        </div>
      );
  }

  // Real-time (Empty state or dragging) but no AI data yet
  if (!data) {
    return (
      <div className="flex flex-col gap-4">
          {/* Real-time Dynamic Card */}
          <div className="bg-white p-5 rounded-lg shadow-sm border-l-4 border-blue-500">
            <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-2">
                <Activity size={16} /> Live Math
            </h3>
            <p className="text-lg font-medium text-slate-800">
                {realtimeText || "Drag points or change settings to see the math happen."}
            </p>
          </div>

          <div className="flex-1 flex flex-col items-center justify-center text-slate-400 p-8 border border-dashed border-slate-300 rounded-lg bg-slate-50/50">
            <BrainCircuit size={48} className="mb-4 opacity-50" />
            <p className="text-center">Click "Transform & Explain" for a deep dive and quiz.</p>
          </div>
      </div>
    );
  }

  const handleAnswer = (index: number) => {
    setSelectedAnswer(index);
    setShowResult(true);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      
      {/* Real-time Section (Always visible at top now) */}
      <div className="bg-indigo-50 p-4 rounded-lg border border-indigo-100">
          <p className="text-indigo-900 font-medium flex items-center gap-2">
            <Activity size={16} /> {realtimeText}
          </p>
      </div>

      {/* Explanation Section */}
      <div className="bg-blue-50 border border-blue-100 p-6 rounded-lg">
        <h2 className="text-lg font-bold text-blue-900 mb-3 flex items-center gap-2">
            <BookOpen size={20} />
            Tutor Explanation
        </h2>
        <p className="text-slate-800 leading-relaxed mb-4">{data.explanation}</p>
        
        <div className="bg-white p-4 rounded border border-blue-100">
           <h3 className="text-sm font-semibold text-slate-700 mb-2 uppercase tracking-wide">Step-by-Step Logic</h3>
           <ul className="space-y-2">
             {data.steps.map((step, idx) => (
               <li key={idx} className="flex gap-2 text-slate-700 text-sm">
                 <span className="font-mono text-blue-500 font-bold">{idx + 1}.</span>
                 {step}
               </li>
             ))}
           </ul>
        </div>
      </div>

      {/* Quiz Section */}
      <div className="bg-white border border-slate-200 p-6 rounded-lg shadow-sm">
         <h2 className="text-lg font-bold text-slate-900 mb-4 flex items-center gap-2">
            <BrainCircuit size={20} className="text-purple-600" />
            Pop Quiz
         </h2>
         <p className="text-slate-800 font-medium mb-4">{data.quiz.question}</p>
         
         <div className="space-y-2">
           {data.quiz.options.map((option, idx) => {
             let btnClass = "w-full text-left p-3 rounded-md border transition-all ";
             if (showResult) {
                if (idx === data.quiz.correctAnswer) {
                    btnClass += "bg-green-100 border-green-500 text-green-900";
                } else if (idx === selectedAnswer) {
                    btnClass += "bg-red-50 border-red-300 text-red-900";
                } else {
                    btnClass += "bg-slate-50 border-slate-200 opacity-60";
                }
             } else {
                btnClass += "bg-white border-slate-300 hover:bg-slate-50 hover:border-slate-400";
             }

             return (
               <button 
                 key={idx} 
                 onClick={() => !showResult && handleAnswer(idx)}
                 disabled={showResult}
                 className={btnClass}
               >
                 <span className="font-semibold mr-2">{String.fromCharCode(65 + idx)}.</span> {option}
               </button>
             );
           })}
         </div>

         {showResult && (
           <div className={`mt-4 p-4 rounded-md flex items-start gap-3 ${selectedAnswer === data.quiz.correctAnswer ? 'bg-green-50 text-green-800' : 'bg-slate-50 text-slate-800'}`}>
              {selectedAnswer === data.quiz.correctAnswer ? <CheckCircle2 className="text-green-600 shrink-0" /> : <XCircle className="text-red-500 shrink-0" />}
              <div>
                  <p className="font-bold mb-1">{selectedAnswer === data.quiz.correctAnswer ? 'Correct!' : 'Not quite.'}</p>
                  <p className="text-sm">{data.quiz.explanation}</p>
              </div>
           </div>
         )}
      </div>
    </div>
  );
};

export default ExplanationPanel;