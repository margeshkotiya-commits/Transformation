
import React, { useState, useEffect } from 'react';
import { Point, TransformationParams, TransformationType, PracticeState } from '../types';
import { Plus, Trash2, CheckCircle2, AlertCircle, HelpCircle } from 'lucide-react';
import { transformPoint } from '../utils/mathUtils';

interface Props {
  points: Point[];
  setPoints: React.Dispatch<React.SetStateAction<Point[]>>;
  params: TransformationParams;
  setParams: React.Dispatch<React.SetStateAction<TransformationParams>>;
  onSimulate: () => void;
  isLoading: boolean;
  practiceMode: PracticeState;
  setPracticeMode: React.Dispatch<React.SetStateAction<PracticeState>>;
}

const TransformationControls: React.FC<Props> = ({ 
    points, setPoints, params, setParams, onSimulate, isLoading, 
    practiceMode, setPracticeMode
}) => {
  const [activeInput, setActiveInput] = useState<{id: string, value: string} | null>(null);

  const getInputValue = (id: string, realValue: number) => {
    return activeInput?.id === id ? activeInput.value : realValue;
  };

  const handleInputChange = (id: string, value: string, setter: (val: number) => void) => {
    setActiveInput({ id, value });
    const numVal = parseFloat(value);
    setter(isNaN(numVal) ? 0 : numVal);
  };

  const handlePointChange = (id: string, field: 'x' | 'y', value: string) => {
    handleInputChange(`point-${id}-${field}`, value, (numVal) => {
      setPoints(points.map(p => p.id === id ? { ...p, [field]: numVal } : p));
    });
  };

  const addPoint = () => {
    const nextLabel = String.fromCharCode(65 + points.length); // A, B, C...
    setPoints([...points, { id: Date.now().toString(), x: 0, y: 0, label: nextLabel }]);
  };

  const removePoint = (id: string) => {
    if (points.length <= 1) return;
    setPoints(points.filter(p => p.id !== id));
  };

  const handlePracticeInput = (pointId: string, coord: 'x' | 'y', value: string) => {
      const newGuesses = { ...practiceMode.userGuesses };
      if (!newGuesses[pointId]) {
          newGuesses[pointId] = { id: pointId, x: 0, y: 0, label: '' }; // Defaults
      }
      
      const val = parseFloat(value);
      newGuesses[pointId] = {
          ...newGuesses[pointId],
          [coord]: isNaN(val) ? 0 : val
      };

      // Validation Logic
      const originalPt = points.find(p => p.id === pointId);
      const feedback = { ...practiceMode.feedback };
      const feedbackKey = `${pointId}-${coord}`;
      
      if (originalPt) {
          const expected = transformPoint(originalPt, params);
          const expectedVal = expected[coord];
          
          if (Math.abs(val - expectedVal) < 0.1) {
              delete feedback[feedbackKey];
          } else {
              // Constructive Feedback
              if (params.type === TransformationType.TRANSLATION) {
                  const vec = coord === 'x' ? params.vectorX : params.vectorY;
                  feedback[feedbackKey] = `Check: ${originalPt[coord]} + (${vec})`;
              } else if (params.type === TransformationType.REFLECTION) {
                  feedback[feedbackKey] = `Review reflection rule for ${params.reflectionLine}`;
              } else if (params.type === TransformationType.ENLARGEMENT) {
                  feedback[feedbackKey] = `Did you multiply by ${params.scaleFactor}?`;
              } else if (params.type === TransformationType.ROTATION) {
                  feedback[feedbackKey] = `Check rotation rules.`;
              }
          }
      }

      // Check Global Success
      let allCorrect = true;
      for (const p of points) {
          const g = newGuesses[p.id];
          const t = transformPoint(p, params);
          if (!g || Math.abs(g.x - t.x) > 0.1 || Math.abs(g.y - t.y) > 0.1) {
              allCorrect = false;
          }
      }
      
      setPracticeMode({
          ...practiceMode,
          userGuesses: newGuesses,
          feedback,
          isCorrect: allCorrect
      });
  };

  return (
    <div className="space-y-6">
      {!practiceMode.isActive ? (
          <>
            {/* Transformation Type Selector */}
            <div className="bg-white p-4 rounded-lg shadow-sm border border-slate-200">
              <label className="block text-sm font-medium text-slate-700 mb-2">Transformation Type</label>
              <select
                value={params.type}
                onChange={(e) => setParams({ ...params, type: e.target.value as TransformationType })}
                className="w-full p-2 border border-slate-300 rounded-md focus:ring-2 focus:ring-blue-500 outline-none"
              >
                {Object.values(TransformationType).map(t => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>

            {/* Parameters Section */}
            <div className="bg-white p-4 rounded-lg shadow-sm border border-slate-200 space-y-4">
              <h3 className="text-sm font-semibold text-slate-900 border-b pb-2">Parameters</h3>
              
              {params.type === TransformationType.TRANSLATION && (
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs text-slate-500 mb-1">Vector X</label>
                    <input type="text" value={getInputValue('vectorX', params.vectorX || 0)} onChange={e => handleInputChange('vectorX', e.target.value, val => setParams({...params, vectorX: val}))} onBlur={() => setActiveInput(null)} className="w-full p-2 border rounded" />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-500 mb-1">Vector Y</label>
                    <input type="text" value={getInputValue('vectorY', params.vectorY || 0)} onChange={e => handleInputChange('vectorY', e.target.value, val => setParams({...params, vectorY: val}))} onBlur={() => setActiveInput(null)} className="w-full p-2 border rounded" />
                  </div>
                </div>
              )}

              {params.type === TransformationType.REFLECTION && (
                <div className="space-y-3">
                  <div>
                    <label className="block text-xs text-slate-500 mb-1">Reflection Line</label>
                    <select 
                      value={params.reflectionLine} 
                      onChange={e => setParams({...params, reflectionLine: e.target.value as any})}
                      className="w-full p-2 border rounded"
                    >
                      <option value="x-axis">x-axis (y=0)</option>
                      <option value="y-axis">y-axis (x=0)</option>
                      <option value="y=x">y = x</option>
                      <option value="y=-x">y = -x</option>
                      <option value="x=k">x = k</option>
                      <option value="y=k">y = k</option>
                    </select>
                  </div>
                  {(params.reflectionLine === 'x=k' || params.reflectionLine === 'y=k') && (
                      <div>
                        <label className="block text-xs text-slate-500 mb-1">Constant k</label>
                        <input type="text" value={getInputValue('lineConstant', params.lineConstant || 0)} onChange={e => handleInputChange('lineConstant', e.target.value, val => setParams({...params, lineConstant: val}))} onBlur={() => setActiveInput(null)} className="w-full p-2 border rounded" />
                      </div>
                  )}
                </div>
              )}

              {params.type === TransformationType.ROTATION && (
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                        <label className="block text-xs text-slate-500 mb-1">Angle</label>
                        <select 
                          value={params.angle} 
                          onChange={e => setParams({...params, angle: parseInt(e.target.value) as any})}
                          className="w-full p-2 border rounded"
                        >
                          <option value={90}>90°</option>
                          <option value={180}>180°</option>
                          <option value={270}>270°</option>
                        </select>
                    </div>
                    <div>
                        <label className="block text-xs text-slate-500 mb-1">Direction</label>
                        <select 
                          value={params.direction} 
                          onChange={e => setParams({...params, direction: e.target.value as any})}
                          className="w-full p-2 border rounded"
                        >
                          <option value="anticlockwise">Anticlockwise</option>
                          <option value="clockwise">Clockwise</option>
                        </select>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs text-slate-500 mb-1">Center X</label>
                      <input type="text" value={getInputValue('rotCenterX', params.centerX || 0)} onChange={e => handleInputChange('rotCenterX', e.target.value, val => setParams({...params, centerX: val}))} onBlur={() => setActiveInput(null)} className="w-full p-2 border rounded" />
                    </div>
                    <div>
                      <label className="block text-xs text-slate-500 mb-1">Center Y</label>
                      <input type="text" value={getInputValue('rotCenterY', params.centerY || 0)} onChange={e => handleInputChange('rotCenterY', e.target.value, val => setParams({...params, centerY: val}))} onBlur={() => setActiveInput(null)} className="w-full p-2 border rounded" />
                    </div>
                  </div>
                </div>
              )}

              {params.type === TransformationType.ENLARGEMENT && (
                <div className="space-y-3">
                  <div>
                      <label className="block text-xs text-slate-500 mb-1">Scale Factor</label>
                      <input type="text" value={getInputValue('scaleFactor', params.scaleFactor || 0)} onChange={e => handleInputChange('scaleFactor', e.target.value, val => setParams({...params, scaleFactor: val}))} onBlur={() => setActiveInput(null)} className="w-full p-2 border rounded" />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs text-slate-500 mb-1">Center X</label>
                      <input type="text" value={getInputValue('enlCenterX', params.centerX || 0)} onChange={e => handleInputChange('enlCenterX', e.target.value, val => setParams({...params, centerX: val}))} onBlur={() => setActiveInput(null)} className="w-full p-2 border rounded" />
                    </div>
                    <div>
                      <label className="block text-xs text-slate-500 mb-1">Center Y</label>
                      <input type="text" value={getInputValue('enlCenterY', params.centerY || 0)} onChange={e => handleInputChange('enlCenterY', e.target.value, val => setParams({...params, centerY: val}))} onBlur={() => setActiveInput(null)} className="w-full p-2 border rounded" />
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Shape Coordinates Section (Moved here) */}
            <div className="bg-white p-4 rounded-lg shadow-sm border border-slate-200">
                <div className="flex justify-between items-center mb-4">
                <h3 className="text-sm font-semibold text-slate-900">Shape Coordinates</h3>
                <button onClick={addPoint} className="text-blue-600 hover:bg-blue-50 p-1 rounded"><Plus size={18}/></button>
                </div>
                <div className="space-y-2">
                {points.map((p) => (
                    <div key={p.id} className="flex items-center gap-2">
                    <span className="w-6 font-bold text-slate-500">{p.label}</span>
                    <input 
                        type="text" 
                        value={getInputValue(`point-${p.id}-x`, p.x)} 
                        onChange={(e) => handlePointChange(p.id, 'x', e.target.value)} 
                        onBlur={() => setActiveInput(null)}
                        className="w-16 p-2 border rounded text-center text-sm" 
                        placeholder="x"
                    />
                    <input 
                        type="text" 
                        value={getInputValue(`point-${p.id}-y`, p.y)} 
                        onChange={(e) => handlePointChange(p.id, 'y', e.target.value)} 
                        onBlur={() => setActiveInput(null)}
                        className="w-16 p-2 border rounded text-center text-sm" 
                        placeholder="y"
                    />
                    {points.length > 1 && (
                        <button onClick={() => removePoint(p.id)} className="text-red-400 hover:text-red-600 ml-auto p-2">
                            <Trash2 size={16} />
                        </button>
                    )}
                    </div>
                ))}
                </div>
            </div>
            
            {/* Practice Mode Toggle */}
            <div className="mt-4 p-3 bg-purple-50 rounded-lg border border-purple-100 flex items-center justify-between cursor-pointer hover:bg-purple-100 transition-colors" onClick={() => setPracticeMode({...practiceMode, isActive: true})}>
                 <div className="flex items-center gap-2">
                     <HelpCircle size={18} className="text-purple-600" />
                     <span className="text-sm font-semibold text-purple-900">Switch to Practice Mode?</span>
                 </div>
                 <span className="text-xs font-bold text-purple-600 bg-white px-2 py-1 rounded">Try it</span>
            </div>
          </>
        ) : (
          /* Practice Mode Interface */
          <div className="bg-purple-50 p-4 rounded-lg border border-purple-200 animate-fade-in">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-purple-900 font-bold flex items-center gap-2">
                    <HelpCircle size={20} />
                    Calculate Image
                </h3>
                <button 
                  onClick={() => setPracticeMode({...practiceMode, isActive: false})}
                  className="text-xs text-purple-700 underline hover:text-purple-900"
                >
                  Back to Settings
                </button>
              </div>
              <p className="text-xs text-purple-800 mb-4">
                  Predict the coordinates for the image points.
              </p>
              
              <div className="space-y-4">
                  {points.map(p => {
                      const feedbackX = practiceMode.feedback[`${p.id}-x`];
                      const feedbackY = practiceMode.feedback[`${p.id}-y`];
                      return (
                      <div key={p.id} className="bg-white p-3 rounded border border-purple-100 shadow-sm">
                          <div className="flex items-center gap-2 mb-2">
                              <span className="font-bold text-slate-500 text-sm">{p.label} ({p.x}, {p.y})</span>
                              <span className="text-slate-400">→</span>
                              <span className="font-bold text-purple-600 text-sm">{p.label}'</span>
                          </div>
                          <div className="flex gap-2 items-start">
                              <div className="flex-1">
                                  <input 
                                    type="text" 
                                    placeholder="x'"
                                    className={`w-full p-2 text-sm border rounded ${feedbackX ? 'border-red-300 bg-red-50' : 'border-slate-300'}`}
                                    onChange={(e) => handlePracticeInput(p.id, 'x', e.target.value)}
                                  />
                                  {feedbackX && <span className="text-[10px] text-red-600 mt-1 block leading-tight">{feedbackX}</span>}
                              </div>
                              <div className="flex-1">
                                  <input 
                                    type="text" 
                                    placeholder="y'"
                                    className={`w-full p-2 text-sm border rounded ${feedbackY ? 'border-red-300 bg-red-50' : 'border-slate-300'}`}
                                    onChange={(e) => handlePracticeInput(p.id, 'y', e.target.value)}
                                  />
                                  {feedbackY && <span className="text-[10px] text-red-600 mt-1 block leading-tight">{feedbackY}</span>}
                              </div>
                          </div>
                      </div>
                  )})}
              </div>

              {practiceMode.isCorrect && (
                  <div className="mt-6 bg-green-100 text-green-800 p-4 rounded-lg flex items-center gap-3 animate-bounce-short">
                      <CheckCircle2 size={24} />
                      <span className="font-bold text-sm">All Correct!</span>
                  </div>
              )}
          </div>
        )}

    </div>
  );
};

export default TransformationControls;
