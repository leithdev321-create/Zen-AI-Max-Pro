
import React, { useState } from 'react';
import { X, FolderLock, FolderPlus, Folder, MoreVertical, Trash2, Edit2, Search, Plus, MessageSquare } from 'lucide-react';
import { ChatSession } from '../types';

interface VaultProps {
    onClose: () => void;
    sessions: ChatSession[];
    folders: {id: string, name: string}[];
    setFolders: (folders: {id: string, name: string}[]) => void;
    onSelectSession: (id: string) => void;
    accentColor: string;
}

const Vault: React.FC<VaultProps> = ({ onClose, sessions, folders, setFolders, onSelectSession, accentColor }) => {
    const [search, setSearch] = useState('');
    const [activeFolderId, setActiveFolderId] = useState<string | null>(null);

    const handleAddFolder = () => {
        const name = window.prompt('Enter folder name:');
        if (name) {
            setFolders([...folders, { id: Date.now().toString(), name }]);
        }
    };

    const filteredSessions = sessions.filter(s => 
        (activeFolderId ? s.folderId === activeFolderId : true) &&
        s.title.toLowerCase().includes(search.toLowerCase())
    );

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-black/60 backdrop-blur-md" onClick={onClose}></div>
            <div className="relative w-full max-w-5xl h-[80vh] bg-white dark:bg-dark-sidebar rounded-3xl shadow-2xl border border-light-border/20 dark:border-dark-border/20 flex overflow-hidden animate-slide-up">
                {/* Sidebar */}
                <div className="w-64 border-r border-light-border/10 dark:border-dark-border/10 flex flex-col bg-light-hover/10 dark:bg-dark-hover/10">
                    <div className="p-6 border-b border-light-border/10 dark:border-dark-border/10 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <FolderLock size={20} className="text-purple-500" />
                            <span className="font-bold text-sm tracking-tight">Vault</span>
                        </div>
                        <button onClick={handleAddFolder} className="p-1.5 hover:bg-light-hover dark:hover:bg-dark-hover rounded-lg transition-all text-light-secondary dark:text-dark-secondary">
                            <FolderPlus size={18} />
                        </button>
                    </div>
                    <div className="flex-1 overflow-y-auto p-3 space-y-1 custom-scroll">
                        <button 
                            onClick={() => setActiveFolderId(null)}
                            className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm transition-all text-left ${!activeFolderId ? 'bg-purple-500/10 text-purple-500 font-bold' : 'text-light-secondary dark:text-dark-secondary hover:bg-light-hover dark:hover:bg-dark-hover'}`}
                        >
                            <Folder size={16} />
                            <span>All Sessions</span>
                        </button>
                        {folders.map(f => (
                            <button 
                                key={f.id}
                                onClick={() => setActiveFolderId(f.id)}
                                className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm transition-all text-left ${activeFolderId === f.id ? 'bg-purple-500/10 text-purple-500 font-bold' : 'text-light-secondary dark:text-dark-secondary hover:bg-light-hover dark:hover:bg-dark-hover'}`}
                            >
                                <Folder size={16} />
                                <span className="truncate">{f.name}</span>
                            </button>
                        ))}
                    </div>
                </div>

                {/* Main Content */}
                <div className="flex-1 flex flex-col">
                    <div className="p-6 border-b border-light-border/10 dark:border-dark-border/10 flex items-center justify-between">
                        <div className="relative flex-1 max-w-md">
                            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-light-secondary dark:text-dark-secondary" />
                            <input 
                                type="text"
                                placeholder="Search in vault..."
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                className="w-full bg-light-hover/50 dark:bg-dark-hover/50 border border-light-border/10 dark:border-dark-border/10 rounded-xl py-2 pl-10 pr-4 text-xs focus:outline-none focus:ring-1 focus:ring-purple-500/50 transition-all"
                            />
                        </div>
                        <button onClick={onClose} className="p-2 hover:bg-light-hover dark:hover:bg-dark-hover rounded-xl transition-all ml-4">
                            <X size={20} />
                        </button>
                    </div>

                    <div className="flex-1 overflow-y-auto p-6 custom-scroll">
                        {filteredSessions.length === 0 ? (
                            <div className="h-full flex flex-col items-center justify-center text-light-secondary dark:text-dark-secondary gap-4 opacity-40">
                                <FolderLock size={64} />
                                <p className="text-sm font-medium">No sessions found in this folder</p>
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                {filteredSessions.map(session => (
                                    <button 
                                        key={session.id}
                                        onClick={() => { onSelectSession(session.id); onClose(); }}
                                        className="flex flex-col items-start p-4 rounded-2xl border border-light-border/10 dark:border-dark-border/10 hover:border-purple-500/30 hover:bg-purple-500/5 transition-all group text-left"
                                    >
                                        <div className="flex items-center justify-between w-full mb-3">
                                            <div className="p-2 rounded-lg bg-light-hover dark:bg-dark-hover group-hover:bg-purple-500/10 group-hover:text-purple-500 transition-all">
                                                <MessageSquare size={16} />
                                            </div>
                                            <span className="text-[10px] font-bold text-light-secondary dark:text-dark-secondary opacity-40">{new Date(session.updatedAt).toLocaleDateString()}</span>
                                        </div>
                                        <h4 className="font-bold text-sm mb-1 line-clamp-1 group-hover:text-purple-500 transition-colors">{session.title}</h4>
                                        <p className="text-[10px] text-light-secondary dark:text-dark-secondary line-clamp-2 opacity-60">
                                            {session.preview || 'No messages yet'}
                                        </p>
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Vault;
