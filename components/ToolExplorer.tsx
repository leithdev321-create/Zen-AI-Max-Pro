
import React from 'react';
import { X, Search, Zap, Compass, Palette, Activity, Download, FlaskConical, Eye, Users, Cpu, Sparkles } from 'lucide-react';
import * as LucideIcons from 'lucide-react';
import { TOOLS } from '../constants';

const DynamicIcon = ({ name, size = 16, className = "", style = {} }: { name: string, size?: number, className?: string, style?: React.CSSProperties }) => {
    // @ts-ignore
    const IconComponent = LucideIcons[name] || Cpu;
    return <IconComponent size={size} className={className} style={style} />;
};

interface ToolExplorerProps {
    onClose: () => void;
    onToolClick: (toolId: string) => void;
    accentColor: string;
}

const ToolExplorer: React.FC<ToolExplorerProps> = ({ onClose, onToolClick, accentColor }) => {
    const [search, setSearch] = React.useState('');

    const class1Tools = TOOLS.filter(t => t.category === 'Special' && (t.name.toLowerCase().includes(search.toLowerCase()) || t.description.toLowerCase().includes(search.toLowerCase())));
    const class2Tools = TOOLS.filter(t => t.category === 'Power' && (t.name.toLowerCase().includes(search.toLowerCase()) || t.description.toLowerCase().includes(search.toLowerCase())));
    const class3Tools = TOOLS.filter(t => t.category === 'Toolbar' && (t.name.toLowerCase().includes(search.toLowerCase()) || t.description.toLowerCase().includes(search.toLowerCase())));
    const class4Tools = TOOLS.filter(t => (t.category === 'Essentials' || t.id === 'app_control') && (t.name.toLowerCase().includes(search.toLowerCase()) || t.description.toLowerCase().includes(search.toLowerCase())));

    const allFilteredTools = [...class1Tools, ...class2Tools, ...class3Tools, ...class4Tools];

    const renderToolGrid = (title: string, tools: typeof TOOLS, accent: string) => (
        <div className="space-y-4">
            <div className="flex items-center gap-3 px-2">
                <div className={`w-2 h-6 rounded-full ${accent}`} />
                <h3 className="text-sm font-bold uppercase tracking-widest opacity-70">{title}</h3>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {tools.map(tool => (
                    <button 
                        key={tool.id}
                        onClick={() => { onToolClick(tool.id); onClose(); }}
                        className="flex flex-col items-start text-left p-5 rounded-2xl border border-light-border/10 dark:border-dark-border/10 hover:border-purple-500/30 hover:bg-purple-500/5 transition-all group relative overflow-hidden"
                    >
                        <div className="absolute top-0 right-0 p-3 opacity-0 group-hover:opacity-100 transition-opacity">
                            <Sparkles size={14} className="text-purple-500" />
                        </div>
                        <div className="p-3 rounded-xl bg-light-hover dark:bg-dark-hover group-hover:bg-purple-500/10 group-hover:text-purple-500 transition-all mb-4">
                            <DynamicIcon name={tool.icon} size={20} />
                        </div>
                        <h4 className="font-bold text-sm mb-1 group-hover:text-purple-500 transition-colors">{tool.name}</h4>
                        <p className="text-xs text-light-secondary dark:text-dark-secondary leading-relaxed line-clamp-2">{tool.description}</p>
                        
                        <div className="mt-4 flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-all translate-y-2 group-hover:translate-y-0">
                            <span className="text-[10px] font-bold text-purple-500 uppercase tracking-widest">Launch Tool</span>
                            <Zap size={10} className="text-purple-500" />
                        </div>
                    </button>
                ))}
            </div>
        </div>
    );

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 md:p-8">
            <div className="absolute inset-0 bg-black/60 backdrop-blur-md" onClick={onClose}></div>
            <div className="relative w-full max-w-5xl max-h-[85vh] bg-white dark:bg-dark-sidebar rounded-3xl shadow-2xl border border-light-border/20 dark:border-dark-border/20 flex flex-col overflow-hidden animate-slide-up">
                {/* Header */}
                <div className="p-6 border-b border-light-border/10 dark:border-dark-border/10 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="p-3 rounded-2xl bg-purple-500/10 text-purple-500">
                            <Compass size={24} />
                        </div>
                        <div>
                            <h2 className="text-xl font-bold tracking-tight">Experimental Features & Tools</h2>
                            <p className="text-xs text-light-secondary dark:text-dark-secondary font-medium uppercase tracking-widest opacity-60">Discover Zen 3.1 Capabilities</p>
                        </div>
                    </div>
                    <button onClick={onClose} className="p-2 hover:bg-light-hover dark:hover:bg-dark-hover rounded-xl transition-all">
                        <X size={20} />
                    </button>
                </div>

                {/* Search */}
                <div className="p-6 bg-light-hover/20 dark:bg-dark-hover/20">
                    <div className="relative">
                        <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-light-secondary dark:text-dark-secondary" />
                        <input 
                            type="text"
                            placeholder="Search tools, capabilities, or features..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className="w-full bg-white dark:bg-dark-main border border-light-border/10 dark:border-dark-border/10 rounded-2xl py-4 pl-12 pr-4 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/50 transition-all shadow-sm"
                        />
                    </div>
                </div>

                {/* Grid */}
                <div className="flex-1 overflow-y-auto p-6 custom-scroll space-y-12">
                    {class1Tools.length > 0 && renderToolGrid("Class1: Create Tools", class1Tools, "bg-blue-500")}
                    {class2Tools.length > 0 && renderToolGrid("Class2: Power Tools", class2Tools, "bg-purple-500")}
                    {class3Tools.length > 0 && renderToolGrid("Class3: Toolbar Tools", class3Tools, "bg-orange-500")}
                    {class4Tools.length > 0 && renderToolGrid("Class4: Control Features", class4Tools, "bg-emerald-500")}
                    
                    {allFilteredTools.length === 0 && (
                        <div className="py-20 text-center">
                            <div className="text-4xl mb-4">🔍</div>
                            <p className="text-light-secondary dark:text-dark-secondary">No tools found matching your search.</p>
                        </div>
                    )}
                </div>

                {/* Footer */}
                <div className="p-4 bg-light-hover/10 dark:bg-dark-hover/10 text-center border-t border-light-border/10 dark:border-dark-border/10">
                    <p className="text-[10px] font-bold text-light-secondary dark:text-dark-secondary uppercase tracking-[0.2em]">Zen Intelligence System v3.1.4</p>
                </div>
            </div>
        </div>
    );
};

export default ToolExplorer;
