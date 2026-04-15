import React, { useState, useEffect } from 'react';
import ReactQuill from 'react-quill-new';
import 'react-quill-new/dist/quill.snow.css';
import { Save, Copy, Download, Maximize2, Minimize2, Sparkles, X, Loader2 } from 'lucide-react';

interface PageViewProps {
    initialContent: string;
    onSave: (content: string) => void;
    onClose: () => void;
    accentColor: string;
    onZenAssist: (content: string) => Promise<string>;
}

const PageView: React.FC<PageViewProps> = ({ initialContent, onSave, onClose, accentColor, onZenAssist }) => {
    const [content, setContent] = useState(initialContent);
    const [isMaximized, setIsMaximized] = useState(false);
    const [isAssisting, setIsAssisting] = useState(false);

    useEffect(() => {
        setContent(initialContent);
    }, [initialContent]);

    const handleSave = () => {
        onSave(content);
    };

    const handleCopy = () => {
        const tempDiv = document.createElement('div');
        tempDiv.innerHTML = content;
        const plainText = tempDiv.innerText;
        navigator.clipboard.writeText(plainText);
    };

    const handleDownload = () => {
        const tempDiv = document.createElement('div');
        tempDiv.innerHTML = content;
        const plainText = tempDiv.innerText;
        const blob = new Blob([plainText], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'zen_page.txt';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    };

    const handleZenAssist = async () => {
        if (isAssisting) return;
        setIsAssisting(true);
        try {
            const refined = await onZenAssist(content);
            if (refined) setContent(refined);
        } catch (error) {
            console.error("Zen Assist Error:", error);
        } finally {
            setIsAssisting(false);
        }
    };

    const modules = {
        toolbar: [
            [{ 'header': [1, 2, 3, false] }],
            ['bold', 'italic', 'underline', 'strike', 'blockquote'],
            [{ 'list': 'ordered' }, { 'list': 'bullet' }, { 'indent': '-1' }, { 'indent': '+1' }],
            ['link', 'image', 'color', 'background'],
            ['clean']
        ],
    };

    return (
        <div className={`flex flex-col h-full bg-white/40 dark:bg-dark-sidebar/40 backdrop-blur-2xl transition-all duration-300 ${isMaximized ? 'fixed inset-0 z-[100]' : 'w-full md:w-[450px] lg:w-[550px]'}`}>
            <div className="p-4 flex items-center justify-between border-b border-light-border/20 dark:border-dark-border/20 bg-light-sidebar/20 dark:bg-dark-sidebar/20">
                <div className="flex items-center gap-2">
                    <div className="p-1.5 rounded-lg bg-blue-500/10 text-blue-500">
                        <Sparkles size={18} />
                    </div>
                    <h2 className="text-sm font-bold text-light-text dark:text-dark-text">Zen Page</h2>
                </div>
                <div className="flex items-center gap-2">
                    <button 
                        onClick={handleZenAssist}
                        disabled={isAssisting}
                        className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-purple-500/10 text-purple-500 text-xs font-bold hover:bg-purple-500/20 transition-colors disabled:opacity-50"
                    >
                        {isAssisting ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />}
                        Zen Assist
                    </button>
                    <button onClick={() => setIsMaximized(!isMaximized)} className="p-2 hover:bg-light-hover dark:hover:bg-dark-hover rounded-lg text-light-secondary dark:text-dark-secondary">
                        {isMaximized ? <Minimize2 size={18} /> : <Maximize2 size={18} />}
                    </button>
                    <button onClick={onClose} className="p-2 hover:bg-light-hover dark:hover:bg-dark-hover rounded-lg text-light-secondary dark:text-dark-secondary">
                        <X size={18} />
                    </button>
                </div>
            </div>

            <div className="flex-1 overflow-hidden flex flex-col p-4 bg-white dark:bg-dark-main">
                <ReactQuill 
                    theme="snow" 
                    value={content} 
                    onChange={setContent} 
                    modules={modules}
                    className="h-full flex-1 flex flex-col"
                />
            </div>

            <div className="p-4 flex justify-between items-center border-t border-light-border dark:border-dark-border bg-light-sidebar dark:bg-dark-sidebar">
                <div className="flex gap-2">
                    <button onClick={handleCopy} className="p-2 hover:bg-light-hover dark:hover:bg-dark-hover rounded-lg text-light-secondary dark:text-dark-secondary" title="Copy Text">
                        <Copy size={18} />
                    </button>
                    <button onClick={handleDownload} className="p-2 hover:bg-light-hover dark:hover:bg-dark-hover rounded-lg text-light-secondary dark:text-dark-secondary" title="Download .txt">
                        <Download size={18} />
                    </button>
                </div>
                <button 
                    onClick={handleSave}
                    className="flex items-center gap-2 px-6 py-2 rounded-full text-white font-bold text-sm shadow-lg hover:brightness-110 transition-all active:scale-95"
                    style={{ backgroundColor: accentColor }}
                >
                    <Save size={18} /> Save Page
                </button>
            </div>

            <style>{`
                .quill {
                    display: flex;
                    flex-direction: column;
                }
                .ql-container {
                    flex: 1;
                    font-family: inherit;
                    font-size: 16px;
                    border: none !important;
                }
                .ql-toolbar {
                    border: none !important;
                    border-bottom: 1px solid rgba(0,0,0,0.1) !important;
                    background: transparent !important;
                }
                .dark .ql-toolbar {
                    border-bottom: 1px solid rgba(255,255,255,0.1) !important;
                    background: transparent !important;
                }
                .dark .ql-stroke {
                    stroke: #94a3b8 !important;
                }
                .dark .ql-fill {
                    fill: #94a3b8 !important;
                }
                .dark .ql-picker {
                    color: #94a3b8 !important;
                }
                .dark .ql-editor {
                    color: #e2e8f0 !important;
                }
                .ql-editor {
                    padding: 20px !important;
                }
            `}</style>
        </div>
    );
};

export default PageView;
