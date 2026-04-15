
import React, { useRef, useState, useEffect } from 'react';
import { Paperclip, X, ArrowUp, Globe, SquarePen, FolderOpen, MoreHorizontal, Command, Zap, FileText, FileCode, FileType, Loader2, Sparkles, Mic, MicOff, Search, ShieldCheck, Cpu, ChevronDown, Check, AlertTriangle } from 'lucide-react';
import * as LucideIcons from 'lucide-react';
import { TOOLS } from '../constants';
import mammoth from 'mammoth';
import { transcribeAudio } from '../services/geminiService';
import { getTranslation } from '../translations';
import { motion, AnimatePresence } from 'motion/react';

interface InputAreaProps {
    onSend: (text: string, attachments: any[], activeTools: string[]) => void;
    onToolSelect: (toolId: string) => void;
    onImprovePrompt?: (text: string) => Promise<string>;
    isLoading: boolean;
    accentColor: string;
    language: string;
    blockedFeatures?: { [key: string]: boolean };
    isWebSearchEnabled: boolean;
    onToggleWebSearch: () => void;
    selectedModel: { id: string, label: string };
    onModelSelect: (model: { id: string, label: string }) => void;
    pinnedTools?: string[];
    onPinTool?: (id: string) => void;
    apiKey: string;
    isMobile?: boolean;
    isTablet?: boolean;
}

const InputArea: React.FC<InputAreaProps> = ({ 
    onSend, 
    onToolSelect, 
    onImprovePrompt, 
    isLoading, 
    accentColor, 
    language, 
    blockedFeatures,
    isWebSearchEnabled,
    onToggleWebSearch,
    selectedModel,
    onModelSelect,
    pinnedTools = [],
    onPinTool,
    apiKey,
    isMobile,
    isTablet
}) => {
    const [text, setText] = useState('');
    const [attachments, setAttachments] = useState<any[]>([]);
    const [activeTools, setActiveTools] = useState<string[]>([]);
    const [showTools, setShowTools] = useState(false);
    const [isModelMenuOpen, setIsModelMenuOpen] = useState(false);
    const [toolSearch, setToolSearch] = useState('');
    const [isProcessingFile, setIsProcessingFile] = useState(false);
    const [isListening, setIsListening] = useState(false);
    const [isTranscribing, setIsTranscribing] = useState(false);
    const [isImproving, setIsImproving] = useState(false);
    const [micError, setMicError] = useState<string | null>(null);

    const t = (key: any) => getTranslation(language, key);

    const handleImprove = async () => {
        if (!text.trim() || !onImprovePrompt || isImproving) return;
        setIsImproving(true);
        try {
            const improved = await onImprovePrompt(text);
            setText(improved);
        } catch (e) {
            console.error(e);
        } finally {
            setIsImproving(false);
        }
    };

    const fileInputRef = useRef<HTMLInputElement>(null);
    const textareaRef = useRef<HTMLTextAreaElement>(null);
    const mediaRecorderRef = useRef<MediaRecorder | null>(null);
    const audioChunksRef = useRef<Blob[]>([]);

    const toggleListening = async () => {
        if (isListening) {
            mediaRecorderRef.current?.stop();
            setIsListening(false);
        } else {
            try {
                // Basic check for API support
                if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
                    alert("Your browser does not support microphone access in this context. If you are in a private/incognito window, please try a normal window.");
                    return;
                }

                // Check if permissions API is available to provide better feedback
                if (navigator.permissions && (navigator.permissions as any).query) {
                    try {
                        const result = await navigator.permissions.query({ name: 'microphone' as any });
                        console.log("Microphone permission state:", result.state);
                        if (result.state === 'denied') {
                            alert("Microphone access is explicitly BLOCKED by your browser. \n\nTo fix this:\n1. Click the LOCK icon in the address bar.\n2. Set Microphone to 'Allow'.\n3. REFRESH the page.\n\nIf you already did this, try opening the app in a NEW TAB using the icon in the top right.");
                            return;
                        }
                    } catch (e) {
                        console.log("Permission query not supported for microphone");
                    }
                }

                // Request stream with explicit constraints
                const stream = await navigator.mediaDevices.getUserMedia({ 
                    audio: {
                        echoCancellation: true,
                        noiseSuppression: true,
                        autoGainControl: true
                    },
                    video: false 
                });
                
                // Try to find a supported mime type
                const mimeType = MediaRecorder.isTypeSupported('audio/webm') 
                    ? 'audio/webm' 
                    : MediaRecorder.isTypeSupported('audio/mp4') 
                        ? 'audio/mp4' 
                        : '';
                
                const options = mimeType ? { mimeType } : {};
                const mediaRecorder = new MediaRecorder(stream, options);
                mediaRecorderRef.current = mediaRecorder;
                audioChunksRef.current = [];

                mediaRecorder.ondataavailable = (event) => {
                    if (event.data.size > 0) {
                        audioChunksRef.current.push(event.data);
                    }
                };

                mediaRecorder.onstop = async () => {
                    const finalMimeType = mediaRecorder.mimeType || 'audio/webm';
                    const audioBlob = new Blob(audioChunksRef.current, { type: finalMimeType });
                    const reader = new FileReader();
                    reader.readAsDataURL(audioBlob);
                    reader.onloadend = async () => {
                        const base64data = (reader.result as string).split(',')[1];
                        setIsTranscribing(true);
                        try {
                            const transcription = await transcribeAudio(base64data, finalMimeType, apiKey);
                            if (transcription) {
                                setText(prev => prev + (prev.endsWith(' ') || prev === '' ? '' : ' ') + transcription + ' ');
                            }
                        } catch (err) {
                            console.error("Transcription error in InputArea:", err);
                        } finally {
                            setIsTranscribing(false);
                        }
                    };
                    
                    // Stop all tracks to release microphone
                    stream.getTracks().forEach(track => track.stop());
                };

                mediaRecorder.start();
                setIsListening(true);
            } catch (error: any) {
                console.error("Error accessing microphone:", error);
                let msg = "Could not access microphone.";
                
                if (error.name === 'NotAllowedError' || error.message?.includes('denied') || error.name === 'PermissionDeniedError') {
                    msg = "Microphone access is still being denied by the browser. This is common in the preview window.";
                } else if (error.name === 'NotFoundError' || error.name === 'DevicesNotFoundError') {
                    msg = "No microphone found. Please check your hardware.";
                } else if (error.name === 'NotReadableError' || error.name === 'TrackStartError') {
                    msg = "Microphone is busy. Another app might be using it.";
                } else {
                    msg += ` (${error.name})`;
                }
                
                setMicError(msg);
                // Auto-clear after 10 seconds
                setTimeout(() => setMicError(null), 10000);
            }
        }
    };

    // Sync activeTools with global mode buttons
    const toggleTool = (tool: string) => {
        setActiveTools(prev => prev.includes(tool) 
            ? prev.filter(t => t !== tool) 
            : [...prev, tool]
        );
    };

    const handleSend = () => {
        if ((!text.trim() && attachments.length === 0) || isLoading || isProcessingFile) return;
        onSend(text, attachments, activeTools);
        setText('');
        setAttachments([]);
    };

    const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
        if (!e.target.files?.length) return;
        setIsProcessingFile(true);
        const files = Array.from(e.target.files) as File[];
        for (const file of files) {
            const reader = new FileReader();
            reader.onload = (ev) => {
                const base64 = (ev.target?.result as string).split(',')[1];
                setAttachments(prev => [...prev, { name: file.name, type: file.type, data: base64 }]);
            };
            reader.readAsDataURL(file);
        }
        setIsProcessingFile(false);
        if (fileInputRef.current) fileInputRef.current.value = '';
    };

    return (
        <div className="w-full relative max-w-4xl mx-auto px-1 md:px-0">
            {/* Tools Menu Popover */}
            {showTools && (
                <div className={`absolute bottom-full left-0 right-0 mb-4 bg-white dark:bg-dark-sidebar border border-light-border dark:border-dark-border rounded-3xl shadow-2xl p-4 md:p-6 z-50 animate-slide-up max-h-[60vh] md:max-h-[500px] overflow-y-auto custom-scroll`}>
                    <div className="flex items-center justify-between mb-4 md:mb-6 sticky top-0 bg-white dark:bg-dark-sidebar z-10 py-2 border-b border-light-border/10 dark:border-dark-border/10">
                        <div className="flex items-center gap-2 md:gap-3">
                            <div className="p-1.5 md:p-2 rounded-xl bg-purple-500/10 text-purple-500">
                                <Zap size={16} className="md:w-[18px] md:h-[18px]" />
                            </div>
                            <span className="text-xs md:text-sm font-bold tracking-tight">Power Tools</span>
                        </div>
                        <div className="flex items-center gap-2 md:gap-3">
                            <div className="relative hidden sm:block">
                                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-light-secondary dark:text-dark-secondary" />
                                <input 
                                    value={toolSearch}
                                    onChange={(e) => setToolSearch(e.target.value)}
                                    placeholder="Search..."
                                    className="bg-light-hover/50 dark:bg-dark-hover/50 px-3 py-1.5 pl-9 rounded-xl text-[11px] border border-transparent focus:border-purple-500/30 outline-none w-32 md:w-48 transition-all"
                                />
                            </div>
                            <button onClick={() => setShowTools(false)} className="p-2 hover:bg-light-hover dark:hover:bg-dark-hover rounded-xl transition-all"><X size={18} /></button>
                        </div>
                    </div>
                    <div className="space-y-6 md:space-y-8">
                        {Object.entries(
                            TOOLS.filter(t => 
                                !t.isExperimentalOnly &&
                                (t.name.toLowerCase().includes(toolSearch.toLowerCase()) || 
                                t.description.toLowerCase().includes(toolSearch.toLowerCase()))
                            ).reduce((acc, tool) => {
                                const cat = tool.category || 'Other';
                                if (!acc[cat]) acc[cat] = [];
                                acc[cat].push(tool);
                                return acc;
                            }, {} as Record<string, typeof TOOLS>)
                        ).map(([category, tools]) => (
                            <div key={category}>
                                <div className="flex items-center gap-3 mb-4">
                                    <span className="text-[10px] font-bold text-light-secondary dark:text-dark-secondary uppercase tracking-widest">{category}</span>
                                    <div className="h-[1px] flex-1 bg-light-border/10 dark:border-dark-border/10"></div>
                                </div>
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                                    {tools.map(tool => {
                                        const isActive = activeTools.includes(tool.id);
                                        return (
                                            <div
                                                key={tool.id}
                                                role="button"
                                                tabIndex={0}
                                                onClick={() => { 
                                                    if (tool.clientAction) {
                                                        onToolSelect(tool.id); 
                                                        setShowTools(false); 
                                                    } else {
                                                        toggleTool(tool.id);
                                                    }
                                                }}
                                                onKeyDown={(e) => {
                                                    if (e.key === 'Enter' || e.key === ' ') {
                                                        e.preventDefault();
                                                        if (tool.clientAction) {
                                                            onToolSelect(tool.id); 
                                                            setShowTools(false); 
                                                        } else {
                                                            toggleTool(tool.id);
                                                        }
                                                    }
                                                }}
                                                className={`flex flex-col items-start p-4 rounded-2xl border transition-all text-left group cursor-pointer ${isActive ? 'bg-purple-500/10 border-purple-500/30' : 'bg-light-hover/30 dark:bg-dark-hover/30 border-transparent hover:border-light-border/20 dark:hover:border-dark-border/20 hover:bg-light-hover/50 dark:hover:bg-dark-hover/50'}`}
                                            >
                                                <div className="flex items-center gap-3 mb-2 w-full">
                                                    <div className={`p-2 rounded-xl ${isActive ? 'bg-purple-500 text-white' : 'bg-light-hover dark:bg-dark-hover group-hover:bg-white dark:group-hover:bg-dark-main'} transition-all shadow-sm`}>
                                                        <DynamicIcon name={tool.icon} size={16} />
                                                    </div>
                                                    <span className={`text-xs font-bold ${isActive ? 'text-purple-500' : ''}`}>{tool.name}</span>
                                                    {onPinTool && (
                                                        <button 
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                onPinTool(tool.id);
                                                            }}
                                                            className={`ml-auto p-1.5 rounded-lg transition-colors ${pinnedTools.includes(tool.id) ? 'text-purple-500 bg-purple-500/10' : 'text-light-secondary dark:text-dark-secondary hover:bg-light-hover dark:hover:bg-dark-hover opacity-0 group-hover:opacity-100'}`}
                                                        >
                                                            <LucideIcons.Pin size={12} className={pinnedTools.includes(tool.id) ? 'fill-current' : ''} />
                                                        </button>
                                                    )}
                                                </div>
                                                <p className="text-[10px] text-light-secondary dark:text-dark-secondary line-clamp-2 leading-relaxed opacity-70">{tool.description}</p>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Mic Error Alert */}
            <AnimatePresence>
                {micError && (
                    <motion.div 
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 10 }}
                        className="absolute bottom-full mb-3 left-0 right-0 bg-white dark:bg-[#1a1a1a] border border-red-500/30 rounded-2xl p-4 shadow-2xl z-[100] flex items-center justify-between gap-4"
                    >
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-full bg-red-500/10 flex items-center justify-center text-red-500 shrink-0">
                                <LucideIcons.AlertTriangle size={20} />
                            </div>
                            <div>
                                <div className="text-sm font-bold text-red-600 dark:text-red-400">Microphone Issue</div>
                                <div className="text-xs text-light-secondary dark:text-dark-secondary leading-relaxed">{micError}</div>
                            </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                            <button 
                                onClick={() => window.open(window.location.href, '_blank')}
                                className="px-3 py-2 bg-red-500 text-white rounded-xl text-xs font-bold hover:bg-red-600 transition-all shadow-lg shadow-red-500/20 active:scale-95"
                            >
                                Open in New Tab
                            </button>
                            <button 
                                onClick={() => setMicError(null)}
                                className="p-2 hover:bg-light-hover dark:hover:bg-white/5 rounded-full transition-colors"
                            >
                                <X size={18} />
                            </button>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            <div className={`bg-light-hover/50 dark:bg-dark-hover/50 ${text.includes('\n') || text.length > 50 || attachments.length > 0 ? 'rounded-3xl' : 'rounded-full'} p-1.5 md:p-2 shadow-sm transition-all focus-within:bg-white dark:focus-within:bg-dark-input focus-within:ring-1 focus-within:ring-purple-500/20 focus-within:shadow-lg`}>
                {pinnedTools.length > 0 && (
                    <div className="flex flex-wrap gap-1 md:gap-1.5 px-2 md:px-3 py-1.5 md:py-2 border-b border-light-border/5 dark:border-dark-border/5 mx-1 md:mx-2 mb-1">
                        {pinnedTools.map(toolId => {
                            const tool = TOOLS.find(t => t.id === toolId);
                            if (!tool) return null;
                            const isActive = activeTools.includes(toolId);
                            return (
                                <button
                                    key={toolId}
                                    onClick={() => toggleTool(toolId)}
                                    className={`flex items-center gap-1 md:gap-1.5 px-2 md:px-2.5 py-1 md:py-1.5 rounded-full text-[10px] md:text-[11px] font-bold transition-all border ${
                                        isActive 
                                            ? 'bg-purple-500 text-white border-purple-500 shadow-sm' 
                                            : 'bg-light-hover dark:bg-dark-hover text-light-secondary dark:text-dark-secondary border-transparent hover:border-purple-500/30'
                                    }`}
                                >
                                    <DynamicIcon name={tool.icon} size={isMobile ? 10 : 12} />
                                    {tool.name}
                                </button>
                            );
                        })}
                    </div>
                )}
                {attachments.length > 0 && (
                    <div className="flex gap-2 p-2 md:p-3 overflow-x-auto border-b border-light-border/5 dark:border-dark-border/5 mx-1 md:mx-2 mb-1">
                        {attachments.map((att, i) => (
                            <div key={i} className="relative w-12 h-12 md:w-16 md:h-16 bg-light-hover dark:bg-dark-hover rounded-lg md:rounded-xl overflow-hidden border border-light-border/10 dark:border-dark-border/10 group shrink-0">
                                {att.type.startsWith('image/') ? <img src={att.data ? `data:${att.type};base64,${att.data}` : null} className="w-full h-full object-cover" referrerPolicy="no-referrer" /> : <div className="flex items-center justify-center h-full text-[8px] md:text-[9px] text-center p-1 md:p-2 font-mono text-light-secondary dark:text-dark-secondary break-all">{att.name.slice(0, 8)}...</div>}
                                <button onClick={() => setAttachments(prev => prev.filter((_, idx) => idx !== i))} className="absolute top-0.5 right-0.5 bg-black/60 text-white p-1 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-500"><X size={10} /></button>
                            </div>
                        ))}
                    </div>
                )}

                <div className="flex items-end px-1 md:px-2 py-0.5 md:py-1 gap-0.5 md:gap-2">
                    <div className="flex items-center gap-0 md:gap-0.5 mb-0.5">
                        <button 
                            onClick={() => setShowTools(!showTools)}
                            className={`${isMobile ? 'p-1.5' : 'p-2.5'} rounded-full transition-all ${showTools ? 'text-white' : 'text-light-secondary dark:text-dark-secondary hover:bg-light-hover dark:hover:bg-dark-hover'}`}
                            style={showTools ? { backgroundColor: accentColor } : {}}
                            title="Tools"
                        >
                            <Zap size={isMobile ? 16 : 20} />
                        </button>
                        <button 
                            data-tool="attach"
                            onClick={() => fileInputRef.current?.click()} 
                            className={`${isMobile ? 'p-1.5' : 'p-2.5'} text-light-secondary dark:text-dark-secondary hover:bg-light-hover dark:hover:bg-dark-hover rounded-full transition-all`} 
                            title="Upload"
                        >
                            <Paperclip size={isMobile ? 16 : 20} />
                        </button>
                        <input 
                            type="file" 
                            ref={fileInputRef} 
                            onChange={handleFileSelect} 
                            className="hidden" 
                            multiple 
                        />

                        <div className="relative">
                            <button 
                                onClick={() => setIsModelMenuOpen(!isModelMenuOpen)}
                                className={`${isMobile ? 'p-1.5' : 'p-2.5'} rounded-full transition-all flex items-center justify-center ${isModelMenuOpen ? 'text-white' : 'text-light-secondary dark:text-dark-secondary hover:bg-light-hover dark:hover:bg-dark-hover'}`}
                                style={isModelMenuOpen ? { backgroundColor: accentColor } : {}}
                                title="Select Model"
                            >
                                <Cpu size={isMobile ? 16 : 20} />
                            </button>
                            {isModelMenuOpen && (
                                <div className={`absolute bottom-full left-0 mb-4 ${isMobile ? 'w-44' : 'w-56'} bg-white dark:bg-[#1a1a1a] border border-light-border dark:border-dark-border rounded-2xl shadow-2xl z-50 overflow-hidden animate-slide-up p-1 md:p-1.5`}>
                                    <div className="px-2 md:px-3 py-1.5 md:py-2 mb-1 border-b border-light-border/5 dark:border-dark-border/5">
                                        <span className="text-[9px] md:text-[10px] font-bold uppercase tracking-widest opacity-40">Model Selection</span>
                                    </div>
                                    {[
                                        { id: 'gemini-flash-latest', label: 'Zen 3.0', desc: 'Gemini Flash' },
                                        { id: 'gemini-3-flash-thinking', label: 'Zen 3.0 Extra', desc: 'Gemini 3 Thinking' },
                                        { id: 'gemini-3-flash-preview', label: 'Zen 3.1 Flash', desc: 'Gemini 3 Flash' },
                                        { id: 'gemini-3.1-pro-preview', label: 'Zen 3.1 Pro', desc: 'Gemini 3.1 Pro' },
                                        { id: 'zen-agi-new', label: 'Zen AGI (New)', desc: 'Advanced AGI Model' },
                                        { id: 'PearIage', label: 'PearIage', desc: 'Nanobanana Image Gen' }
                                    ].map(model => (
                                        <button
                                            key={model.id}
                                            onClick={() => {
                                                onModelSelect({ id: model.id, label: model.label });
                                                setIsModelMenuOpen(false);
                                            }}
                                            className={`w-full text-left px-2 md:px-3 py-1.5 md:py-2 rounded-xl flex flex-col gap-0.5 transition-colors ${selectedModel.id === model.id ? '' : 'hover:bg-light-hover dark:hover:bg-dark-hover'}`}
                                            style={selectedModel.id === model.id ? { backgroundColor: `${accentColor}1A`, color: accentColor } : {}}
                                        >
                                            <div className="flex items-center justify-between">
                                                <span className="text-[10px] md:text-[11px] font-bold">{model.label}</span>
                                                {selectedModel.id === model.id && <Check size={10} className="md:w-3 md:h-3" />}
                                            </div>
                                            {!isMobile && <span className="text-[9px] opacity-60">{model.desc}</span>}
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                    
                    <textarea
                        ref={textareaRef}
                        rows={1}
                        value={text}
                        onChange={(e) => {
                            setText(e.target.value);
                            e.target.style.height = 'auto';
                            e.target.style.height = e.target.scrollHeight + 'px';
                        }}
                        onKeyDown={(e) => { if(e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); }}}
                        placeholder={isMobile ? "Message..." : "Type a message..."}
                        className="flex-1 bg-transparent py-2.5 md:py-3 px-1 focus:outline-none resize-none text-[15px] md:text-[16px] max-h-40 md:max-h-60 overflow-y-auto text-light-text dark:text-dark-text placeholder:text-light-secondary/40 dark:placeholder:text-dark-secondary/40"
                    />

                    <div className="flex items-center gap-0.5 md:gap-1 mb-0.5">
                        {text.trim() && (
                            <button 
                                onClick={handleImprove}
                                disabled={isImproving}
                                className={`${isMobile ? 'p-1.5' : 'p-2.5'} rounded-full hover:bg-opacity-10 transition-all`}
                                style={{ color: accentColor, backgroundColor: `${accentColor}1A` }}
                                title="Improve"
                            >
                                {isImproving ? <Loader2 size={isMobile ? 16 : 20} className="animate-spin" /> : <Sparkles size={isMobile ? 16 : 20} />}
                            </button>
                        )}
                        <button 
                            onClick={toggleListening} 
                            disabled={isTranscribing}
                            className={`${isMobile ? 'p-1.5' : 'p-2.5'} transition-all rounded-full ${isListening ? 'bg-red-500 text-white animate-pulse' : 'text-light-secondary dark:text-dark-secondary hover:bg-light-hover dark:hover:bg-dark-hover'}`} 
                            title="Voice"
                        >
                            {isTranscribing ? <Loader2 size={isMobile ? 16 : 20} className="animate-spin" /> : <Mic size={isMobile ? 16 : 20} />}
                        </button>
                        <button 
                            onClick={handleSend}
                            disabled={(!text.trim() && attachments.length === 0) || isLoading}
                            className={`${isMobile ? 'p-1.5' : 'p-2.5'} rounded-full transition-all ${text.trim() || attachments.length > 0 ? 'text-white shadow-lg' : 'text-light-secondary/30 dark:text-dark-secondary/30 cursor-not-allowed'}`}
                            style={text.trim() || attachments.length > 0 ? { backgroundColor: accentColor, boxShadow: `0 10px 15px -3px ${accentColor}33` } : {}}
                        >
                            <ArrowUp size={isMobile ? 18 : 22} strokeWidth={2.5} />
                        </button>
                    </div>
                </div>
            </div>
            <div className={`mt-2 md:mt-3 flex flex-wrap justify-center items-center gap-3 md:gap-6 relative px-4`}>
                <button 
                    onClick={onToggleWebSearch}
                    className={`flex items-center gap-1.5 md:gap-2 text-[9px] md:text-[10px] font-bold uppercase tracking-widest transition-all ${isWebSearchEnabled ? 'opacity-100' : 'text-light-secondary dark:text-dark-secondary opacity-40 hover:opacity-60'}`}
                    style={isWebSearchEnabled ? { color: accentColor } : {}}
                >
                    <Globe size={10} className="md:w-3 md:h-3" />
                    <span>Web Search {isWebSearchEnabled ? 'ON' : 'OFF'}</span>
                </button>
                <div className="hidden sm:block w-[1px] h-3 bg-light-border/20 dark:border-dark-border/20"></div>
                <div className="flex items-center gap-1.5 md:gap-2 text-[9px] md:text-[10px] font-bold text-light-secondary dark:text-dark-secondary uppercase tracking-widest opacity-40">
                    <ShieldCheck size={10} className="md:w-3 md:h-3" />
                    <span className="whitespace-nowrap">End-to-End Encrypted</span>
                </div>
            </div>
        </div>
    );
};

const DynamicIcon = ({ name, size = 16, className = "", style = {} }: { name: string, size?: number, className?: string, style?: React.CSSProperties }) => {
    // @ts-ignore
    const IconComponent = LucideIcons[name] || Sparkles;
    return <IconComponent size={size} className={className} style={style} />;
};

export default InputArea;
