import React from 'react';
import { LESSON_CONTENT, TransformationType } from '../types';
import { X, Lightbulb } from 'lucide-react';

interface Props {
  type: TransformationType;
  onClose: () => void;
}

const MiniLesson: React.FC<Props> = ({ type, onClose }) => {
  const content = LESSON_CONTENT[type];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm animate-fade-in">
      <div className="bg-white rounded-xl shadow-2xl max-w-md w-full border border-slate-200 overflow-hidden transform transition-all scale-100">
        <div className="bg-gradient-to-r from-blue-600 to-indigo-600 p-4 flex justify-between items-center text-white">
          <h3 className="font-bold text-lg flex items-center gap-2">
            <Lightbulb size={20} className="text-yellow-300" />
            {content.title}
          </h3>
          <button onClick={onClose} className="hover:bg-white/20 p-1 rounded-full transition-colors">
            <X size={20} />
          </button>
        </div>
        
        <div className="p-6 space-y-4">
          <p className="text-slate-700 text-lg leading-relaxed">
            {content.content}
          </p>
          
          <div className="bg-slate-50 border border-slate-200 p-4 rounded-lg">
            <h4 className="text-sm font-bold text-slate-500 uppercase mb-2">Example</h4>
            <p className="font-mono text-slate-800 bg-white p-2 rounded border border-slate-200 inline-block">
                {content.example}
            </p>
          </div>

          <div className="pt-4">
            <button 
                onClick={onClose}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 rounded-lg shadow-lg hover:shadow-xl transition-all"
            >
                Got it, let's try!
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MiniLesson;