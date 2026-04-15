import React, { useState } from 'react';
import { X, User as UserIcon, Globe, Calendar, Tag, Info, Heart } from 'lucide-react';
import { User } from '../types';

interface UserProfileModalProps {
    isOpen: boolean;
    onClose: () => void;
    user: User;
    onUpdateUser: (updatedUser: User) => void;
    accentColor: string;
}

const UserProfileModal: React.FC<UserProfileModalProps> = ({ 
    isOpen, onClose, user, onUpdateUser, accentColor 
}) => {
    const [formData, setFormData] = useState({
        name: user.name || '',
        nickname: user.nickname || '',
        country: user.country || '',
        age: user.age || ''
    });

    if (!isOpen) return null;

    const handleSave = () => {
        onUpdateUser({
            ...user,
            ...formData
        });
        onClose();
    };

    return (
        <div className="fixed inset-0 z-[1000] bg-black/60 backdrop-blur-xl flex items-center justify-center p-0 md:p-4 animate-fade-in">
            <div className="w-full h-full md:h-auto md:max-w-md bg-light-main dark:bg-dark-sidebar md:rounded-[2rem] shadow-2xl border-0 md:border md:border-light-border md:dark:border-dark-border overflow-hidden flex flex-col max-h-full md:max-h-[90vh]">
                {/* Header */}
                <div className="p-5 md:p-6 border-b border-light-border dark:border-dark-border flex justify-between items-center bg-light-sidebar dark:bg-dark-input/50 safe-top">
                    <h2 className="text-xl font-bold flex items-center gap-2">
                        <UserIcon size={20} style={{ color: accentColor }} />
                        User Profile
                    </h2>
                    <button onClick={onClose} className="p-2 hover:bg-light-hover dark:hover:bg-dark-hover rounded-full transition-colors">
                        <X size={20} />
                    </button>
                </div>

                {/* Content */}
                <div className="flex-1 overflow-y-auto p-5 md:p-6 space-y-6 custom-scroll bg-light-main dark:bg-dark-main">
                    {/* Name */}
                    <div className="space-y-2">
                        <label className="text-xs font-bold uppercase tracking-wider text-light-secondary dark:text-dark-secondary flex items-center gap-2">
                            <UserIcon size={14} /> Full Name
                        </label>
                        <input 
                            type="text"
                            value={formData.name}
                            onChange={(e) => setFormData({...formData, name: e.target.value})}
                            placeholder="Your full name"
                            className="w-full bg-light-hover dark:bg-dark-input border border-light-border dark:border-dark-border rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 transition-all"
                            style={{ '--tw-ring-color': accentColor } as React.CSSProperties}
                        />
                    </div>

                    {/* Nickname */}
                    <div className="space-y-2">
                        <label className="text-xs font-bold uppercase tracking-wider text-light-secondary dark:text-dark-secondary flex items-center gap-2">
                            <Tag size={14} /> Nickname
                        </label>
                        <input 
                            type="text"
                            value={formData.nickname}
                            onChange={(e) => setFormData({...formData, nickname: e.target.value})}
                            placeholder="How should we call you?"
                            className="w-full bg-light-hover dark:bg-dark-input border border-light-border dark:border-dark-border rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 transition-all"
                            style={{ '--tw-ring-color': accentColor } as React.CSSProperties}
                        />
                    </div>

                    {/* Country */}
                    <div className="space-y-2">
                        <label className="text-xs font-bold uppercase tracking-wider text-light-secondary dark:text-dark-secondary flex items-center gap-2">
                            <Globe size={14} /> Country
                        </label>
                        <input 
                            type="text"
                            value={formData.country}
                            onChange={(e) => setFormData({...formData, country: e.target.value})}
                            placeholder="e.g. United States"
                            className="w-full bg-light-hover dark:bg-dark-input border border-light-border dark:border-dark-border rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 transition-all"
                            style={{ '--tw-ring-color': accentColor } as React.CSSProperties}
                        />
                    </div>

                    {/* Age (DOB) */}
                    <div className="space-y-2">
                        <label className="text-xs font-bold uppercase tracking-wider text-light-secondary dark:text-dark-secondary flex items-center gap-2">
                            <Calendar size={14} /> Date of Birth
                        </label>
                        <input 
                            type="date"
                            value={formData.age}
                            min="1890-05-30"
                            max="2024-05-30"
                            onChange={(e) => setFormData({...formData, age: e.target.value})}
                            className="w-full bg-light-hover dark:bg-dark-input border border-light-border dark:border-dark-border rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 transition-all"
                            style={{ '--tw-ring-color': accentColor } as React.CSSProperties}
                        />
                        <p className="text-[10px] text-light-secondary dark:text-dark-secondary">
                            Allowed range: 30 May 1890 to 30 May 2024
                        </p>
                    </div>

                    {/* About the App */}
                    <div className="pt-4 border-t border-light-border dark:border-dark-border">
                        <div className="p-4 rounded-2xl bg-light-sidebar dark:bg-dark-input/50 border border-light-border dark:border-dark-border">
                            <h3 className="text-xs font-bold uppercase tracking-wider text-light-secondary dark:text-dark-secondary flex items-center gap-2 mb-3">
                                <Info size={14} /> About the App
                            </h3>
                            <div className="flex flex-col gap-2">
                                <div className="flex items-center gap-2 text-sm font-medium">
                                    <Heart size={14} className="text-red-500 fill-current" />
                                    <span>Made by Layth Bouchia</span>
                                </div>
                                <p className="text-xs text-light-secondary dark:text-dark-secondary leading-relaxed">
                                    A powerful AI assistant designed for creativity, productivity, and seamless interaction.
                                </p>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Footer */}
                <div className="p-5 md:p-6 border-t border-light-border dark:border-dark-border bg-light-sidebar dark:bg-dark-input/50 flex flex-col md:flex-row justify-end gap-3 safe-bottom">
                    <button 
                        onClick={onClose}
                        className="w-full md:w-auto px-6 py-3 rounded-full font-semibold text-light-secondary dark:text-dark-secondary hover:bg-light-hover dark:hover:bg-dark-hover transition-all"
                    >
                        Cancel
                    </button>
                    <button 
                        onClick={handleSave}
                        className="w-full md:w-auto px-6 py-3 rounded-full font-semibold text-white shadow-lg hover:opacity-90 transition-all active:scale-95"
                        style={{ backgroundColor: accentColor }}
                    >
                        Save Profile
                    </button>
                </div>
            </div>
        </div>
    );
};

export default UserProfileModal;
