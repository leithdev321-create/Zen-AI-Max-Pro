
import React from 'react';
import { X, Activity, Zap, Cpu, Database, Globe, ShieldCheck } from 'lucide-react';

interface PulseProps {
    onClose: () => void;
}

const Pulse: React.FC<PulseProps> = ({ onClose }) => {
    const metrics = [
        { label: 'Neural Load', value: '12%', icon: Cpu, color: 'text-blue-500', bg: 'bg-blue-500/10' },
        { label: 'API Latency', value: '42ms', icon: Zap, color: 'text-yellow-500', bg: 'bg-yellow-500/10' },
        { label: 'Memory Usage', value: '1.2GB', icon: Database, color: 'text-purple-500', bg: 'bg-purple-500/10' },
        { label: 'Global Nodes', value: '14', icon: Globe, color: 'text-emerald-500', bg: 'bg-emerald-500/10' },
    ];

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-black/60 backdrop-blur-md" onClick={onClose}></div>
            <div className="relative w-full max-w-2xl bg-white dark:bg-dark-sidebar rounded-3xl shadow-2xl border border-light-border/20 dark:border-dark-border/20 flex flex-col overflow-hidden animate-slide-up">
                <div className="p-6 border-b border-light-border/10 dark:border-dark-border/10 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="p-3 rounded-2xl bg-emerald-500/10 text-emerald-500">
                            <Activity size={24} />
                        </div>
                        <div>
                            <h2 className="text-xl font-bold tracking-tight">System Pulse</h2>
                            <p className="text-[10px] text-light-secondary dark:text-dark-secondary font-bold uppercase tracking-widest opacity-60">Real-time Performance Metrics</p>
                        </div>
                    </div>
                    <button onClick={onClose} className="p-2 hover:bg-light-hover dark:hover:bg-dark-hover rounded-xl transition-all">
                        <X size={20} />
                    </button>
                </div>

                <div className="p-8 space-y-8">
                    <div className="grid grid-cols-2 gap-4">
                        {metrics.map(m => (
                            <div key={m.label} className="p-6 rounded-2xl bg-light-hover/30 dark:bg-dark-hover/30 border border-light-border/10 dark:border-dark-border/10 flex flex-col gap-4">
                                <div className="flex items-center justify-between">
                                    <div className={`p-2 rounded-lg ${m.bg} ${m.color}`}>
                                        <m.icon size={18} />
                                    </div>
                                    <ShieldCheck size={14} className="text-emerald-500 opacity-40" />
                                </div>
                                <div>
                                    <p className="text-[10px] font-bold text-light-secondary dark:text-dark-secondary uppercase tracking-widest mb-1">{m.label}</p>
                                    <p className="text-2xl font-bold tracking-tight">{m.value}</p>
                                </div>
                                <div className="w-full h-1 bg-light-border/10 dark:border-dark-border/10 rounded-full overflow-hidden">
                                    <div className={`h-full ${m.color.replace('text', 'bg')} animate-pulse`} style={{ width: m.value.includes('%') ? m.value : '40%' }}></div>
                                </div>
                            </div>
                        ))}
                    </div>

                    <div className="p-6 rounded-2xl bg-black dark:bg-dark-main text-white relative overflow-hidden">
                        <div className="absolute top-0 right-0 p-4 opacity-10">
                            <Activity size={80} />
                        </div>
                        <div className="relative z-10">
                            <h4 className="text-sm font-bold mb-2 flex items-center gap-2">
                                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping"></span>
                                Neural Engine Status: Optimal
                            </h4>
                            <p className="text-xs text-white/60 leading-relaxed">
                                All subsystems are operating within normal parameters. Zen 3.1 Pro is currently processing requests with 99.98% accuracy.
                            </p>
                        </div>
                    </div>
                </div>

                <div className="p-4 bg-light-hover/10 dark:bg-dark-hover/10 text-center border-t border-light-border/10 dark:border-dark-border/10">
                    <p className="text-[10px] font-bold text-light-secondary dark:text-dark-secondary uppercase tracking-[0.2em]">Last Sync: Just Now</p>
                </div>
            </div>
        </div>
    );
};

export default Pulse;
