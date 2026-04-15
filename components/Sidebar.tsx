import React, { useState } from 'react';
import { Plus, Layout, PanelLeftClose, Trash2, MessageSquare, ExternalLink, LogOut, User as UserIcon, Edit2, Check, X, Settings as SettingsIcon, FileText, Mic, Bot, Search, FolderLock, Zap, Compass, Palette, Activity, Download, FlaskConical, Eye, Users, Sparkles } from 'lucide-react';
import * as LucideIcons from 'lucide-react';
import { ChatSession, User, Tool } from '../types';
import { getTranslation } from '../translations';
import { TOOLS } from '../constants';
import { AppIcon } from '../App';

const DynamicIcon = ({ name, size = 16, className = "", style = {} }: { name: string, size?: number, className?: string, style?: React.CSSProperties }) => {
    // @ts-ignore
    const IconComponent = LucideIcons[name] || Bot;
    return <IconComponent size={size} className={className} style={style} />;
};

interface SidebarProps {
    isOpen: boolean;
    toggleSidebar: () => void;
    sessions: ChatSession[];
    currentSessionId: string | null;
    onSelectSession: (id: string) => void;
    onNewChat: () => void;
    onNewPage: () => void;
    onAppCreator: () => void;
    onImagine: () => void;
    onVoiceMode: () => void;
    onAgentMode: () => void;
    onOpenSettings: () => void;
    onToolClick: (toolId: string) => void;
    toggleFloating: () => void;
    accentColor: string;
    onDeleteSession: (e: React.MouseEvent, id: string) => void;
    onRenameSession: (id: string, newTitle: string) => void;
    currentUser: User | null;
    onLogout: () => void;
    onOpenProfile: () => void;
    onOpenExperimental: () => void;
    onExploreTools: () => void;
    language: string;
    blockedFeatures?: { [key: string]: boolean };
    pinnedTools: string[];
    onTogglePin: (toolId: string) => void;
    isMobile?: boolean;
    isTablet?: boolean;
}

const Sidebar: React.FC<SidebarProps> = ({ 
    isOpen, toggleSidebar, sessions, currentSessionId, 
    onSelectSession, onNewChat, onNewPage, onAppCreator, onImagine, onVoiceMode, onAgentMode, onOpenSettings, onToolClick, toggleFloating, accentColor, onDeleteSession,
    onRenameSession, currentUser, onLogout, onOpenProfile, onOpenExperimental, onExploreTools, language, blockedFeatures, pinnedTools, onTogglePin, isMobile, isTablet
}) => {
    const [renamingId, setRenamingId] = useState<string | null>(null);
    const [renameValue, setRenameValue] = useState('');
    const [searchQuery, setSearchQuery] = useState('');

    const t = (key: any) => getTranslation(language, key);

    const filteredSessions = sessions.filter(s => 
        s.title.toLowerCase().includes(searchQuery.toLowerCase()) && !s.deletedAt
    );

    const startRename = (e: React.MouseEvent, session: ChatSession) => {
        e.stopPropagation();
        setRenamingId(session.id);
        setRenameValue(session.title);
    };

    const confirmRename = (e: React.MouseEvent | React.KeyboardEvent) => {
        if (renamingId && renameValue.trim()) {
            onRenameSession(renamingId, renameValue.trim());
        }
        setRenamingId(null);
    };

    const cancelRename = () => setRenamingId(null);

    const renderToolButton = (tool: Tool, onClick: () => void, colorClass: string) => (
        <button 
            onClick={onClick}
            className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-[13px] transition-all text-left hover:bg-light-hover dark:hover:bg-dark-hover group border border-transparent hover:border-light-border/10 dark:hover:border-dark-border/10"
        >
            <div className={`p-1.5 rounded-xl ${colorClass} group-hover:scale-110 transition-transform`}>
                <DynamicIcon name={tool.icon} size={14} />
            </div>
            <span className="font-medium">{tool.name}</span>
        </button>
    );

    return (
        <div 
            className={`h-full bg-light-sidebar dark:bg-dark-sidebar flex flex-col transition-all duration-300 relative z-40 shrink-0 text-light-text dark:text-dark-text border-r border-light-border/20 dark:border-dark-border/20 overflow-hidden
                ${isMobile ? 'fixed inset-y-0 left-0 shadow-2xl w-[280px]' : isTablet ? 'w-[260px]' : 'w-[300px]'}
                ${isOpen ? 'translate-x-0' : '-translate-x-full !w-0'}
            `}
        >
            {/* Redesign: Hardware Grid Background */}
            <div className="absolute inset-0 opacity-[0.03] pointer-events-none" style={{ backgroundImage: 'radial-gradient(circle, currentColor 1px, transparent 1px)', backgroundSize: '16px 16px' }}></div>

            {/* Header */}
            <div className="p-4 flex flex-col gap-4 relative z-10 border-b border-light-border/10 dark:border-dark-border/10">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <AppIcon size={32} />
                        <span className="font-display font-bold tracking-tight text-lg">Zen AI Max</span>
                    </div>
                    <button onClick={toggleSidebar} className="p-2 rounded-lg hover:bg-light-hover dark:hover:bg-dark-hover transition-colors">
                        <PanelLeftClose size={18} />
                    </button>
                </div>

                <button 
                    onClick={onNewChat}
                    className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-full text-white hover:opacity-90 transition-all font-bold text-sm shadow-lg"
                    style={{ backgroundColor: accentColor, boxShadow: `0 10px 15px -3px ${accentColor}33` }}
                >
                    <Plus size={18} />
                    <span>{t('newChat')}</span>
                </button>

                {/* Global Search */}
                <div className="relative">
                    <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-light-secondary dark:text-dark-secondary" />
                    <input 
                        type="text"
                        placeholder="Search sessions..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full bg-light-hover/50 dark:bg-dark-hover/50 border border-light-border/10 dark:border-dark-border/10 rounded-full py-2 pl-9 pr-4 text-xs focus:outline-none focus:ring-1 focus:ring-purple-500/50 transition-all"
                    />
                </div>
            </div>

            {/* Content Area */}
            <div className="flex-1 overflow-y-auto px-3 py-4 custom-scroll relative z-10 space-y-6">
                {/* Class 1: Create Tools */}
                <div>
                    <div className="flex items-center justify-between px-3 mb-2">
                        <span className="text-[10px] font-bold text-light-secondary dark:text-dark-secondary uppercase tracking-widest">Quick Access</span>
                        <div className="h-[1px] flex-1 bg-light-border/10 dark:border-dark-border/10 ml-3"></div>
                    </div>
                    <div className="space-y-0.5">
                        <button 
                            onClick={onVoiceMode}
                            className="w-full flex items-center gap-3 px-3 py-2 rounded-2xl text-[13px] transition-all text-left hover:bg-light-hover dark:hover:bg-dark-hover group/btn"
                        >
                            <div className="p-1.5 rounded-lg bg-red-500/10 text-red-500 group-hover/btn:bg-red-500 group-hover/btn:text-white transition-all">
                                <Mic size={14} />
                            </div>
                            <span className="font-medium">Voice Mode</span>
                        </button>
                        
                        {pinnedTools.length > 0 && TOOLS.filter(t => pinnedTools.includes(t.id) && t.id !== 'voice_prompt').map(tool => (
                            <div key={tool.id} className="relative group">
                                <button 
                                    onClick={() => {
                                        if (tool.id === 'canvas') onNewPage();
                                        else if (tool.id === 'app_creator') onAppCreator();
                                        else if (tool.id === 'gen_image') onImagine();
                                        else if (tool.id === 'agent') onAgentMode();
                                        else onToolClick(tool.id);
                                    }}
                                    className="w-full flex items-center gap-3 px-3 py-2 rounded-2xl text-[13px] transition-all text-left hover:bg-light-hover dark:hover:bg-dark-hover group/btn"
                                >
                                    <div className="p-1.5 rounded-xl bg-blue-500/10 text-blue-500 group-hover/btn:bg-blue-500 group-hover/btn:text-white transition-all">
                                        <DynamicIcon name={tool.icon} size={14} />
                                    </div>
                                    <span className="font-medium">{tool.name}</span>
                                </button>
                                <button
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        onTogglePin(tool.id);
                                    }}
                                    className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-light-secondary dark:text-dark-secondary hover:bg-light-border/20 dark:hover:bg-dark-border/20 opacity-0 group-hover:opacity-100 transition-opacity"
                                    title="Unpin tool"
                                >
                                    <DynamicIcon name="PinOff" size={14} />
                                </button>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Explore Tools Button */}
                <button 
                    onClick={onExploreTools}
                    className="w-full flex items-center justify-between px-4 py-3 rounded-2xl bg-light-hover dark:bg-dark-hover border border-light-border/20 dark:border-dark-border/20 hover:border-transparent hover:shadow-md transition-all group"
                >
                    <div className="flex items-center gap-3">
                        <div className="p-2 rounded-xl bg-purple-500/10 text-purple-500 group-hover:bg-purple-500 group-hover:text-white transition-all">
                            <Compass size={16} />
                        </div>
                        <span className="font-bold text-sm">Explore Tools</span>
                    </div>
                    <Sparkles size={14} className="text-light-secondary dark:text-dark-secondary group-hover:text-purple-500 transition-colors" />
                </button>

                {/* History Section */}
                <div>
                    <div className="flex items-center justify-between px-3 mb-2">
                        <span className="text-[10px] font-bold text-light-secondary dark:text-dark-secondary uppercase tracking-widest">{t('recent')}</span>
                        <div className="h-[1px] flex-1 bg-light-border/10 dark:border-dark-border/10 ml-3"></div>
                    </div>
                    <div className="space-y-1">
                        {filteredSessions.length === 0 ? (
                            <div className="px-4 py-8 text-center text-xs text-light-secondary dark:text-dark-secondary italic opacity-50">
                                {t('noChats')}
                            </div>
                        ) : (
                            filteredSessions.map(session => (
                                <div key={session.id} className="relative group">
                                    {renamingId === session.id ? (
                                        <div className="flex items-center gap-1 px-3 py-2 rounded-2xl bg-light-hover dark:bg-dark-hover border border-purple-500/30">
                                            <input 
                                                autoFocus
                                                className="bg-transparent border-none outline-none text-xs flex-1 w-full font-medium"
                                                value={renameValue}
                                                onChange={(e) => setRenameValue(e.target.value)}
                                                onKeyDown={(e) => {
                                                    if (e.key === 'Enter') confirmRename(e);
                                                    if (e.key === 'Escape') cancelRename();
                                                }}
                                            />
                                            <button onClick={(e) => confirmRename(e)} className="text-green-500"><Check size={14} /></button>
                                        </div>
                                    ) : (
                                        <button
                                            onClick={() => onSelectSession(session.id)}
                                            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-2xl text-[13px] transition-all text-left truncate relative group
                                                ${currentSessionId === session.id ? 'font-semibold border' : 'text-light-secondary dark:text-dark-secondary hover:bg-light-hover dark:hover:bg-dark-hover hover:text-light-text dark:hover:text-dark-text border border-transparent'}`}
                                            style={currentSessionId === session.id ? { backgroundColor: `${accentColor}1A`, color: accentColor, borderColor: `${accentColor}33` } : {}}
                                        >
                                            <MessageSquare size={14} className={currentSessionId === session.id ? '' : 'opacity-40'} style={currentSessionId === session.id ? { color: accentColor } : {}} />
                                            <span className="truncate flex-1">{session.title}</span>
                                            <div className="opacity-0 group-hover:opacity-100 transition-opacity flex gap-1">
                                                <Edit2 size={12} onClick={(e) => startRename(e, session)} className="hover:text-purple-500" />
                                                <Trash2 size={12} onClick={(e) => onDeleteSession(e, session.id)} className="hover:text-red-500" />
                                            </div>
                                        </button>
                                    )}
                                </div>
                            ))
                        )}
                    </div>
                </div>
            </div>

            {/* Footer */}
            <div className="p-4 border-t border-light-border/10 dark:border-dark-border/10 bg-light-hover/20 dark:bg-dark-hover/20 relative z-10">
                <button 
                    onClick={onOpenProfile} 
                    className="w-full flex items-center gap-3 p-2 rounded-2xl hover:bg-light-hover dark:hover:bg-dark-hover transition-all group mb-3"
                >
                    <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-purple-600 to-blue-600 flex items-center justify-center text-white shadow-lg shadow-purple-500/20 shrink-0">
                        <UserIcon size={18} />
                    </div>
                    <div className="flex flex-col items-start overflow-hidden">
                        <span className="text-sm font-bold truncate w-full text-left">{currentUser?.name || 'User'}</span>
                        <span className="text-[9px] text-light-secondary dark:text-dark-secondary uppercase tracking-widest font-bold opacity-60">Pro Account</span>
                    </div>
                </button>
                
                <div className="grid grid-cols-2 gap-2 mb-3">
                    <button onClick={onOpenSettings} className="flex items-center justify-center gap-2 py-2 rounded-full bg-light-hover dark:bg-dark-hover hover:bg-opacity-20 transition-all text-[10px] font-bold uppercase tracking-widest" style={{ color: accentColor }}>
                        <SettingsIcon size={12} />
                        <span>{t('settings')}</span>
                    </button>
                    <button onClick={onLogout} className="flex items-center justify-center gap-2 py-2 rounded-full bg-red-500/5 hover:bg-red-500/10 text-red-500 transition-all text-[10px] font-bold uppercase tracking-widest">
                        <LogOut size={12} />
                        <span>{t('logOut')}</span>
                    </button>
                </div>

                <button 
                    onClick={onOpenExperimental}
                    className="w-full flex items-center justify-center gap-2 py-2.5 rounded-full bg-purple-500/10 hover:bg-purple-500/20 text-purple-600 dark:text-purple-400 transition-all text-[11px] font-bold uppercase tracking-widest border border-purple-500/20"
                >
                    <FlaskConical size={14} />
                    <span>Experimental Features</span>
                </button>
            </div>
        </div>
    );
};

export default Sidebar;