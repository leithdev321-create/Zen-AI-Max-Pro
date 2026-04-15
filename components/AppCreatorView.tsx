
import React, { useState, useEffect } from 'react';
import { Save, Trash2, Maximize2, Minimize2, X, Cpu, Play, Code, Eye, Sparkles, Download, Copy, Check, RefreshCw } from 'lucide-react';

interface AppCreatorViewProps {
    content: string;
    onUpdate: (content: string) => void;
    onClose: () => void;
    accentColor: string;
    language: string;
    onGenerate: (prompt: string) => Promise<void>;
    onEdit: (prompt: string) => Promise<void>;
    isGenerating: boolean;
}

const AppCreatorView: React.FC<AppCreatorViewProps> = ({ 
    content, onUpdate, onClose, accentColor, language, onGenerate, onEdit, isGenerating 
}) => {
    const [localContent, setLocalContent] = useState(content);
    const [isMaximized, setIsMaximized] = useState(false);
    const [copied, setCopied] = useState(false);
    const [activeTab, setActiveTab] = useState<'code' | 'preview'>('code');
    const [prompt, setPrompt] = useState('');

    useEffect(() => {
        setLocalContent(content);
    }, [content]);

    const handleSave = () => {
        onUpdate(localContent);
    };

    const handleCopy = () => {
        navigator.clipboard.writeText(localContent);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    const handleDownload = () => {
        const blob = new Blob([localContent], { type: 'text/html' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'zen_app.html';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    };

    const handleAction = async () => {
        if (!prompt.trim() || isGenerating) return;
        if (localContent) {
            await onEdit(prompt);
        } else {
            await onGenerate(prompt);
        }
        setPrompt('');
        setActiveTab('preview');
    };

    return (
        <div className={`flex flex-col bg-white/80 dark:bg-dark-sidebar/80 backdrop-blur-3xl border-l border-light-border/20 dark:border-dark-border/20 transition-all duration-500 ease-in-out ${isMaximized ? 'fixed inset-0 z-[100] w-full' : 'w-full md:w-1/2 lg:w-3/5'}`}>
            {/* Header */}
            <div className="h-16 flex items-center justify-between px-6 border-b border-light-border/20 dark:border-dark-border/20 shrink-0">
                <div className="flex items-center gap-3">
                    <div className="p-2.5 rounded-xl shadow-lg shadow-purple-500/20" style={{ backgroundColor: `${accentColor}15`, color: accentColor }}>
                        <Cpu size={20} />
                    </div>
                    <div className="flex flex-col">
                        <span className="font-bold text-sm tracking-tight">App Creator</span>
                        <span className="text-[10px] text-light-secondary dark:text-dark-secondary font-bold uppercase tracking-widest opacity-70">Zen 3.1 Pro Engine</span>
                    </div>
                </div>
                
                <div className="flex items-center gap-2">
                    <div className="flex bg-light-hover/50 dark:bg-dark-hover/50 p-1 rounded-xl border border-light-border/10 dark:border-dark-border/10 mr-4">
                        <button 
                            onClick={() => setActiveTab('code')}
                            className={`flex items-center gap-2 px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${activeTab === 'code' ? 'bg-white dark:bg-dark-sidebar shadow-sm text-light-text dark:text-dark-text' : 'text-light-secondary dark:text-dark-secondary hover:text-light-text dark:hover:text-dark-text'}`}
                        >
                            <Code size={14} /> Code
                        </button>
                        <button 
                            onClick={() => setActiveTab('preview')}
                            className={`flex items-center gap-2 px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${activeTab === 'preview' ? 'bg-white dark:bg-dark-sidebar shadow-sm text-light-text dark:text-dark-text' : 'text-light-secondary dark:text-dark-secondary hover:text-light-text dark:hover:text-dark-text'}`}
                        >
                            <Eye size={14} /> Preview
                        </button>
                    </div>

                    <div className="flex items-center gap-1">
                        <button onClick={handleCopy} className="p-2.5 hover:bg-light-hover dark:hover:bg-dark-hover rounded-xl text-light-secondary dark:text-dark-secondary transition-all" title="Copy">
                            {copied ? <Check size={18} className="text-green-500" /> : <Copy size={18} />}
                        </button>
                        <button onClick={handleDownload} className="p-2.5 hover:bg-light-hover dark:hover:bg-dark-hover rounded-xl text-light-secondary dark:text-dark-secondary transition-all" title="Download">
                            <Download size={18} />
                        </button>
                        <button onClick={() => setIsMaximized(!isMaximized)} className="p-2.5 hover:bg-light-hover dark:hover:bg-dark-hover rounded-xl text-light-secondary dark:text-dark-secondary transition-all">
                            {isMaximized ? <Minimize2 size={18} /> : <Maximize2 size={18} />}
                        </button>
                        <button onClick={onClose} className="p-2.5 hover:bg-red-500/10 text-red-500 rounded-xl transition-all">
                            <X size={18} />
                        </button>
                    </div>
                </div>
            </div>

            {/* Main Content Area */}
            <div className="flex-1 overflow-hidden flex flex-col relative">
                {activeTab === 'code' ? (
                    <div className="flex-1 p-6 flex flex-col">
                        <textarea
                            value={localContent}
                            onChange={(e) => {
                                setLocalContent(e.target.value);
                                onUpdate(e.target.value);
                            }}
                            placeholder="Your app code will appear here..."
                            className="w-full h-full bg-transparent resize-none focus:outline-none text-[14px] leading-relaxed custom-scroll font-mono p-4 rounded-2xl border border-light-border/10 dark:border-dark-border/10 bg-light-hover/20 dark:bg-dark-hover/20"
                            spellCheck={false}
                        />
                    </div>
                ) : (
                    <div className="flex-1 bg-white dark:bg-black relative overflow-hidden">
                        {localContent ? (
                            <iframe
                                srcDoc={localContent}
                                title="App Preview"
                                className="w-full h-full border-none"
                                sandbox="allow-scripts allow-forms allow-popups allow-modals"
                            />
                        ) : (
                            <div className="w-full h-full flex flex-col items-center justify-center text-light-secondary dark:text-dark-secondary gap-4">
                                <div className="p-6 rounded-full bg-light-hover dark:bg-dark-hover animate-pulse">
                                    <Cpu size={48} className="opacity-20" />
                                </div>
                                <p className="text-sm font-medium">No app generated yet. Use the prompt below to build one.</p>
                            </div>
                        )}
                        
                        {isGenerating && (
                            <div className="absolute inset-0 bg-black/40 backdrop-blur-sm flex flex-col items-center justify-center z-50">
                                <div className="relative">
                                    <div className="w-16 h-16 border-4 border-purple-500/20 border-t-purple-500 rounded-full animate-spin" />
                                    <Sparkles className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-purple-500 animate-pulse" size={24} />
                                </div>
                                <span className="mt-4 text-white font-bold tracking-widest text-xs uppercase animate-pulse">Zen 3.1 Pro is building...</span>
                            </div>
                        )}
                    </div>
                )}
            </div>

            {/* Footer / Prompt Area */}
            <div className="p-6 border-t border-light-border dark:border-dark-border bg-light-main/30 dark:bg-dark-main/30 backdrop-blur-md">
                <div className="flex flex-col gap-3">
                    <div className="flex items-center gap-2 text-[10px] font-bold text-light-secondary dark:text-dark-secondary uppercase tracking-widest mb-1">
                        <Sparkles size={12} className="text-purple-500" /> 
                        <span>{localContent ? 'How should I modify this app?' : 'What should I build for you?'}</span>
                    </div>
                    <div className="relative group">
                        <textarea
                            value={prompt}
                            onChange={(e) => setPrompt(e.target.value)}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter' && !e.shiftKey) {
                                    e.preventDefault();
                                    handleAction();
                                }
                            }}
                            placeholder={localContent ? "e.g., Change the theme to dark and add a reset button..." : "e.g., Create a sleek weather dashboard with glassmorphism..."}
                            className="w-full bg-light-hover dark:bg-dark-hover border border-light-border/20 dark:border-dark-border/20 rounded-2xl px-5 py-4 pr-14 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/50 transition-all min-h-[80px] max-h-[200px] resize-none"
                        />
                        <button 
                            onClick={handleAction}
                            disabled={!prompt.trim() || isGenerating}
                            className={`absolute right-3 bottom-3 p-3 rounded-xl transition-all shadow-lg ${!prompt.trim() || isGenerating ? 'bg-gray-400/20 text-gray-400 cursor-not-allowed' : 'bg-purple-600 text-white hover:scale-105 active:scale-95 shadow-purple-500/20'}`}
                        >
                            {isGenerating ? <RefreshCw size={20} className="animate-spin" /> : (localContent ? <Sparkles size={20} /> : <Play size={20} fill="currentColor" />)}
                        </button>
                    </div>
                    <div className="flex justify-between items-center mt-1">
                        <div className="flex gap-2">
                             <div className="px-2 py-1 rounded-md bg-blue-500/10 text-blue-500 text-[10px] font-bold uppercase tracking-tighter">HTML5</div>
                             <div className="px-2 py-1 rounded-md bg-pink-500/10 text-pink-500 text-[10px] font-bold uppercase tracking-tighter">Tailwind CSS</div>
                             <div className="px-2 py-1 rounded-md bg-yellow-500/10 text-yellow-500 text-[10px] font-bold uppercase tracking-tighter">JS ES6</div>
                        </div>
                        <button 
                            onClick={handleSave}
                            className="px-5 py-2 rounded-xl text-xs font-bold text-white transition-all hover:opacity-90 flex items-center gap-2 shadow-lg shadow-black/10"
                            style={{ backgroundColor: accentColor }}
                        >
                            <Save size={14} /> Save App
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default AppCreatorView;
