import React, { useState } from 'react';
import { X, Layout, Sun, Moon, Brain, Heart, Palette, Trash2, Download, Database, Monitor, Type, User as UserIcon, Volume2, Sparkles, Globe, Shield, Lock, ChevronRight, ChevronLeft, Zap, Loader2, AlertTriangle } from 'lucide-react';
import { ChatSession, AppSettings } from '../types';
import { ACCENT_COLORS } from '../constants';
import AIFace from './AIFace';
import { getTranslation } from '../translations';

interface SettingsModalProps {
    isOpen: boolean;
    onClose: () => void;
    settings: AppSettings;
    onUpdateSettings: (newSettings: AppSettings) => void;
    onClearAllChats: () => void;
    onExportData: () => void;
    archivedSessions?: ChatSession[];
    onRestoreSession?: (id: string) => void;
    onPermanentDeleteSession?: (id: string) => void;
}

const LANGUAGES = [
    'English', 'Arabic', 'French'
];

const SettingsModal: React.FC<SettingsModalProps> = ({ 
    isOpen, onClose, settings, onUpdateSettings, onClearAllChats, onExportData,
    archivedSessions, onRestoreSession, onPermanentDeleteSession
}) => {
    const [activeTab, setActiveTab] = useState<'general' | 'personalization' | 'personas' | 'voice' | 'data' | 'permissions' | 'security' | 'diagnostics'>('general');
    const [showMobileDetail, setShowMobileDetail] = useState(false);
    const [diagResults, setDiagResults] = useState<{name: string, status: 'granted' | 'denied' | 'prompt' | 'unknown', error?: string}[]>([]);
    const [isRunningDiag, setIsRunningDiag] = useState(false);

    const runDiagnostics = async () => {
        setIsRunningDiag(true);
        const results: any[] = [];
        
        const checks = [
            { name: 'Microphone', permission: 'microphone' },
            { name: 'Camera', permission: 'camera' },
            { name: 'Geolocation', permission: 'geolocation' }
        ];

        for (const check of checks) {
            try {
                if (navigator.permissions && (navigator.permissions as any).query) {
                    const status = await navigator.permissions.query({ name: check.permission as any });
                    results.push({ name: check.name, status: status.state });
                } else {
                    results.push({ name: check.name, status: 'unknown', error: 'Permissions API not supported' });
                }
            } catch (e: any) {
                results.push({ name: check.name, status: 'unknown', error: e.message });
            }
        }

        // Check if in iframe
        const isIframe = window.self !== window.top;
        results.push({ name: 'Environment', status: isIframe ? 'denied' : 'granted', error: isIframe ? 'Running inside iframe (may block permissions)' : 'Running directly' });

        setDiagResults(results);
        setIsRunningDiag(false);
    };
    
    const t = (key: any) => getTranslation(settings.language || 'English', key);

    const PERMISSIONS_LIST = [
        { id: 'internet_access', label: t('internetAccess'), desc: t('internetAccessDesc') },
        { id: 'file_system_read', label: t('fileSystemRead'), desc: t('fileSystemReadDesc') },
        { id: 'file_system_write', label: t('fileSystemWrite'), desc: t('fileSystemWriteDesc') },
        { id: 'execute_code', label: t('executeCode'), desc: t('executeCodeDesc') },
        { id: 'access_camera', label: t('accessCamera'), desc: t('accessCameraDesc') },
        { id: 'access_microphone', label: t('accessMicrophone'), desc: t('accessMicrophoneDesc') },
        { id: 'access_location', label: t('accessLocation'), desc: t('accessLocationDesc') },
        { id: 'background_tasks', label: t('backgroundTasks'), desc: t('backgroundTasksDesc') },
        { id: 'notifications', label: t('notifications'), desc: t('notificationsDesc') },
        { id: 'auto_update', label: t('autoUpdate'), desc: t('autoUpdateDesc') },
        { id: 'data_collection', label: t('dataCollection'), desc: t('dataCollectionDesc') },
        { id: 'personalized_ads', label: t('personalizedAds'), desc: t('personalizedAdsDesc') },
        { id: 'third_party_plugins', label: t('thirdPartyPlugins'), desc: t('thirdPartyPluginsDesc') },
        { id: 'experimental_features', label: t('experimentalFeatures'), desc: t('experimentalFeaturesDesc') },
        { id: 'developer_mode', label: t('developerMode'), desc: t('developerModeDesc') },
        { id: 'voice_activation', label: t('voiceActivation'), desc: t('voiceActivationDesc') },
        { id: 'screen_recording', label: t('screenRecording'), desc: t('screenRecordingDesc') },
        { id: 'clipboard_access', label: t('clipboardAccess'), desc: t('clipboardAccessDesc') },
        { id: 'biometric_auth', label: t('biometricAuth'), desc: t('biometricAuthDesc') },
        { id: 'offline_mode', label: t('offlineMode'), desc: t('offlineModeDesc') },
        { id: 'cloud_sync', label: t('cloudSync'), desc: t('cloudSyncDesc') },
        { id: 'remote_access', label: t('remoteAccess'), desc: t('remoteAccessDesc') },
        { id: 'admin_privileges', label: t('adminPrivileges'), desc: t('adminPrivilegesDesc') },
    ];

    if (!isOpen) return null;

    const TabButton = ({ id, icon: Icon, label }: { id: typeof activeTab, icon: any, label: string }) => (
        <button 
            onClick={() => {
                setActiveTab(id);
                setShowMobileDetail(true);
            }}
            className={`flex items-center gap-3 px-4 py-3.5 rounded-2xl transition-all text-sm font-bold whitespace-nowrap w-full text-left ${
                activeTab === id 
                ? 'bg-light-hover dark:bg-[#141414] text-light-text dark:text-white shadow-sm' 
                : 'text-light-secondary dark:text-dark-secondary hover:bg-light-hover/50 dark:hover:bg-white/5 hover:text-light-text dark:hover:text-white'
            }`}
            style={activeTab === id ? { color: settings.accentColor } : {}}
        >
            <Icon size={20} />
            <span className="flex-1">{label}</span>
            <ChevronRight size={16} className="opacity-50 md:hidden" />
        </button>
    );

    return (
        <div className="fixed inset-0 z-[1000] bg-black/60 backdrop-blur-xl flex items-center justify-center p-0 md:p-6 animate-fade-in">
            <div className="w-full h-full md:h-auto md:max-w-4xl md:max-h-[85vh] bg-white dark:bg-[#0a0a0a] md:bg-white/40 md:dark:bg-[#0a0a0a]/40 md:backdrop-blur-3xl md:rounded-3xl shadow-2xl border-0 md:border md:border-light-border/20 md:border-white/10 overflow-hidden flex flex-col">
                {/* Header */}
                <div className="p-5 md:p-8 border-b border-light-border/20 dark:border-white/5 flex justify-between items-center bg-white/[0.02] shrink-0 safe-top">
                    <div className="flex items-center gap-3">
                        {showMobileDetail && (
                            <button onClick={() => setShowMobileDetail(false)} className="md:hidden p-2 -ml-2 hover:bg-light-hover dark:hover:bg-white/5 rounded-full transition-colors">
                                <ChevronLeft size={24} />
                            </button>
                        )}
                        <div>
                            <h2 className="text-xl md:text-3xl font-bold font-serif tracking-tight flex items-center gap-2 md:gap-3">
                                <Monitor size={24} className="md:w-7 md:h-7" style={{ color: settings.accentColor }} />
                                {showMobileDetail ? t(activeTab) : 'Settings'}
                            </h2>
                            {!showMobileDetail && <p className="hidden md:block text-sm text-light-secondary dark:text-dark-secondary mt-1 font-medium">Configure AuraOS preferences and system behaviors.</p>}
                        </div>
                    </div>
                    <button onClick={onClose} className="p-2 md:p-3 hover:bg-light-hover dark:hover:bg-white/5 rounded-full transition-colors">
                        <X size={24} />
                    </button>
                </div>

                <div className="flex flex-1 overflow-hidden relative">
                    {/* Sidebar Tabs */}
                    <div className={`
                        absolute inset-0 z-10 bg-light-main dark:bg-[#050505] md:relative md:inset-auto md:flex md:w-64 border-r border-light-border dark:border-white/5 p-4 flex-col gap-2 overflow-y-auto custom-scroll shrink-0 transition-transform duration-300
                        ${showMobileDetail ? '-translate-x-full md:translate-x-0' : 'translate-x-0'}
                    `}>
                        <TabButton id="general" icon={Layout} label={t('general')} />
                        <TabButton id="personalization" icon={Brain} label={t('personalization')} />
                        <TabButton id="personas" icon={UserIcon} label={t('personas')} />
                        <TabButton id="voice" icon={Volume2} label={t('voiceAudio')} />
                        <TabButton id="data" icon={Database} label={t('dataStorage')} />
                        <TabButton id="permissions" icon={Shield} label={t('permissionsAgentic')} />
                        <TabButton id="security" icon={Lock} label={t('security')} />
                        <TabButton id="diagnostics" icon={Shield} label="Diagnostics" />
                    </div>

                    {/* Content */}
                    <div className={`
                        flex-1 overflow-y-auto p-5 md:p-8 custom-scroll bg-light-main dark:bg-[#0a0a0a] transition-transform duration-300
                        ${showMobileDetail ? 'translate-x-0' : 'translate-x-full md:translate-x-0'}
                    `}>
                        {activeTab === 'general' && (
                        <div className="space-y-8">
                            {/* Language */}
                            <div className="space-y-3">
                                <label className="text-xs font-bold uppercase tracking-wider text-light-secondary dark:text-dark-secondary flex items-center gap-2">
                                    <Globe size={14} /> {t('language')}
                                </label>
                                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                                    {LANGUAGES.map(lang => (
                                        <button
                                            key={lang}
                                            onClick={() => onUpdateSettings({...settings, language: lang})}
                                            className={`px-3 py-2 rounded-xl text-sm transition-all border ${
                                                settings.language === lang 
                                                ? 'bg-light-hover dark:bg-[#141414] border-transparent font-medium' 
                                                : 'border-transparent hover:bg-light-hover dark:hover:bg-[#141414] text-light-secondary dark:text-dark-secondary'
                                            }`}
                                            style={settings.language === lang ? { color: settings.accentColor, borderColor: settings.accentColor } : {}}
                                        >
                                            {lang}
                                        </button>
                                    ))}
                                </div>
                            </div>
                            
                            <div className="h-[1px] bg-light-border dark:bg-dark-border" />

                            {/* Theme */}
                            <div className="space-y-3">
                                <label className="text-xs font-bold uppercase tracking-wider text-light-secondary dark:text-dark-secondary flex items-center gap-2">
                                    <Sun size={14} /> {t('appearance')}
                                </label>
                                <div className="grid grid-cols-2 gap-3">
                                    <button 
                                        onClick={() => onUpdateSettings({...settings, theme: 'light'})}
                                        className={`flex items-center justify-center gap-3 py-4 rounded-2xl border-2 transition-all ${
                                            settings.theme === 'light' 
                                            ? 'border-purple-500 bg-purple-50 dark:bg-purple-900/10 text-purple-600 dark:text-purple-400' 
                                            : 'border-transparent bg-light-hover dark:bg-[#141414] text-light-secondary dark:text-dark-secondary'
                                        }`}
                                        style={settings.theme === 'light' ? { borderColor: settings.accentColor, color: settings.accentColor } : {}}
                                    >
                                        <Sun size={20} />
                                        <span className="font-medium">{t('lightMode')}</span>
                                    </button>
                                    <button 
                                        onClick={() => onUpdateSettings({...settings, theme: 'dark'})}
                                        className={`flex items-center justify-center gap-3 py-4 rounded-2xl border-2 transition-all ${
                                            settings.theme === 'dark' 
                                            ? 'border-purple-500 bg-purple-50 dark:bg-purple-900/10 text-purple-600 dark:text-purple-400' 
                                            : 'border-transparent bg-light-hover dark:bg-[#141414] text-light-secondary dark:text-dark-secondary'
                                        }`}
                                        style={settings.theme === 'dark' ? { borderColor: settings.accentColor, color: settings.accentColor } : {}}
                                    >
                                        <Moon size={20} />
                                        <span className="font-medium">{t('darkMode')}</span>
                                    </button>
                                </div>
                            </div>

                            {/* Accent Color */}
                            <div className="space-y-3">
                                <label className="text-xs font-bold uppercase tracking-wider text-light-secondary dark:text-dark-secondary flex items-center gap-2">
                                    <Palette size={14} /> {t('accentColor')}
                                </label>
                                <div className="flex flex-wrap gap-3 p-4 bg-light-hover dark:bg-[#141414] rounded-2xl">
                                    {ACCENT_COLORS.map(color => (
                                        <button 
                                            key={color} 
                                            onClick={() => onUpdateSettings({...settings, accentColor: color})}
                                            className={`w-8 h-8 rounded-full transition-all transform hover:scale-110 relative flex items-center justify-center ${
                                                settings.accentColor === color ? 'scale-110 ring-2 ring-offset-2 ring-offset-light-main dark:ring-offset-dark-main' : ''
                                            }`}
                                            style={{ backgroundColor: color, boxShadow: settings.accentColor === color ? `0 0 10px ${color}` : 'none' }}
                                        >
                                            {settings.accentColor === color && <div className="w-2 h-2 bg-white rounded-full" />}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </div>
                    )}

                    {activeTab === 'personalization' && (
                        <div className="space-y-8">
                            {/* Creativity */}
                            <div className="space-y-4">
                                <div className="flex justify-between items-end">
                                    <label className="text-xs font-bold uppercase tracking-wider text-light-secondary dark:text-dark-secondary flex items-center gap-2">
                                        <Brain size={14} /> {t('creativity')}
                                    </label>
                                    <span className="text-sm font-mono bg-light-hover dark:bg-[#141414] px-2 py-1 rounded-lg" style={{ color: settings.accentColor }}>
                                        {settings.creativity.toFixed(1)}
                                    </span>
                                </div>
                                <div className="relative pt-1">
                                    <input 
                                        type="range" 
                                        min="0" max="1.5" step="0.1"
                                        value={settings.creativity}
                                        onChange={(e) => onUpdateSettings({...settings, creativity: parseFloat(e.target.value)})}
                                        className="w-full h-2 bg-light-hover dark:bg-[#141414] rounded-full appearance-none cursor-pointer"
                                        style={{ accentColor: settings.accentColor }}
                                    />
                                    <div className="flex justify-between text-[10px] text-light-secondary dark:text-dark-secondary mt-2 font-medium">
                                        <span>{t('precise')} (0.0)</span>
                                        <span>{t('balanced')} (0.7)</span>
                                        <span>{t('creative')} (1.5)</span>
                                    </div>
                                </div>
                                <p className="text-xs text-light-secondary dark:text-dark-secondary">
                                    {t('creativityDesc')}
                                </p>
                            </div>

                            <div className="h-[1px] bg-light-border dark:bg-dark-border" />

                            {/* Friendliness */}
                            <div className="space-y-4">
                                <div className="flex justify-between items-end">
                                    <label className="text-xs font-bold uppercase tracking-wider text-light-secondary dark:text-dark-secondary flex items-center gap-2">
                                        <Heart size={14} /> {t('friendliness')}
                                    </label>
                                    <span className="text-sm font-mono bg-light-hover dark:bg-[#141414] px-2 py-1 rounded-lg" style={{ color: settings.accentColor }}>
                                        {settings.friendliness.toFixed(1)}
                                    </span>
                                </div>
                                <div className="relative pt-1">
                                    <input 
                                        type="range" 
                                        min="0" max="1.0" step="0.1"
                                        value={settings.friendliness}
                                        onChange={(e) => onUpdateSettings({...settings, friendliness: parseFloat(e.target.value)})}
                                        className="w-full h-2 bg-light-hover dark:bg-[#141414] rounded-full appearance-none cursor-pointer"
                                        style={{ accentColor: settings.accentColor }}
                                    />
                                    <div className="flex justify-between text-[10px] text-light-secondary dark:text-dark-secondary mt-2 font-medium">
                                        <span>{t('robotic')} (0.0)</span>
                                        <span>{t('neutral')} (0.5)</span>
                                        <span>{t('enthusiastic')} (1.0)</span>
                                    </div>
                                </div>
                                <p className="text-xs text-light-secondary dark:text-dark-secondary">
                                    {t('friendlinessDesc')}
                                </p>
                            </div>

                            <div className="h-[1px] bg-light-border dark:bg-dark-border" />

                            {/* Memory */}
                            <div className="space-y-4">
                                <label className="text-xs font-bold uppercase tracking-wider text-light-secondary dark:text-dark-secondary flex items-center gap-2">
                                    <Brain size={14} /> {t('longTermMemory')}
                                </label>
                                <textarea
                                    value={settings.memory || ''}
                                    onChange={(e) => onUpdateSettings({...settings, memory: e.target.value})}
                                    placeholder={t('memoryPlaceholder')}
                                    className="w-full h-32 bg-light-hover dark:bg-[#141414] border border-light-border dark:border-white/5 rounded-2xl p-4 text-sm focus:outline-none focus:ring-1 transition-all resize-none"
                                    style={{ '--tw-ring-color': settings.accentColor } as React.CSSProperties}
                                />
                                <p className="text-xs text-light-secondary dark:text-dark-secondary">
                                    {t('memoryDesc')}
                                </p>
                            </div>
                        </div>
                    )}

                    {activeTab === 'personas' && (
                        <div className="space-y-6">
                             <div className="p-4 rounded-2xl bg-light-hover dark:bg-[#141414] border border-light-border dark:border-white/5">
                                <h3 className="text-sm font-bold mb-2 flex items-center gap-2">
                                    <UserIcon size={16} style={{ color: settings.accentColor }} /> 
                                    {t('customPersonas')}
                                </h3>
                                <p className="text-xs text-light-secondary dark:text-dark-secondary leading-relaxed mb-4">
                                    {t('customPersonasDesc')}
                                </p>
                                <button 
                                    className="px-4 py-2 rounded-full text-xs font-medium text-white transition-opacity hover:opacity-90"
                                    style={{ backgroundColor: settings.accentColor }}
                                >
                                    {t('createNewPersona')}
                                </button>
                            </div>
                        </div>
                    )}

                    {activeTab === 'voice' && (
                        <div className="space-y-8">
                            {/* Voice Preview Section */}
                            <div className="flex flex-col items-center justify-center p-8 rounded-[2rem] bg-light-sidebar dark:bg-[#141414] border border-light-border dark:border-white/5 relative overflow-hidden group">
                                <div className="absolute inset-0 bg-gradient-to-b from-transparent to-black/5 dark:to-black/20 pointer-events-none" />
                                <div className="relative z-10 scale-75 md:scale-100">
                                    <AIFace 
                                        voiceName={settings.voiceName} 
                                        state="speaking" 
                                        accentColor={settings.accentColor} 
                                        emotion="happy"
                                    />
                                </div>
                                <div className="mt-4 text-center relative z-10">
                                    <h3 className="text-lg font-bold" style={{ color: settings.accentColor }}>{settings.voiceName}</h3>
                                    <p className="text-xs text-light-secondary dark:text-dark-secondary mt-1">
                                        {t('voiceCompanionDesc')}
                                    </p>
                                </div>
                            </div>

                            <div className="space-y-4">
                                <label className="text-xs font-bold uppercase tracking-wider text-light-secondary dark:text-dark-secondary flex items-center gap-2">
                                    <Volume2 size={14} /> {t('aiVoiceSelection')}
                                </label>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    {(['Puck', 'Charon', 'Kore', 'Fenrir', 'Zephyr', 'Aoede', 'Eos', 'Orpheus', 'Hermes', 'Artemis', 'Dionysus'] as const).map((voice) => (
                                        <button
                                            key={voice}
                                            onClick={() => onUpdateSettings({ ...settings, voiceName: voice })}
                                            className={`flex items-center justify-between p-4 rounded-2xl border-2 transition-all ${
                                                settings.voiceName === voice
                                                    ? 'border-purple-500 bg-purple-50 dark:bg-purple-900/10 text-purple-600 dark:text-purple-400'
                                                    : 'border-transparent bg-light-hover dark:bg-[#141414] text-light-secondary dark:text-dark-secondary'
                                            }`}
                                            style={settings.voiceName === voice ? { borderColor: settings.accentColor, color: settings.accentColor } : {}}
                                        >
                                            <div className="flex items-center gap-3">
                                                <div className={`p-2 rounded-full ${settings.voiceName === voice ? 'bg-purple-500/20' : 'bg-black/5 dark:bg-white/5'}`}>
                                                    <Volume2 size={16} />
                                                </div>
                                                <span className="font-medium">{voice}</span>
                                            </div>
                                            {settings.voiceName === voice && (
                                                <div className="w-2 h-2 rounded-full" style={{ backgroundColor: settings.accentColor }} />
                                            )}
                                        </button>
                                    ))}
                                </div>
                                <p className="text-xs text-light-secondary dark:text-dark-secondary">
                                    {t('voiceSelectionDesc')}
                                </p>
                            </div>
                        </div>
                    )}

                    {activeTab === 'data' && (
                        <div className="space-y-6">
                            <div className="p-4 rounded-2xl bg-yellow-500/10 border border-yellow-500/20">
                                <h3 className="text-sm font-bold text-yellow-600 dark:text-yellow-400 mb-2 flex items-center gap-2">
                                    <Database size={16} /> {t('localStorageOnly')}
                                </h3>
                                <p className="text-xs text-light-secondary dark:text-dark-secondary leading-relaxed">
                                    {t('localStorageDesc')}
                                </p>
                            </div>

                            <div className="space-y-3">
                                <label className="text-xs font-bold uppercase tracking-wider text-light-secondary dark:text-dark-secondary">{t('actions')}</label>
                                
                                <button 
                                    onClick={onExportData}
                                    className="w-full flex items-center justify-between p-4 rounded-2xl bg-light-hover dark:bg-[#141414] hover:bg-light-border dark:hover:bg-white/5 transition-colors group"
                                >
                                    <div className="flex items-center gap-3">
                                        <div className="p-2 rounded-xl bg-blue-500/10 text-blue-500 group-hover:bg-blue-500 group-hover:text-white transition-colors">
                                            <Download size={18} />
                                        </div>
                                        <div className="text-left">
                                            <div className="font-medium text-sm">{t('exportData')}</div>
                                            <div className="text-xs text-light-secondary dark:text-dark-secondary">{t('exportDataDesc')}</div>
                                        </div>
                                    </div>
                                </button>

                                <button 
                                    onClick={() => {
                                        if (confirm(t('deleteHistoryConfirm'))) {
                                            onClearAllChats();
                                        }
                                    }}
                                    className="w-full flex items-center justify-between p-4 rounded-2xl bg-light-hover dark:bg-[#141414] hover:bg-red-500/10 dark:hover:bg-red-900/20 transition-colors group border border-transparent hover:border-red-500/50"
                                >
                                    <div className="flex items-center gap-3">
                                        <div className="p-2 rounded-xl bg-red-500/10 text-red-500 group-hover:bg-red-500 group-hover:text-white transition-colors">
                                            <Trash2 size={18} />
                                        </div>
                                        <div className="text-left">
                                            <div className="font-medium text-sm text-red-600 dark:text-red-400">{t('clearAllChats')}</div>
                                            <div className="text-xs text-light-secondary dark:text-dark-secondary">{t('clearAllChatsDesc')}</div>
                                        </div>
                                    </div>
                                </button>
                            </div>
                        </div>
                    )}
                    {activeTab === 'permissions' && (
                        <div className="space-y-6">
                            <div className="p-4 rounded-2xl bg-blue-500/10 border border-blue-500/20 mb-6">
                                <h3 className="text-sm font-bold text-blue-600 dark:text-blue-400 mb-2 flex items-center gap-2">
                                    <Shield size={16} /> {t('agentPermissions')}
                                </h3>
                                <p className="text-xs text-light-secondary dark:text-dark-secondary leading-relaxed">
                                    {t('agentPermissionsDesc')}
                                </p>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                {PERMISSIONS_LIST.map(perm => (
                                    <div key={perm.id} className="flex items-start gap-4 p-4 rounded-2xl bg-light-hover dark:bg-[#141414] hover:bg-light-border dark:hover:bg-white/5 transition-colors border border-transparent hover:border-black/10 dark:hover:border-white/10">
                                        <div className="pt-1">
                                            <input 
                                                type="checkbox"
                                                checked={settings.permissions?.[perm.id] || false}
                                                onChange={(e) => {
                                                    const newPermissions = { ...settings.permissions, [perm.id]: e.target.checked };
                                                    onUpdateSettings({ ...settings, permissions: newPermissions });
                                                }}
                                                className="w-5 h-5 rounded border-gray-300 text-purple-600 focus:ring-purple-500 cursor-pointer"
                                                style={{ accentColor: settings.accentColor }}
                                            />
                                        </div>
                                        <div>
                                            <div className="text-sm font-bold text-light-text dark:text-white mb-1">{perm.label}</div>
                                            <div className="text-xs text-light-secondary dark:text-dark-secondary leading-relaxed">{perm.desc}</div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {activeTab === 'security' && (
                        <div className="space-y-8">
                             {/* Deleted Chats */}
                             <div className="space-y-4">
                                <h3 className="text-sm font-bold uppercase tracking-wider text-light-secondary dark:text-dark-secondary flex items-center gap-2">
                                    <Trash2 size={14} /> {t('deletedChats')}
                                </h3>
                                <div className="bg-light-hover dark:bg-[#141414] rounded-2xl border border-light-border dark:border-white/5 overflow-hidden">
                                    {archivedSessions && archivedSessions.length > 0 ? (
                                        <div className="divide-y divide-light-border dark:divide-white/5">
                                            {archivedSessions.map(session => (
                                                <div key={session.id} className="p-4 flex items-center justify-between hover:bg-black/5 dark:hover:bg-white/5 transition-colors">
                                                    <div>
                                                        <div className="font-medium text-sm">{session.title}</div>
                                                        <div className="text-xs text-light-secondary dark:text-dark-secondary">{new Date(session.updatedAt).toLocaleDateString()}</div>
                                                    </div>
                                                    <div className="flex items-center gap-2">
                                                        <button 
                                                            onClick={() => onRestoreSession?.(session.id)}
                                                            className="p-2 hover:bg-green-500/10 text-green-500 rounded-lg transition-colors text-xs font-bold"
                                                        >
                                                            Restore
                                                        </button>
                                                        <button 
                                                            onClick={() => onPermanentDeleteSession?.(session.id)}
                                                            className="p-2 hover:bg-red-500/10 text-red-500 rounded-lg transition-colors"
                                                        >
                                                            <X size={14} />
                                                        </button>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    ) : (
                                        <div className="p-8 text-center text-light-secondary dark:text-dark-secondary text-sm">
                                            No deleted chats found.
                                        </div>
                                    )}
                                </div>
                             </div>

                             <div className="h-[1px] bg-light-border dark:bg-dark-border" />

                             {/* Blocked Prompts */}
                             <div className="space-y-4">
                                <h3 className="text-sm font-bold uppercase tracking-wider text-light-secondary dark:text-dark-secondary flex items-center gap-2">
                                    <Lock size={14} /> {t('blockedPrompts')}
                                </h3>
                                <div className="flex gap-2">
                                    <input 
                                        type="text" 
                                        placeholder="Enter phrase to block..." 
                                        className="flex-1 bg-light-hover dark:bg-[#141414] border border-light-border dark:border-white/5 rounded-xl px-4 py-2 text-sm focus:outline-none focus:border-black/20 dark:focus:border-white/20"
                                        onKeyDown={(e) => {
                                            if (e.key === 'Enter') {
                                                const val = (e.target as HTMLInputElement).value.trim();
                                                if (val) {
                                                    const current = settings.security?.blockedPrompts || [];
                                                    if (!current.includes(val)) {
                                                        onUpdateSettings({
                                                            ...settings,
                                                            security: {
                                                                ...settings.security,
                                                                blockedPrompts: [...current, val],
                                                                blockedFeatures: settings.security?.blockedFeatures || {}
                                                            }
                                                        });
                                                    }
                                                    (e.target as HTMLInputElement).value = '';
                                                }
                                            }
                                        }}
                                    />
                                </div>
                                <div className="flex flex-wrap gap-2">
                                    {settings.security?.blockedPrompts?.map(prompt => (
                                        <div key={prompt} className="px-3 py-1 bg-red-500/10 text-red-500 rounded-lg text-xs font-medium flex items-center gap-2">
                                            {prompt}
                                            <button 
                                                onClick={() => {
                                                    const current = settings.security?.blockedPrompts || [];
                                                    onUpdateSettings({
                                                        ...settings,
                                                        security: {
                                                            ...settings.security,
                                                            blockedPrompts: current.filter(p => p !== prompt),
                                                            blockedFeatures: settings.security?.blockedFeatures || {}
                                                        }
                                                    });
                                                }}
                                                className="hover:text-red-700"
                                            >
                                                <X size={12} />
                                            </button>
                                        </div>
                                    ))}
                                </div>
                             </div>

                             <div className="h-[1px] bg-light-border dark:bg-dark-border" />

                             {/* Blocked Features */}
                             <div className="space-y-4">
                                <h3 className="text-sm font-bold uppercase tracking-wider text-light-secondary dark:text-dark-secondary flex items-center gap-2">
                                    <Layout size={14} /> {t('blockedFeatures')}
                                </h3>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    {['Voice Mode', 'Imagine Mode', 'Canvas', 'Agent Mode', 'Sidebar'].map(feature => (
                                        <div key={feature} className="flex items-center justify-between p-3 rounded-xl bg-light-hover dark:bg-[#141414] border border-light-border dark:border-white/5">
                                            <span className="text-sm font-medium">{feature}</span>
                                            <input 
                                                type="checkbox"
                                                checked={settings.security?.blockedFeatures?.[feature] || false}
                                                onChange={(e) => {
                                                    onUpdateSettings({
                                                        ...settings,
                                                        security: {
                                                            ...settings.security,
                                                            blockedPrompts: settings.security?.blockedPrompts || [],
                                                            blockedFeatures: {
                                                                ...settings.security?.blockedFeatures,
                                                                [feature]: e.target.checked
                                                            }
                                                        }
                                                    });
                                                }}
                                                className="w-4 h-4 rounded border-gray-300 text-red-600 focus:ring-red-500 cursor-pointer"
                                            />
                                        </div>
                                    ))}
                                </div>
                             </div>
                        </div>
                    )}
                    {activeTab === 'diagnostics' && (
                        <div className="space-y-6">
                            <div className="p-6 rounded-3xl bg-purple-500/5 border border-purple-500/10">
                                <h3 className="text-lg font-bold mb-2 flex items-center gap-2">
                                    <Shield size={20} className="text-purple-500" />
                                    System Diagnostics
                                </h3>
                                <p className="text-sm text-light-secondary dark:text-dark-secondary mb-6">
                                    Check if your browser and environment are correctly configured for all features.
                                </p>

                                <button 
                                    onClick={runDiagnostics}
                                    disabled={isRunningDiag}
                                    className="px-6 py-3 bg-purple-500 text-white rounded-xl font-bold text-sm hover:bg-purple-600 transition-all disabled:opacity-50 flex items-center gap-2"
                                >
                                    {isRunningDiag ? <Loader2 size={16} className="animate-spin" /> : <Zap size={16} />}
                                    Run System Check
                                </button>
                            </div>

                            {diagResults.length > 0 && (
                                <div className="space-y-3">
                                    {diagResults.map(res => (
                                        <div key={res.name} className="p-4 rounded-2xl bg-light-hover dark:bg-[#141414] border border-light-border/10 dark:border-white/5 flex items-center justify-between">
                                            <div className="flex items-center gap-3">
                                                <div className={`w-2 h-2 rounded-full ${
                                                    res.status === 'granted' ? 'bg-green-500 shadow-[0_0_10px_rgba(34,197,94,0.5)]' : 
                                                    res.status === 'denied' ? 'bg-red-500 shadow-[0_0_10px_rgba(239,68,68,0.5)]' : 
                                                    'bg-amber-500 shadow-[0_0_10px_rgba(245,158,11,0.5)]'
                                                }`} />
                                                <div>
                                                    <div className="text-sm font-bold">{res.name}</div>
                                                    {res.error && <div className="text-[10px] text-light-secondary dark:text-dark-secondary">{res.error}</div>}
                                                </div>
                                            </div>
                                            <div className={`text-[10px] font-bold uppercase tracking-wider px-2 py-1 rounded-lg ${
                                                res.status === 'granted' ? 'bg-green-500/10 text-green-500' : 
                                                res.status === 'denied' ? 'bg-red-500/10 text-red-500' : 
                                                'bg-amber-500/10 text-amber-500'
                                            }`}>
                                                {res.status}
                                            </div>
                                        </div>
                                    ))}
                                    
                                    {diagResults.some(r => r.status === 'denied') && (
                                        <div className="p-4 rounded-2xl bg-red-500/5 border border-red-500/10 mt-4">
                                            <div className="text-xs font-bold text-red-600 dark:text-red-400 mb-1 flex items-center gap-2">
                                                <AlertTriangle size={14} />
                                                Issues Detected
                                            </div>
                                            <p className="text-[11px] text-light-secondary dark:text-dark-secondary leading-relaxed">
                                                Some permissions are blocked. If you are in the preview window, try clicking <strong>Open in New Tab</strong> in the top right corner of the preview to fix permission issues.
                                            </p>
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    )}
                </div>
                </div>

                {/* Footer */}
                <div className="p-5 md:p-6 border-t border-light-border dark:border-white/5 bg-white/[0.02] flex justify-end shrink-0 safe-bottom">
                    <button 
                        onClick={onClose}
                        className="w-full md:w-auto px-8 py-3.5 md:py-3 rounded-2xl md:rounded-xl font-bold text-white shadow-lg hover:opacity-90 transition-all active:scale-95"
                        style={{ backgroundColor: settings.accentColor }}
                    >
                        {t('done')}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default SettingsModal;
