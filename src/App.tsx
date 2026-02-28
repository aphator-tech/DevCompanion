import React, { useState, useEffect, useRef } from 'react';
import { Terminal, Shield, Cpu, Activity, ChevronRight, AlertCircle, Info, CheckCircle2, MessageSquare, Send, User } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { createInitialState, addTrace, DevCompanionState } from './devcompanion/state';
import { Router } from './devcompanion/router';
import { StackTraceModule } from './devcompanion/modules/stacktrace';
import { LogModule } from './devcompanion/modules/log';
import { ConfigModule } from './devcompanion/modules/config';
import { AIEngine } from './devcompanion/ai/ai_engine';
import { Formatter } from './devcompanion/utils/formatter';

export default function App() {
  const [input, setInput] = useState('');
  const [state, setState] = useState<DevCompanionState | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [showTrace, setShowTrace] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const [isChatting, setIsChatting] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const chatScrollRef = useRef<HTMLDivElement>(null);

  const handleAnalyze = async () => {
    if (!input.trim()) return;
    
    setIsAnalyzing(true);
    // Simulate a bit of processing time for "feel"
    await new Promise(resolve => setTimeout(resolve, 800));

    const newState = createInitialState(input);
    const router = new Router();
    router.route(newState);

    const type = newState.router_result?.detected_type;
    let module: any = null;

    if (type === 'stacktrace') {
      module = new StackTraceModule();
    } else if (type === 'log') {
      module = new LogModule();
    } else if (type === 'config') {
      module = new ConfigModule();
    }

    if (module) {
      await module.analyze(newState);
      newState.analysis.reproduction_plan = module.generateReproductionPlan(newState);
      newState.analysis.debug_plan = module.generateDebugPlan(newState);
    } else {
      addTrace(newState, "[Main] No suitable module found for input.");
    }

    setState(newState);
    setIsAnalyzing(false);
  };

  const handleChat = async () => {
    if (!chatInput.trim() || !state || isChatting) return;

    const userMsg = chatInput;
    setChatInput('');
    
    // Update state immediately so user message appears
    const aiEngine = new AIEngine();
    state.chat_history.push({ role: 'user', content: userMsg });
    setState({ ...state });
    
    setIsChatting(true);

    // Call the AI engine (it will handle pushing the assistant response)
    await aiEngine.chat(state, userMsg);
    
    setState({ ...state }); // Final update with AI response
    setIsChatting(false);
  };

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [state, isAnalyzing]);

  useEffect(() => {
    if (chatScrollRef.current) {
      chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight;
    }
  }, [state?.chat_history, isChatting]);

  return (
    <div className="min-h-screen bg-[#0A0A0B] text-[#E1E1E3] font-mono selection:bg-emerald-500/30">
      {/* Header */}
      <header className="border-b border-white/5 bg-[#0F0F11]/80 backdrop-blur-md sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/10 flex items-center justify-center border border-emerald-500/20">
              <Terminal className="w-4 h-4 text-emerald-400" />
            </div>
            <div>
              <h1 className="text-sm font-bold tracking-tight text-white uppercase">DevCompanion <span className="text-emerald-500/50 font-normal">v1.0</span></h1>
              <p className="text-[10px] text-zinc-500 uppercase tracking-widest">Deterministic Support Engine</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-zinc-900 border border-white/5">
              <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-[10px] text-zinc-400 uppercase font-medium">System Ready</span>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Input Section */}
        <div className="lg:col-span-5 space-y-6">
          <section className="bg-[#0F0F11] border border-white/5 rounded-2xl overflow-hidden shadow-2xl">
            <div className="px-4 py-3 border-b border-white/5 bg-white/5 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="flex gap-1.5">
                  <div className="w-2.5 h-2.5 rounded-full bg-red-500/20 border border-red-500/30" />
                  <div className="w-2.5 h-2.5 rounded-full bg-amber-500/20 border border-amber-500/30" />
                  <div className="w-2.5 h-2.5 rounded-full bg-emerald-500/20 border border-emerald-500/30" />
                </div>
                <span className="text-[10px] text-zinc-500 uppercase ml-2 font-semibold">Input_Buffer</span>
              </div>
              <button 
                onClick={() => setInput('')}
                className="text-[10px] text-zinc-500 hover:text-white transition-colors"
              >
                CLEAR
              </button>
            </div>
            <div className="p-4">
              <textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Paste stack trace or error log here..."
                className="w-full h-64 bg-transparent border-none resize-none focus:ring-0 text-sm leading-relaxed placeholder:text-zinc-700 font-mono"
              />
              <button
                onClick={handleAnalyze}
                disabled={isAnalyzing || !input.trim()}
                className={`w-full mt-4 py-3 rounded-xl flex items-center justify-center gap-2 transition-all active:scale-[0.98] ${
                  isAnalyzing || !input.trim() 
                    ? 'bg-zinc-800 text-zinc-500 cursor-not-allowed' 
                    : 'bg-emerald-500 text-black font-bold hover:bg-emerald-400 shadow-[0_0_20px_rgba(16,185,129,0.2)]'
                }`}
              >
                {isAnalyzing ? (
                  <>
                    <Activity className="w-4 h-4 animate-spin" />
                    ANALYZING...
                  </>
                ) : (
                  <>
                    <Cpu className="w-4 h-4" />
                    RUN ANALYSIS
                  </>
                )}
              </button>
            </div>
          </section>

          {/* Quick Examples */}
          <section className="space-y-3">
            <h3 className="text-[10px] text-zinc-500 uppercase font-bold tracking-widest px-1">Templates</h3>
            <div className="grid grid-cols-1 gap-2">
              {[
                { label: 'Backend 500 Error', content: 'Error: Internal Server Error\n  at handleRequest (controllers/user.js:45:12)\nHTTP 500\nECONNREFUSED 127.0.0.1:5432' },
                { label: 'App Log (JSON)', content: '{"level": "error", "timestamp": "2024-03-20T10:00:00Z", "message": "Database connection timeout", "service": "api-gateway"}' },
                { label: 'K8s Config (YAML)', content: 'apiVersion: v1\nkind: Service\nmetadata:\n  name: my-service\nspec:\n  selector:\n    app: MyApp\n  ports:\n    - protocol: TCP\n      port: 80\n      targetPort: 9376' },
                { label: 'Frontend CORS Issue', content: 'Access to fetch at "https://api.example.com" from origin "http://localhost:3000" has been blocked by CORS policy.' },
                { label: 'Auth 401 Unauthorized', content: 'Error: Unauthorized\n  at checkAuth (middleware/auth.ts:22:5)\nHTTP 401' }
              ].map((template) => (
                <button
                  key={template.label}
                  onClick={() => setInput(template.content)}
                  className="p-3 rounded-xl bg-[#0F0F11] border border-white/5 text-left hover:border-emerald-500/30 transition-all group"
                >
                  <div className="text-[11px] text-zinc-400 group-hover:text-emerald-400 transition-colors">{template.label}</div>
                </button>
              ))}
            </div>
          </section>
        </div>

        {/* Output Section */}
        <div className="lg:col-span-7">
          <AnimatePresence mode="wait">
            {!state ? (
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="h-full min-h-[400px] border border-dashed border-white/10 rounded-2xl flex flex-col items-center justify-center text-center p-12"
              >
                <div className="w-16 h-16 rounded-2xl bg-white/5 flex items-center justify-center mb-6">
                  <Shield className="w-8 h-8 text-zinc-700" />
                </div>
                <h2 className="text-zinc-400 font-medium mb-2">Awaiting Input</h2>
                <p className="text-zinc-600 text-xs max-w-xs leading-relaxed">
                  Paste a stack trace or select a template to begin deterministic analysis.
                </p>
              </motion.div>
            ) : (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-6"
              >
                {/* Result Card */}
                <div className="bg-[#0F0F11] border border-white/5 rounded-2xl overflow-hidden shadow-2xl">
                  <div className="px-4 py-3 border-b border-white/5 bg-white/5 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                      <span className="text-[10px] text-zinc-500 uppercase font-semibold">Analysis_Report</span>
                    </div>
                    <div className="text-[10px] text-zinc-500">
                      CONFIDENCE: <span className="text-emerald-500 font-bold">{(state.confidence * 100).toFixed(1)}%</span>
                    </div>
                  </div>
                  
                  <div className="p-6 space-y-8">
                    {/* Prediction Header */}
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="text-[10px] text-zinc-500 uppercase mb-1">Predicted Layer</div>
                        <div className="text-3xl font-bold text-white tracking-tight">
                          {state.final_prediction}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-[10px] text-zinc-500 uppercase mb-1">Status</div>
                        <div className="px-2 py-1 rounded bg-emerald-500/10 text-emerald-400 text-[10px] font-bold border border-emerald-500/20">
                          DETERMINISTIC_MATCH
                        </div>
                      </div>
                    </div>

                    {/* Breakdown */}
                    <div>
                      <div className="text-[10px] text-zinc-500 uppercase mb-4 flex items-center gap-2">
                        <Activity className="w-3 h-3" />
                        Layer Probability Breakdown
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {Object.entries(state.analysis.layer_scores).map(([layer, score]: [string, any]) => (
                          <div key={layer} className="space-y-1.5">
                            <div className="flex justify-between text-[10px] uppercase">
                              <span className="text-zinc-400">{layer}</span>
                              <span className="text-zinc-500">{score}%</span>
                            </div>
                            <div className="h-1 bg-white/5 rounded-full overflow-hidden">
                              <motion.div 
                                initial={{ width: 0 }}
                                animate={{ width: `${score}%` }}
                                className={`h-full ${score > 50 ? 'bg-emerald-500' : 'bg-zinc-600'}`}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Plans */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="space-y-4">
                        <div className="text-[10px] text-zinc-500 uppercase flex items-center gap-2">
                          <ChevronRight className="w-3 h-3 text-emerald-500" />
                          Reproduction Plan
                        </div>
                        <ul className="space-y-3">
                          {state.analysis.reproduction_plan.map((step: string, i: number) => (
                            <li key={i} className="text-xs text-zinc-400 flex gap-3 leading-relaxed">
                              <span className="text-emerald-500/50 font-bold">{i + 1}.</span>
                              {step}
                            </li>
                          ))}
                        </ul>
                      </div>
                      <div className="space-y-4">
                        <div className="text-[10px] text-zinc-500 uppercase flex items-center gap-2">
                          <ChevronRight className="w-3 h-3 text-emerald-500" />
                          Debug Plan
                        </div>
                        <ul className="space-y-3">
                          {state.analysis.debug_plan.map((step: string, i: number) => (
                            <li key={i} className="text-xs text-zinc-400 flex gap-3 leading-relaxed">
                              <span className="text-emerald-500/50 font-bold">{i + 1}.</span>
                              {step}
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Execution Trace */}
                <div className="bg-[#0F0F11] border border-white/5 rounded-2xl overflow-hidden">
                  <button 
                    onClick={() => setShowTrace(!showTrace)}
                    className="w-full px-4 py-3 flex items-center justify-between hover:bg-white/5 transition-colors"
                  >
                    <div className="flex items-center gap-2">
                      <Info className="w-3.5 h-3.5 text-zinc-500" />
                      <span className="text-[10px] text-zinc-500 uppercase font-semibold">Execution_Trace</span>
                    </div>
                    <ChevronRight className={`w-3.5 h-3.5 text-zinc-500 transition-transform ${showTrace ? 'rotate-90' : ''}`} />
                  </button>
                  <AnimatePresence>
                    {showTrace && (
                      <motion.div
                        initial={{ height: 0 }}
                        animate={{ height: 'auto' }}
                        exit={{ height: 0 }}
                        className="overflow-hidden"
                      >
                        <div className="p-4 bg-black/50 border-t border-white/5 font-mono text-[11px] space-y-1 text-zinc-500">
                          {state.execution_trace.map((line, i) => (
                            <div key={i} className="flex gap-3">
                              <span className="text-zinc-800 select-none">[{i.toString().padStart(2, '0')}]</span>
                              <span className={line.includes('[Scoring]') ? 'text-emerald-500/70' : ''}>{line}</span>
                            </div>
                          ))}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* Chat Section */}
                <div className="bg-[#0F0F11] border border-white/5 rounded-2xl overflow-hidden shadow-2xl flex flex-col h-[500px]">
                  <div className="px-4 py-3 border-b border-white/5 bg-white/5 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <MessageSquare className="w-3.5 h-3.5 text-emerald-500" />
                      <span className="text-[10px] text-zinc-500 uppercase font-semibold">DevCompanion_Chat</span>
                    </div>
                    <div className="text-[10px] text-zinc-500 uppercase">
                      Buddy Mode: <span className="text-emerald-500 font-bold italic">Active</span>
                    </div>
                  </div>

                  <div 
                    ref={chatScrollRef}
                    className="flex-1 overflow-y-auto p-4 space-y-4 scrollbar-thin scrollbar-thumb-white/10"
                  >
                    {state.chat_history.length === 0 && (
                      <div className="h-full flex flex-col items-center justify-center text-center opacity-50">
                        <div className="w-12 h-12 rounded-full bg-white/5 flex items-center justify-center mb-4">
                          <MessageSquare className="w-6 h-6 text-zinc-600" />
                        </div>
                        <p className="text-xs text-zinc-500 max-w-[200px]">
                          Ask me anything about this issue. I can help you with specific code or commands.
                        </p>
                      </div>
                    )}
                    {state.chat_history.map((msg, i) => (
                      <div 
                        key={i} 
                        className={`flex gap-3 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}
                      >
                        <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border ${
                          msg.role === 'user' 
                            ? 'bg-zinc-800 border-white/10' 
                            : 'bg-emerald-500/10 border-emerald-500/20'
                        }`}>
                          {msg.role === 'user' ? <User className="w-4 h-4 text-zinc-400" /> : <Terminal className="w-4 h-4 text-emerald-400" />}
                        </div>
                        <div className={`max-w-[80%] p-3 rounded-2xl text-xs leading-relaxed ${
                          msg.role === 'user'
                            ? 'bg-zinc-800/50 text-zinc-300 rounded-tr-none'
                            : 'bg-white/5 text-zinc-300 rounded-tl-none border border-white/5'
                        }`}>
                          <div className="whitespace-pre-wrap">{msg.content}</div>
                        </div>
                      </div>
                    ))}
                    {isChatting && (
                      <div className="flex gap-3">
                        <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center shrink-0">
                          <Terminal className="w-4 h-4 text-emerald-400 animate-pulse" />
                        </div>
                        <div className="bg-white/5 border border-white/5 p-3 rounded-2xl rounded-tl-none">
                          <div className="flex gap-1">
                            <div className="w-1 h-1 rounded-full bg-emerald-500 animate-bounce" style={{ animationDelay: '0ms' }} />
                            <div className="w-1 h-1 rounded-full bg-emerald-500 animate-bounce" style={{ animationDelay: '150ms' }} />
                            <div className="w-1 h-1 rounded-full bg-emerald-500 animate-bounce" style={{ animationDelay: '300ms' }} />
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="p-4 border-t border-white/5 bg-black/20">
                    <form 
                      onSubmit={(e) => { e.preventDefault(); handleChat(); }}
                      className="relative"
                    >
                      <input
                        type="text"
                        value={chatInput}
                        onChange={(e) => setChatInput(e.target.value)}
                        placeholder="Ask DevCompanion..."
                        className="w-full bg-white/5 border border-white/10 rounded-xl py-3 pl-4 pr-12 text-xs focus:ring-1 focus:ring-emerald-500/50 focus:border-emerald-500/50 outline-none transition-all"
                      />
                      <button
                        type="submit"
                        disabled={!chatInput.trim() || isChatting}
                        className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg bg-emerald-500 flex items-center justify-center text-black hover:bg-emerald-400 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                      >
                        <Send className="w-4 h-4" />
                      </button>
                    </form>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </main>

      {/* Footer */}
      <footer className="max-w-6xl mx-auto px-6 py-12 border-t border-white/5 text-center space-y-4">
        <p className="text-[10px] text-zinc-600 uppercase tracking-[0.2em]">
          DevCompanion &copy; 2024 &bull; Deterministic Logic First &bull; AI Enhanced Second
        </p>
        <p className="text-[11px] text-zinc-500 font-medium">
          Developed by <span className="text-emerald-500">Aphator</span>
        </p>
      </footer>
    </div>
  );
}
