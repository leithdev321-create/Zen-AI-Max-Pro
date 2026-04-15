
import React, { useState, useEffect } from 'react';
import { Save, Trash2, Maximize2, Minimize2, X, FolderOpen, Download, Copy, Check, Sparkles, FileText, Code, PenTool } from 'lucide-react';

interface WorkspaceViewProps {
    content: string;
    onUpdate: (content: string) => void;
    onClose: () => void;
    accentColor: string;
}

const WorkspaceView: React.FC<WorkspaceViewProps> = ({ content, onUpdate, onClose, accentColor }) => {
    const [localContent, setLocalContent] = useState(content);
    const [isMaximized, setIsMaximized] = useState(false);
    const [copied, setCopied] = useState(false);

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
        const blob = new Blob([localContent], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'workspace_document.txt';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    };

    return (
        <div className={`flex flex-col bg-white/40 dark:bg-dark-sidebar/40 backdrop-blur-2xl border-l border-light-border/20 dark:border-dark-border/20 transition-all duration-300 ${isMaximized ? 'fixed inset-0 z-[100] w-full' : 'w-full md:w-1/2 lg:w-2/5'}`}>
            <div className="h-16 flex items-center justify-between px-4 border-b border-light-border/20 dark:border-dark-border/20 shrink-0">
                <div className="flex items-center gap-2">
                    <div className="p-2 rounded-lg" style={{ backgroundColor: `${accentColor}15`, color: accentColor }}>
                        <FolderOpen size={18} />
                    </div>
                    <div className="flex flex-col">
                        <span className="font-bold text-sm">Workspace</span>
                        <span className="text-[10px] text-light-secondary dark:text-dark-secondary font-medium">AI Document Editor</span>
                    </div>
                </div>
                <div className="flex items-center gap-1">
                    <button onClick={handleCopy} className="p-2 hover:bg-light-hover dark:hover:bg-dark-hover rounded-lg text-light-secondary dark:text-dark-secondary transition-colors" title="Copy">
                        {copied ? <Check size={18} className="text-green-500" /> : <Copy size={18} />}
                    </button>
                    <button onClick={handleDownload} className="p-2 hover:bg-light-hover dark:hover:bg-dark-hover rounded-lg text-light-secondary dark:text-dark-secondary transition-colors" title="Download">
                        <Download size={18} />
                    </button>
                    <button onClick={() => setIsMaximized(!isMaximized)} className="p-2 hover:bg-light-hover dark:hover:bg-dark-hover rounded-lg text-light-secondary dark:text-dark-secondary transition-colors">
                        {isMaximized ? <Minimize2 size={18} /> : <Maximize2 size={18} />}
                    </button>
                    <button onClick={onClose} className="p-2 hover:bg-light-hover dark:hover:bg-dark-hover rounded-lg text-light-secondary dark:text-dark-secondary transition-colors">
                        <X size={18} />
                    </button>
                </div>
            </div>
            <div className="flex-1 p-6 overflow-hidden flex flex-col">
                <div className="flex items-center gap-4 mb-4 text-[10px] font-bold text-light-secondary dark:text-dark-secondary uppercase tracking-widest border-b border-light-border dark:border-dark-border pb-2">
                    <div className="flex items-center gap-1.5 text-purple-500"><Sparkles size={12} /> AI Assisted</div>
                    <div className="flex items-center gap-1.5"><FileText size={12} /> Document</div>
                    <div className="flex items-center gap-1.5"><Code size={12} /> Code</div>
                </div>
                <textarea
                    value={localContent}
                    onChange={(e) => {
                        setLocalContent(e.target.value);
                        onUpdate(e.target.value);
                    }}
                    placeholder="AI will write here when you ask it to..."
                    className="w-full h-full bg-transparent resize-none focus:outline-none text-[16px] leading-relaxed custom-scroll font-sans"
                />
            </div>
            <div className="p-3 border-t border-light-border dark:border-dark-border flex justify-between items-center bg-light-main/50 dark:bg-dark-main/50">
                <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></div>
                    <span className="text-[10px] text-light-secondary dark:text-dark-secondary uppercase tracking-widest font-bold">
                        Live Sync Active
                    </span>
                </div>
                <button 
                    onClick={handleSave}
                    className="px-4 py-1.5 rounded-lg text-xs font-bold text-white transition-opacity hover:opacity-90 flex items-center gap-2"
                    style={{ backgroundColor: accentColor }}
                >
                    <Save size={14} /> Save Document
                </button>
            </div>
        </div>
    );
};

export default WorkspaceView;
