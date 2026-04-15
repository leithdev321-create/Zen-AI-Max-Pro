
import React from 'react';
import { X, Palette, Sun, Moon, Monitor, Check, Zap, Sparkles } from 'lucide-react';

interface ThemeEngineProps {
    onClose: () => void;
    settings: any;
    setSettings: (settings: any) => void;
    accentColor: string;
}

const ThemeEngine: React.FC<ThemeEngineProps> = ({ onClose, settings, setSettings, accentColor }) => {
    const accents = [
        { name: 'Zen Emerald', color: '#10a37f' },
        { name: 'Aura Purple', color: '#8b5cf6' },
        { name: 'Deep Blue', color: '#3b82f6' },
        { name: 'Crimson', color: '#ef4444' },
        { name: 'Amber', color: '#f59e0b' },
        { name: 'Rose', color: '#f43f5e' },
    ];

    const themes = [
        { id: 'dark', name: 'Midnight', icon: Moon, desc: 'Deep blacks and subtle grays' },
        { id: 'light', name: 'Daylight', icon: Sun, desc: 'Clean whites and soft shadows' },
        { id: 'system', name: 'Adaptive', icon: Monitor, desc: 'Follows your system preference' },
    ];

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-black/60 backdrop-blur-md" onClick={onClose}></div>
            <div className="relative w-full max-w-md bg-white dark:bg-dark-sidebar rounded-3xl shadow-2xl border border-light-border/20 dark:border-dark-border/20 flex flex-col overflow-hidden animate-slide-up">
                <div className="p-6 border-b border-light-border/10 dark:border-dark-border/10 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="p-3 rounded-2xl bg-pink-500/10 text-pink-500">
                            <Palette size={24} />
                        </div>
                        <div>
                            <h2 className="text-xl font-bold tracking-tight">Theme Engine</h2>
                            <p className="text-[10px] text-light-secondary dark:text-dark-secondary font-bold uppercase tracking-widest opacity-60">Visual Customization</p>
                        </div>
                    </div>
                    <button onClick={onClose} className="p-2 hover:bg-light-hover dark:hover:bg-dark-hover rounded-xl transition-all">
                        <X size={20} />
                    </button>
                </div>

                <div className="p-6 space-y-8">
                    {/* Theme Mode */}
                    <div>
                        <label className="text-[10px] font-bold text-light-secondary dark:text-dark-secondary uppercase tracking-widest mb-4 block">Interface Mode</label>
                        <div className="grid grid-cols-1 gap-2">
                            {themes.map(t => (
                                <button 
                                    key={t.id}
                                    onClick={() => setSettings({ ...settings, theme: t.id })}
                                    className={`flex items-center gap-4 p-4 rounded-2xl border transition-all text-left ${settings.theme === t.id ? 'border-purple-500 bg-purple-500/5' : 'border-light-border/10 dark:border-dark-border/10 hover:bg-light-hover dark:hover:bg-dark-hover'}`}
                                >
                                    <div className={`p-2 rounded-lg ${settings.theme === t.id ? 'bg-purple-500 text-white' : 'bg-light-hover dark:bg-dark-hover text-light-secondary dark:text-dark-secondary'}`}>
                                        <t.icon size={18} />
                                    </div>
                                    <div className="flex-1">
                                        <h4 className="text-sm font-bold">{t.name}</h4>
                                        <p className="text-[10px] opacity-60">{t.desc}</p>
                                    </div>
                                    {settings.theme === t.id && <Check size={16} className="text-purple-500" />}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Accent Color */}
                    <div>
                        <label className="text-[10px] font-bold text-light-secondary dark:text-dark-secondary uppercase tracking-widest mb-4 block">Accent Palette</label>
                        <div className="grid grid-cols-3 gap-3">
                            {accents.map(a => (
                                <button 
                                    key={a.color}
                                    onClick={() => setSettings({ ...settings, accentColor: a.color })}
                                    className="flex flex-col items-center gap-2 group"
                                >
                                    <div 
                                        className={`w-full aspect-square rounded-2xl transition-all flex items-center justify-center relative ${settings.accentColor === a.color ? 'ring-2 ring-offset-2 ring-offset-white dark:ring-offset-dark-sidebar scale-95' : 'hover:scale-105'}`}
                                        style={{ backgroundColor: a.color }}
                                    >
                                        {settings.accentColor === a.color && <Sparkles size={16} className="text-white animate-pulse" />}
                                    </div>
                                    <span className={`text-[9px] font-bold uppercase tracking-tighter ${settings.accentColor === a.color ? 'text-light-text dark:text-dark-text' : 'text-light-secondary dark:text-dark-secondary opacity-60'}`}>{a.name.split(' ')[1]}</span>
                                </button>
                            ))}
                        </div>
                    </div>
                </div>

                <div className="p-6 bg-light-hover/10 dark:bg-dark-hover/10 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <Zap size={14} className="text-yellow-500" />
                        <span className="text-[10px] font-bold uppercase tracking-widest opacity-60">Real-time Preview Active</span>
                    </div>
                    <button 
                        onClick={onClose}
                        className="px-6 py-2 rounded-xl bg-black dark:bg-white text-white dark:text-black text-xs font-bold hover:opacity-90 transition-all"
                    >
                        Apply Changes
                    </button>
                </div>
            </div>
        </div>
    );
};

export default ThemeEngine;
