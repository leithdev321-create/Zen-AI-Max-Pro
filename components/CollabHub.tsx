
import React, { useState, useEffect } from 'react';
import { Users, MessageSquare, Shield, Activity, Zap, Globe, Cpu } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface CollabHubProps {
    isOpen: boolean;
    onClose: () => void;
    accentColor: string;
    onInviteAgent: () => void;
}

export const CollabHub: React.FC<CollabHubProps> = ({ isOpen, onClose, accentColor, onInviteAgent }) => {
    const [activeUsers, setActiveUsers] = useState([
        { id: 1, name: 'Zen Core', status: 'Active', color: '#10a37f', role: 'System' },
        { id: 2, name: 'User', status: 'Online', color: accentColor, role: 'Owner' },
        { id: 3, name: 'Agent Alpha', status: 'Processing', color: '#3b82f6', role: 'Worker' },
    ]);

    const [logs, setLogs] = useState<string[]>([]);

    useEffect(() => {
        if (isOpen) {
            const interval = setInterval(() => {
                const newLog = [
                    "Synchronizing neural weights...",
                    "Optimizing collaborative workspace...",
                    "Agent Alpha: Analyzing current context...",
                    "Zen Core: Monitoring system health...",
                    "Establishing secure P2P tunnel...",
                    "Latency optimized: 12ms",
                    "Workspace state: Consistent",
                ][Math.floor(Math.random() * 7)];
                setLogs(prev => [newLog, ...prev].slice(0, 10));
            }, 3000);
            return () => clearInterval(interval);
        }
    }, [isOpen]);

    return (
        <AnimatePresence>
            {isOpen && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
                    <motion.div 
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={onClose}
                        className="absolute inset-0 bg-black/80 backdrop-blur-md"
                    />
                    <motion.div 
                        initial={{ scale: 0.9, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        exit={{ scale: 0.9, opacity: 0 }}
                        className="relative w-full max-w-4xl h-[80vh] bg-white dark:bg-[#0a0a0a] border border-light-border dark:border-dark-border rounded-[2.5rem] shadow-2xl overflow-hidden flex flex-col"
                    >
                        {/* Header */}
                        <div className="p-8 border-b border-light-border dark:border-dark-border flex items-center justify-between">
                            <div className="flex items-center gap-4">
                                <div 
                                    className="p-3 rounded-2xl"
                                    style={{ backgroundColor: `${accentColor}20`, color: accentColor }}
                                >
                                    <Users size={28} />
                                </div>
                                <div>
                                    <h2 className="text-2xl font-black tracking-tight text-light-text dark:text-dark-text">Collaboration Hub</h2>
                                    <p className="text-sm text-gray-500 font-medium">Real-time multi-agent environment</p>
                                </div>
                            </div>
                            <div className="flex items-center gap-2">
                                <div className="flex items-center gap-2 px-4 py-2 bg-green-500/10 text-green-500 rounded-full text-xs font-bold uppercase tracking-widest">
                                    <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                                    Live
                                </div>
                                <button 
                                    onClick={onClose}
                                    className="p-2 hover:bg-gray-100 dark:hover:bg-white/5 rounded-full transition-colors"
                                >
                                    <Zap size={20} className="text-gray-500" />
                                </button>
                            </div>
                        </div>

                        {/* Content */}
                        <div className="flex-1 overflow-hidden flex">
                            {/* Sidebar: Users */}
                            <div className="w-72 border-r border-light-border dark:border-dark-border p-6 overflow-y-auto">
                                <h3 className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-6">Active Participants</h3>
                                <div className="space-y-4">
                                    {activeUsers.map(user => (
                                        <div key={user.id} className="flex items-center gap-3 p-3 rounded-2xl bg-gray-50 dark:bg-white/5 border border-transparent hover:border-light-border dark:hover:border-dark-border transition-all">
                                            <div 
                                                className="w-10 h-10 rounded-xl flex items-center justify-center text-white font-bold"
                                                style={{ backgroundColor: user.color }}
                                            >
                                                {user.name[0]}
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <div className="text-sm font-bold text-light-text dark:text-dark-text truncate">{user.name}</div>
                                                <div className="text-[10px] text-gray-500 flex items-center gap-1">
                                                    <span className="w-1.5 h-1.5 rounded-full bg-green-500" />
                                                    {user.status}
                                                </div>
                                            </div>
                                            <div className="text-[10px] font-black text-gray-400 uppercase">{user.role}</div>
                                        </div>
                                    ))}
                                </div>
                                
                                <button 
                                    onClick={onInviteAgent}
                                    className="w-full mt-6 p-4 rounded-2xl border-2 border-dashed border-light-border dark:border-dark-border text-gray-400 hover:text-light-text dark:hover:text-dark-text hover:border-accent transition-all flex items-center justify-center gap-2 text-sm font-bold"
                                >
                                    <Users size={16} />
                                    Invite Agent
                                </button>
                            </div>

                            {/* Main: Activity Feed */}
                            <div className="flex-1 flex flex-col p-8 bg-gray-50/50 dark:bg-black/20">
                                <div className="grid grid-cols-3 gap-6 mb-8">
                                    {[
                                        { label: 'Network Load', value: '14%', icon: Globe, color: '#3b82f6' },
                                        { label: 'Compute Power', value: '8.4 TFLOPS', icon: Cpu, color: '#a855f7' },
                                        { label: 'Security Level', value: 'Maximum', icon: Shield, color: '#10a37f' },
                                    ].map((stat, i) => (
                                        <div key={i} className="p-6 rounded-3xl bg-white dark:bg-[#1a1a1a] border border-light-border dark:border-dark-border shadow-sm">
                                            <div className="flex items-center gap-3 mb-2">
                                                <stat.icon size={16} style={{ color: stat.color }} />
                                                <span className="text-[10px] font-bold uppercase tracking-widest text-gray-400">{stat.label}</span>
                                            </div>
                                            <div className="text-xl font-black text-light-text dark:text-dark-text">{stat.value}</div>
                                        </div>
                                    ))}
                                </div>

                                <div className="flex-1 flex flex-col rounded-[2rem] bg-white dark:bg-[#1a1a1a] border border-light-border dark:border-dark-border overflow-hidden shadow-xl">
                                    <div className="p-4 border-b border-light-border dark:border-dark-border flex items-center gap-2">
                                        <Activity size={14} className="text-accent" />
                                        <span className="text-xs font-bold uppercase tracking-widest text-gray-400">System Activity Stream</span>
                                    </div>
                                    <div className="flex-1 p-6 font-mono text-xs space-y-3 overflow-y-auto">
                                        {logs.map((log, i) => (
                                            <motion.div 
                                                initial={{ opacity: 0, x: -10 }}
                                                animate={{ opacity: 1, x: 0 }}
                                                key={i} 
                                                className="flex gap-4"
                                            >
                                                <span className="text-gray-400">[{new Date().toLocaleTimeString()}]</span>
                                                <span className="text-light-text dark:text-dark-text">{log}</span>
                                            </motion.div>
                                        ))}
                                        {logs.length === 0 && (
                                            <div className="h-full flex items-center justify-center text-gray-400 italic">
                                                Initializing collaborative stream...
                                            </div>
                                        )}
                                    </div>
                                    <div className="p-4 bg-gray-50 dark:bg-white/5 border-t border-light-border dark:border-dark-border flex items-center gap-3">
                                        <div className="w-2 h-2 rounded-full bg-accent animate-pulse" />
                                        <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">End-to-end encrypted channel active</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    );
};
