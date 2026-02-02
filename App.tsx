
import React, { useState, useCallback, useEffect, useRef } from 'react';
import { Point, TransformationParams, TransformationType, AIResponse, GameState, GridConfig, PracticeState } from './types';
import TransformationControls from './components/TransformationControls';
import CoordinateGrid from './components/CoordinateGrid';
import ExplanationPanel from './components/ExplanationPanel';
import MiniLesson from './components/MiniLesson';
import IntroScreen from './components/IntroScreen';
import { transformPoint, getRealtimeDescription, lerpPoint, checkShapesMatch, rotatePointRaw } from './utils/mathUtils';
import { fetchAIExplanation } from './services/geminiService';
import { Play, Pause, RotateCcw, Trophy, Gamepad2, Eye, EyeOff, Settings, List, MessageSquare, Menu } from 'lucide-react';

const App: React.FC = () => {
  // App Visibility State
  const [showIntro, setShowIntro] = useState(true);

  // State
  const [points, setPoints] = useState<Point[]>([
    { id: '1', x: 1, y: 1, label: 'A' },
    { id: '2', x: 3, y: 1, label: 'B' },
    { id: '3', x: 1, y: 4, label: 'C' }
  ]);

  const [params, setParams] = useState<TransformationParams>({
    type: TransformationType.ROTATION,
    angle: 90,
    direction: 'anticlockwise',
    centerX: 0,
    centerY: 0,
    scaleFactor: 2,
    reflectionLine: 'x-axis',
    vectorX: 2,
    vectorY: 3,
    lineConstant: 0
  });

  const [transformedPoints, setTransformedPoints] = useState<Point[]>([]);
  const [displayPoints, setDisplayPoints] = useState<Point[]>([]); 
  const [trailPath, setTrailPath] = useState<Point[]>([]);
  const [aiData, setAiData] = useState<AIResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [realtimeText, setRealtimeText] = useState("");
  
  // Settings
  const [gridConfig, setGridConfig] = useState<GridConfig>({
      showGrid: true,
      snapToGrid: true,
      zoom: 1,
      panX: 0,
      panY: 0,
      showAngleGuides: true,
      showTrails: true
  });

  // UI State for Layout - Removed 'points' from union type
  const [activeTab, setActiveTab] = useState<'transform' | 'explain'>('transform');

  // Modes
  const [showLesson, setShowLesson] = useState(false);
  const [visitedTypes, setVisitedTypes] = useState<Set<TransformationType>>(new Set());
  
  const [practiceMode, setPracticeMode] = useState<PracticeState>({
      isActive: false,
      userGuesses: {},
      feedback: {},
      isCorrect: false
  });

  // Animation State
  const [isAnimating, setIsAnimating] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(1); // 0 to 1
  const [playbackSpeed, setPlaybackSpeed] = useState(0.015);
  const requestRef = useRef<number | null>(null);

  // Game State
  const [gameState, setGameState] = useState<GameState>({
    isActive: false,
    level: 1,
    score: 0,
    targetPoints: [],
    message: "Welcome to GeoTutor Challenge!"
  });

  // Check Lesson on Type Change
  useEffect(() => {
     if (!showIntro && !visitedTypes.has(params.type) && !gameState.isActive && !practiceMode.isActive) {
         setShowLesson(true);
         setVisitedTypes(prev => new Set(prev).add(params.type));
     }
  }, [params.type, visitedTypes, gameState.isActive, practiceMode.isActive, showIntro]);

  // Derived Values Update
  useEffect(() => {
    const finalPoints = points.map(p => transformPoint(p, params));
    setTransformedPoints(finalPoints);
    
    if (points.length > 0) {
        setRealtimeText(getRealtimeDescription(points[0], finalPoints[0], params));
    }

    if (!isAnimating) {
        setDisplayPoints(finalPoints);
    }
    
    if (gameState.isActive && gameState.targetPoints.length > 0) {
        const isMatch = checkShapesMatch(finalPoints, gameState.targetPoints);
        if (isMatch) {
            setGameState(prev => ({
                ...prev,
                score: prev.score + 100,
                message: "Perfect Match! Generating next level...",
                targetPoints: [] 
            }));
            setTimeout(nextLevel, 1500);
        }
    }

  }, [points, params, isAnimating, gameState.isActive, gameState.targetPoints]);

  const easeInOutCubic = (t: number): number => {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  };

  const animate = useCallback(() => {
     if (progress < 1) {
         setProgress(prev => Math.min(prev + playbackSpeed, 1));
         requestRef.current = requestAnimationFrame(animate);
     } else {
         setIsPlaying(false);
         setIsAnimating(false);
     }
  }, [progress, playbackSpeed]);

  useEffect(() => {
     if (isPlaying) {
         requestRef.current = requestAnimationFrame(animate);
     } else {
         if (requestRef.current) cancelAnimationFrame(requestRef.current);
     }
     return () => { if (requestRef.current) cancelAnimationFrame(requestRef.current); };
  }, [isPlaying, animate]);

  useEffect(() => {
      if (isAnimating) {
          const easedProgress = easeInOutCubic(progress);

          if (params.type === TransformationType.ROTATION) {
             const angle = params.angle || 90;
             let targetAngle = params.direction === 'clockwise' ? -angle : angle;
             const currentAngle = targetAngle * easedProgress;

             const center = { x: params.centerX || 0, y: params.centerY || 0 };
             const currentPoints = points.map(p => rotatePointRaw(p, center, currentAngle));
             
             setDisplayPoints(currentPoints);

             if (currentPoints.length > 0) {
                 setTrailPath(prev => {
                     const last = prev[prev.length - 1];
                     const current = currentPoints[0];
                     if (!last || Math.hypot(current.x - last.x, current.y - last.y) > 0.1) {
                         return [...prev, current];
                     }
                     return prev;
                 });
             }

          } else {
              const interpolated = points.map((p, i) => {
                  const target = transformPoint(p, params);
                  return lerpPoint(p, target, easedProgress);
              });
              setDisplayPoints(interpolated);
          }
      }
  }, [progress, points, params, isAnimating]);

  const handleSimulate = async () => {
    setTrailPath([]); 
    setIsAnimating(true);
    setProgress(0);
    setIsPlaying(true);
    
    // Switch to explain tab automatically on mobile/portrait
    setActiveTab('explain');
    
    setIsLoading(true);
    const finalPoints = points.map(p => transformPoint(p, params));
    const response = await fetchAIExplanation(points, finalPoints, params);
    setAiData(response);
    setIsLoading(false);
  };

  const togglePlayback = () => {
      if (!isAnimating) {
          setTrailPath([]);
          setIsAnimating(true);
          setProgress(0);
      }
      setIsPlaying(!isPlaying);
  };

  const handleDragPoints = (newPoints: Point[]) => {
      setPoints(newPoints);
      if (isAnimating) {
          setIsAnimating(false);
          setIsPlaying(false);
          setProgress(1);
          setTrailPath([]);
      }
  };

  const resetAnimation = () => {
      setIsAnimating(true);
      setProgress(0);
      setIsPlaying(false);
      setTrailPath([]);
      setDisplayPoints(points);
  };

  const startGame = () => {
      setGameState({
          isActive: true,
          level: 1,
          score: 0,
          targetPoints: [],
          message: "Level 1: Translation. Match the Green Target!"
      });
      setParams({ ...params, type: TransformationType.TRANSLATION, vectorX: 3, vectorY: 2 });
      nextLevel(1);
      setActiveTab('explain'); // Show game instructions
  };

  const nextLevel = (overrideLevel?: number) => {
      const lvl = overrideLevel || gameState.level + 1;
      let newParams = { ...params };
      let msg = "";

      const basePoints = [
          { id: '1', x: Math.floor(Math.random() * 4) - 2, y: Math.floor(Math.random() * 4) - 2, label: 'A' },
          { id: '2', x: Math.floor(Math.random() * 4) - 2 + 2, y: Math.floor(Math.random() * 4) - 2, label: 'B' },
          { id: '3', x: Math.floor(Math.random() * 4) - 2, y: Math.floor(Math.random() * 4) - 2 + 3, label: 'C' }
      ];
      setPoints(basePoints);

      if (lvl <= 2) {
          newParams = { 
              ...params, 
              type: TransformationType.TRANSLATION, 
              vectorX: Math.floor(Math.random() * 6) - 3, 
              vectorY: Math.floor(Math.random() * 6) - 3 
          };
          msg = `Level ${lvl}: Translation. Drag Blue to match Green!`;
      } else if (lvl <= 4) {
          const lines: any[] = ['x-axis', 'y-axis'];
          newParams = {
              ...params,
              type: TransformationType.REFLECTION,
              reflectionLine: lines[Math.floor(Math.random() * lines.length)]
          };
          msg = `Level ${lvl}: Reflection. Watch the mirror line!`;
      } else {
           newParams = {
               ...params,
               type: TransformationType.ROTATION,
               angle: 90,
               centerX: 0, 
               centerY: 0
           };
           msg = `Level ${lvl}: Rotation. Spin it!`;
      }

      setParams(newParams);
      
      const goalOriginal = basePoints.map(p => ({ ...p, x: p.x + 2, y: p.y + 2 })); 
      const targetGhost = goalOriginal.map(p => transformPoint(p, newParams));
      
      setGameState(prev => ({
          ...prev,
          level: lvl,
          targetPoints: targetGhost,
          message: msg
      }));
  };

  const exitGame = () => {
      setGameState(prev => ({ ...prev, isActive: false, targetPoints: [] }));
      setAiData(null);
      setActiveTab('transform');
  };

  // Render Helpers - Updated type definition in signature
  const renderTabButton = (id: 'transform' | 'explain', icon: React.ReactNode, label: string) => (
      <button 
          onClick={() => setActiveTab(id)}
          className={`flex flex-col items-center justify-center py-3 px-4 flex-1 transition-all border-b-4 ${
              activeTab === id 
              ? 'border-blue-500 text-blue-700 bg-blue-50' 
              : 'border-transparent text-slate-500 hover:text-slate-700 hover:bg-slate-50'
          }`}
      >
          <div className="mb-1">{icon}</div>
          <span className="text-[10px] md:text-xs font-bold uppercase tracking-wide">{label}</span>
      </button>
  );

  if (showIntro) {
      return <IntroScreen onStart={() => setShowIntro(false)} />;
  }

  return (
    <div className="h-[100dvh] w-screen flex flex-col bg-slate-50 overflow-hidden font-sans">
      {showLesson && <MiniLesson type={params.type} onClose={() => setShowLesson(false)} />}
      
      {/* Header */}
      <header className="bg-white border-b border-slate-200 shrink-0 z-30 shadow-sm h-14 flex items-center justify-between px-4">
            <div className="flex items-center gap-2">
                <img 
                    src="https://i.postimg.cc/vmPQhdZC/SEZ_1_(1).png" 
                    alt="GeoTutor Logo" 
                    className="h-10 w-auto object-contain" 
                />
                <h1 className="text-lg font-bold text-slate-900 tracking-tight">GeoTutor</h1>
            </div>
            
            <div className="flex items-center gap-2">
                {!gameState.isActive ? (
                    <button onClick={startGame} className="bg-purple-100 text-purple-700 rounded-full px-3 py-1.5 text-xs font-bold flex items-center gap-1.5 hover:bg-purple-200 transition-colors">
                        <Gamepad2 size={16} /> Game
                    </button>
                ) : (
                    <button onClick={exitGame} className="bg-red-100 text-red-700 rounded-full px-3 py-1.5 text-xs font-bold hover:bg-red-200 transition-colors">
                        Exit
                    </button>
                )}
            </div>
      </header>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col md:flex-row overflow-hidden relative">
        
        {/* RIGHT PANEL (Desktop) / TOP PANEL (Mobile) - Graph */}
        <div className="flex-1 order-1 md:order-2 bg-slate-100/50 relative flex flex-col h-[55%] md:h-full w-full">
            <div className="flex-1 w-full relative p-2 md:p-6 overflow-hidden flex items-center justify-center">
                 <CoordinateGrid 
                    originalPoints={points} 
                    transformedPoints={displayPoints} 
                    params={params}
                    targetPoints={gameState.targetPoints}
                    isAnimating={isAnimating}
                    onPointsChange={handleDragPoints}
                    onDragEnd={() => {}}
                    gridConfig={gridConfig}
                    setGridConfig={setGridConfig}
                    hideTransformed={practiceMode.isActive && !practiceMode.isCorrect}
                    trailPath={trailPath}
                />
            </div>

            {/* Animation Floating Controls */}
            {!gameState.isActive && !practiceMode.isActive && (
                <div className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-white/95 backdrop-blur border border-slate-200 p-1.5 px-4 rounded-full shadow-lg flex items-center gap-4 transition-opacity z-10">
                    <button onClick={resetAnimation} className="hover:bg-slate-100 rounded-full text-slate-600 p-1" title="Reset">
                    <RotateCcw size={18} />
                    </button>
                    <button onClick={togglePlayback} className="p-2 bg-blue-600 hover:bg-blue-700 text-white rounded-full shadow-md">
                    {isPlaying ? <Pause size={18} fill="currentColor" /> : <Play size={18} fill="currentColor" />}
                    </button>
                    {params.type === TransformationType.ROTATION && (
                    <button onClick={() => setGridConfig(c => ({...c, showTrails: !c.showTrails}))} className={`p-1 rounded-full ${gridConfig.showTrails ? 'text-amber-600' : 'text-slate-400'}`}>
                        {gridConfig.showTrails ? <Eye size={18} /> : <EyeOff size={18} />}
                    </button>
                    )}
                </div>
            )}
        </div>

        {/* LEFT PANEL (Desktop) / BOTTOM DRAWER (Mobile) - Controls */}
        <div className="order-2 md:order-1 bg-white border-t md:border-r border-slate-200 z-20 shadow-[-4px_0_15px_rgba(0,0,0,0.05)] flex flex-col
            w-full md:w-[380px] h-[45%] md:h-full shrink-0 transition-all duration-300">
            
            {/* Tabs Header - Removed Points Button */}
            <div className="flex border-b border-slate-100 shrink-0 bg-white">
                {renderTabButton('transform', <Settings size={18} />, 'Transform')}
                {renderTabButton('explain', <MessageSquare size={18} />, gameState.isActive ? 'Mission' : 'Tutor')}
            </div>

            {/* Scrollable Content */}
            <div className="flex-1 overflow-y-auto overflow-x-hidden p-4 md:p-6 bg-slate-50/50">
                {activeTab === 'transform' && !gameState.isActive && (
                    <TransformationControls 
                        points={points} 
                        setPoints={setPoints} 
                        params={params} 
                        setParams={setParams}
                        onSimulate={handleSimulate}
                        isLoading={isLoading}
                        practiceMode={practiceMode}
                        setPracticeMode={setPracticeMode}
                    />
                )}

                {activeTab === 'explain' && (
                    <div className="animate-fade-in">
                        <ExplanationPanel 
                            data={aiData} 
                            realtimeText={realtimeText} 
                            gameState={gameState} 
                        />
                    </div>
                )}

                {/* Game Mode Overlay for other tabs */}
                {gameState.isActive && activeTab !== 'explain' && (
                    <div className="h-full flex flex-col items-center justify-center text-center p-4 text-slate-500">
                        <Trophy size={48} className="text-yellow-400 mb-4 opacity-50" />
                        <p>Controls are locked during gameplay.</p>
                        <button onClick={() => setActiveTab('explain')} className="mt-2 text-blue-600 font-bold underline">
                            View Mission
                        </button>
                    </div>
                )}
            </div>

            {/* Bottom Action Bar */}
            {!gameState.isActive && (
                <div className="p-4 border-t border-slate-200 bg-white shrink-0 pb-6 md:pb-4">
                    <button 
                        onClick={handleSimulate}
                        disabled={isLoading}
                        className="w-full py-3 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white rounded-xl font-bold shadow-lg hover:shadow-xl transition-all disabled:opacity-70 disabled:cursor-not-allowed flex justify-center items-center gap-2"
                    >
                        {isLoading ? (
                            <span className="flex items-center gap-2"><span className="animate-spin text-xl">◌</span> Thinking...</span>
                        ) : (
                            <>
                                <Play size={20} fill="currentColor" />
                                <span>Simulate & Explain</span>
                            </>
                        )}
                    </button>
                </div>
            )}
        </div>

      </div>
    </div>
  );
};

export default App;
