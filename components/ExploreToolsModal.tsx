import React, { useState } from 'react';
import { X, Search, Compass } from 'lucide-react';
import * as LucideIcons from 'lucide-react';
import { Tool } from '../types';
import { TOOLS } from '../constants';

interface ExploreToolsModalProps {
    isOpen: boolean;
    onClose: () => void;
    onToolClick: (toolId: string) => void;
    accentColor: string;
    pinnedTools: string[];
    onTogglePin: (toolId: string) => void;
}

const DynamicIcon = ({ name, size = 16, className = "" }: { name: string, size?: number, className?: string }) => {
    // @ts-ignore
    const IconComponent = LucideIcons[name] || LucideIcons.Bot;
    return <IconComponent size={size} className={className} />;
};

const ExploreToolsModal: React.FC<ExploreToolsModalProps> = ({ 
    isOpen, onClose, onToolClick, accentColor, pinnedTools, onTogglePin
}) => {
    const [searchQuery, setSearchQuery] = useState('');

    if (!isOpen) return null;

    // Filter by search query
    const toolsToShow = TOOLS.filter(t => 
        !t.isExperimentalOnly &&
        (t.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
         t.description.toLowerCase().includes(searchQuery.toLowerCase()))
    );

    const categories = Array.from(new Set(toolsToShow.map(t => t.category)));

    return (
        <div className="fixed inset-0 z-[1000] bg-black/60 backdrop-blur-xl flex items-center justify-center p-0 md:p-6 animate-fade-in">
            <div className="absolute inset-0 bg-transparent" onClick={onClose}></div>
            
            <div className="relative w-full h-full md:h-auto md:max-w-4xl md:max-h-[85vh] bg-light-main dark:bg-dark-main md:rounded-3xl shadow-2xl flex flex-col overflow-hidden border-0 md:border md:border-light-border/20 md:border-dark-border/20">
                
                {/* Header */}
                <div className="flex items-center justify-between p-5 md:p-6 border-b border-light-border/10 dark:border-dark-border/10 safe-top">
                    <div className="flex items-center gap-3">
                        <div className="p-2 md:p-2.5 rounded-xl bg-purple-500/10 text-purple-500">
                            <Compass size={20} className="md:w-6 md:h-6" />
                        </div>
                        <div>
                            <h2 className="text-lg md:text-xl font-bold">Explore Tools</h2>
                            <p className="hidden md:block text-sm text-light-secondary dark:text-dark-secondary">Discover powerful AI tools to enhance your workflow</p>
                        </div>
                    </div>
                    <button 
                        onClick={onClose}
                        className="p-2 rounded-full hover:bg-light-hover dark:hover:bg-dark-hover transition-colors"
                    >
                        <X size={20} />
                    </button>
                </div>

                {/* Search */}
                <div className="p-4 md:p-6 border-b border-light-border/10 dark:border-dark-border/10 bg-light-sidebar/30 dark:bg-dark-sidebar/30">
                    <div className="relative max-w-md mx-auto">
                        <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-light-secondary dark:text-dark-secondary" />
                        <input 
                            type="text"
                            placeholder="Search tools..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="w-full bg-light-main dark:bg-dark-main border border-light-border/20 dark:border-dark-border/20 rounded-2xl py-2.5 md:py-3 pl-11 pr-4 text-sm focus:outline-none focus:ring-2 transition-all shadow-sm"
                        />
                    </div>
                </div>

                {/* Content */}
                <div className="flex-1 overflow-y-auto p-4 md:p-6 custom-scroll safe-bottom">
                    {categories.length === 0 ? (
                        <div className="flex flex-col items-center justify-center h-40 text-light-secondary dark:text-dark-secondary">
                            <Search size={32} className="mb-3 opacity-20" />
                            <p>No tools found matching "{searchQuery}"</p>
                        </div>
                    ) : (
                        <div className="space-y-8">
                            {categories.map(category => {
                                const categoryTools = toolsToShow.filter(t => t.category === category);
                                if (categoryTools.length === 0) return null;
                                
                                return (
                                    <div key={category}>
                                        <h3 className="text-sm font-bold text-light-secondary dark:text-dark-secondary uppercase tracking-widest mb-4 flex items-center gap-3">
                                            {category}
                                            <div className="h-[1px] flex-1 bg-light-border/10 dark:border-dark-border/10"></div>
                                        </h3>
                                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                                            {categoryTools.map(tool => {
                                                const isPinned = pinnedTools.includes(tool.id);
                                                return (
                                                    <div key={tool.id} className="relative group">
                                                        <button 
                                                            onClick={() => {
                                                                onToolClick(tool.id);
                                                                onClose();
                                                            }}
                                                            className="w-full flex items-start gap-4 p-4 rounded-2xl border border-light-border/10 dark:border-dark-border/10 hover:border-transparent hover:shadow-lg hover:bg-light-hover dark:hover:bg-dark-hover transition-all text-left group/btn"
                                                        >
                                                            <div className="p-3 rounded-xl bg-light-sidebar dark:bg-dark-sidebar group-hover/btn:scale-110 transition-transform" style={{ color: accentColor }}>
                                                                <DynamicIcon name={tool.icon} size={20} />
                                                            </div>
                                                            <div className="pr-6">
                                                                <h4 className="font-bold text-sm mb-1 group-hover/btn:text-purple-500 transition-colors" style={{ color: 'inherit' }}>{tool.name}</h4>
                                                                <p className="text-xs text-light-secondary dark:text-dark-secondary line-clamp-2">{tool.description}</p>
                                                            </div>
                                                        </button>
                                                        <button
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                onTogglePin(tool.id);
                                                            }}
                                                            className={`absolute right-3 top-3 p-2 rounded-lg transition-all ${isPinned ? 'text-purple-500 opacity-100' : 'text-light-secondary dark:text-dark-secondary opacity-0 group-hover:opacity-100 hover:bg-light-border/20 dark:hover:bg-dark-border/20'}`}
                                                            title={isPinned ? "Unpin tool" : "Pin tool"}
                                                        >
                                                            <DynamicIcon name={isPinned ? "PinOff" : "Pin"} size={16} />
                                                        </button>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default ExploreToolsModal;
