
import React, { useState, useEffect, useRef, useMemo } from 'react';
import ReactMarkdown from 'react-markdown';
import Sidebar from './components/Sidebar';
import InputArea from './components/InputArea';
import AuthScreen from './components/AuthScreen';
import FloatingUI from './components/FloatingUI';
import { PERSONAS, TOOLS, IMPROVE_TOOLS, ACCENT_COLORS, GENERAL_SUGGESTIONS } from './constants';
import { streamGeminiResponse, generateImage, generateSpeech, generateVideo, generateHighQualityVideo, generateFreeVideoFrames, generateApp, editApp, improvePrompt } from './services/geminiService';
import { Message, ChatSession, Persona, AppSettings, User } from './types';
import { getTranslation } from './translations';
import * as LucideIcons from 'lucide-react';
import { 
    Menu, Settings as SettingsIcon, X, Sparkles, Heart, ChevronDown, Check, Brain, 
    Sun, Moon, Zap, AlertTriangle, Wrench, MoreHorizontal, PanelLeftOpen, Save, 
    Search, Code2, Briefcase, BookOpen, PenTool, Smile, FileText, FileType, 
    FileCode, Globe, Layout, Palette, Mail, Copy, Edit2, 
    ChevronRight, Maximize2, PlusCircle, Trash2, UserPlus, ArrowRight, Volume2, Square, Terminal,
    ShieldCheck, Activity, Database, Layers, Cpu, Box, Share2, Download, ExternalLink, RefreshCw
} from 'lucide-react';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus, vs } from 'react-syntax-highlighter/dist/esm/styles/prism';
import remarkGfm from 'remark-gfm';

import SettingsModal from './components/SettingsModal';
import ExploreToolsModal from './components/ExploreToolsModal';
import ImagineView from './components/ImagineView';
import VoiceModeView from './components/VoiceModeView';
import UserProfileModal from './components/UserProfileModal';
import CanvasView from './components/CanvasView';
import WorkspaceView from './components/WorkspaceView';
import PageView from './components/PageView';
import AgentView from './components/AgentView';
import AppCreatorView from './components/AppCreatorView';
import Screensaver from './components/Screensaver';
import ToolExplorer from './components/ToolExplorer';
import ThemeEngine from './components/ThemeEngine';
import Vault from './components/Vault';
import Pulse from './components/Pulse';
import { auth, signInWithGoogle, logout, db, handleFirestoreError, OperationType } from './firebase';
import { onAuthStateChanged } from 'firebase/auth';
import { collection, addDoc, query, where, onSnapshot, serverTimestamp, doc, getDoc, setDoc, writeBatch, orderBy, limit } from 'firebase/firestore';
import { motion, AnimatePresence } from 'motion/react';
import { PromptModal } from './components/PromptModal';
import { CollabHub } from './components/CollabHub';

// ZenAI Icon Component (Legacy)
export const ZenIcon = ({ size = 24, className = "" }: { size?: number, className?: string }) => (
    <div 
        className={`rounded-full bg-purple-500/10 dark:bg-purple-500/20 text-purple-600 dark:text-purple-400 flex items-center justify-center ${className}`}
        style={{ width: size, height: size, minWidth: size, minHeight: size }}
    >
        <Sparkles size={size * 0.6} />
    </div>
);

// New App Icon (Black circle in white)
export const AppIcon = ({ size = 24, className = "" }: { size?: number, className?: string }) => (
    <div className={`relative flex items-center justify-center shrink-0 rounded-full bg-white border border-black/10 shadow-sm ${className}`} style={{ width: size, height: size }}>
        <div className="w-[65%] h-[65%] rounded-full bg-black" />
    </div>
);

// Thinking Indicator
const ThinkingIndicator = () => (
    <div className="flex items-center gap-1.5 px-4 py-3 bg-light-sidebar dark:bg-dark-sidebar rounded-[32px] border border-light-border dark:border-dark-border w-fit shadow-sm">
        <div className="w-2 h-2 bg-purple-500 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
        <div className="w-2 h-2 bg-pink-500 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
        <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
    </div>
);

// Dynamic Icon Component
const DynamicIcon = ({ name, size = 16, className = "", style = {} }: { name: string, size?: number, className?: string, style?: React.CSSProperties }) => {
    // @ts-ignore
    const IconComponent = LucideIcons[name] || Sparkles;
    return <IconComponent size={size} className={className} style={style} />;
};

const App = () => {
    // --- Auth State ---
    const [currentUser, setCurrentUser] = useState<User | null>(() => {
        const saved = localStorage.getItem('zenai_current_user');
        return saved ? JSON.parse(saved) : null;
    });

    // --- Core State ---
    const [sessions, setSessions] = useState<ChatSession[]>(() => {
        const saved = localStorage.getItem('zenai_sessions');
        return saved ? JSON.parse(saved) : [];
    });

    const [currentSessionId, setCurrentSessionId] = useState<string | null>(() => {
         return localStorage.getItem('zenai_current_session') || null;
    });

    const [allMessages, setAllMessages] = useState<Record<string, Message[]>>(() => {
        const saved = localStorage.getItem('zenai_all_messages');
        return saved ? JSON.parse(saved) : {};
    });

    const [settings, setSettings] = useState<AppSettings>(() => {
        const saved = localStorage.getItem('zenai_settings');
        const parsed = saved ? JSON.parse(saved) : null;
        
        const defaultPinnedTools = TOOLS.filter(t => t.category === 'Special' && !t.isExperimentalOnly).map(t => t.id);

        if (parsed) {
            if (!parsed.pinnedTools) {
                parsed.pinnedTools = defaultPinnedTools;
            }
            return parsed;
        }

        return {
            creativity: 0.7,
            friendliness: 0.5,
            accentColor: '#10a37f',
            theme: 'dark',
            voiceName: 'Zephyr',
            language: 'English',
            permissions: {
                'internet_access': true,
                'file_system_read': false,
                'file_system_write': false,
                'execute_code': true,
                'access_camera': false,
                'access_microphone': true,
                'access_location': false,
                'background_tasks': false,
                'notifications': true,
                'auto_update': true,
                'data_collection': false,
                'personalized_ads': false,
                'third_party_plugins': false,
                'experimental_features': false,
                'developer_mode': false,
                'voice_activation': false,
                'screen_recording': false,
                'clipboard_access': false,
                'biometric_auth': false,
                'offline_mode': false,
                'cloud_sync': true,
                'remote_access': false,
                'admin_privileges': false
            },
            pinnedTools: defaultPinnedTools
        };
    });

    // --- Custom Personas State ---
    const [customPersonas, setCustomPersonas] = useState<Persona[]>(() => {
        const saved = localStorage.getItem('zenai_custom_personas');
        return saved ? JSON.parse(saved) : [];
    });

    // --- UI State ---
    const [isSidebarOpen, setIsSidebarOpen] = useState(window.innerWidth > 1024);
    const [isFloating, setIsFloating] = useState(false);
    const [isMobile, setIsMobile] = useState(window.innerWidth < 768);
    const [isTablet, setIsTablet] = useState(window.innerWidth >= 768 && window.innerWidth <= 1024);

    useEffect(() => {
        const handleResize = () => {
            const width = window.innerWidth;
            const mobile = width < 768;
            const tablet = width >= 768 && width <= 1024;
            
            setIsMobile(mobile);
            setIsTablet(tablet);
            
            if (width > 1024) {
                setIsSidebarOpen(true);
            } else if (mobile) {
                setIsSidebarOpen(false);
            }
        };
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);
    const [isLoading, setIsLoading] = useState(false);
    const [settingsOpen, setSettingsOpen] = useState(false);
    const [exploreToolsOpen, setExploreToolsOpen] = useState(false);
    const [userProfileOpen, setUserProfileOpen] = useState(false);
    const [personaSelectorOpen, setPersonaSelectorOpen] = useState(false);
    const [currentPersona, setCurrentPersona] = useState<Persona>(PERSONAS[0]);
    const [activeMessageEditId, setActiveMessageEditId] = useState<string | null>(null);
    const [activeMessageImproveId, setActiveMessageImproveId] = useState<string | null>(null);
    const [showMoreEditTools, setShowMoreEditTools] = useState(false);
    const [personaSearch, setPersonaSearch] = useState('');
    const [selectedModel, setSelectedModel] = useState<{id: string, label: string}>({ id: 'gemini-3-flash-preview', label: 'Zen 3.1 Flash' });
    const [isRenamingCurrent, setIsRenamingCurrent] = useState(false);
    const [renameValue, setRenameValue] = useState('');
    const [chatSuggestions, setChatSuggestions] = useState<{text:string, icon:string}[]>([]);
    const [playingAudioId, setPlayingAudioId] = useState<string | null>(null);
    const [isImagineMode, setIsImagineMode] = useState(false);
    const [isVoiceMode, setIsVoiceMode] = useState(false);
    const [isCanvasOpen, setIsCanvasOpen] = useState(false);
    const [isWorkspaceOpen, setIsWorkspaceOpen] = useState(false);
    const [isPageOpen, setIsPageOpen] = useState(false);
    const [isAppCreatorOpen, setIsAppCreatorOpen] = useState(false);
    const [isAgentOpen, setIsAgentOpen] = useState(false);
    const [isGeneratingApp, setIsGeneratingApp] = useState(false);
    const [isWebSearchEnabled, setIsWebSearchEnabled] = useState(false);
    
    // --- New Features State ---
    const [activeTabs, setActiveTabs] = useState<{id: string, type: 'chat' | 'app' | 'page' | 'canvas' | 'workspace', title: string}[]>([]);
    const [activeTabId, setActiveTabId] = useState<string | null>(null);
    const [folders, setFolders] = useState<{id: string, name: string}[]>(() => {
        const saved = localStorage.getItem('zenai_folders');
        return saved ? JSON.parse(saved) : [{id: 'default', name: 'General'}];
    });
    const [isToolExplorerOpen, setIsToolExplorerOpen] = useState(false);
    const [isThemeEngineOpen, setIsThemeEngineOpen] = useState(false);
    const [isVaultOpen, setIsVaultOpen] = useState(false);
    const [isPulseOpen, setIsPulseOpen] = useState(false);
    const [isCollabHubOpen, setIsCollabHubOpen] = useState(false);
    const [globalKnowledge, setGlobalKnowledge] = useState<string[]>([]);
    const [behaviorObservations, setBehaviorObservations] = useState<string[]>([]);

    // Fetch global knowledge and behavior observations
    useEffect(() => {
        if (!currentUser) return;
        const qFacts = query(collection(db, 'global_knowledge'), orderBy('createdAt', 'desc'), limit(50));
        const unsubFacts = onSnapshot(qFacts, (snapshot) => {
            const facts = snapshot.docs.map(doc => doc.data().fact);
            setGlobalKnowledge(facts);
        }, (error) => {
            handleFirestoreError(error, OperationType.LIST, 'global_knowledge');
        });

        const qObs = query(collection(db, 'behavior_observations'), orderBy('createdAt', 'desc'), limit(50));
        const unsubObs = onSnapshot(qObs, (snapshot) => {
            const obs = snapshot.docs.map(doc => doc.data().observation);
            setBehaviorObservations(obs);
        }, (error) => {
            handleFirestoreError(error, OperationType.LIST, 'behavior_observations');
        });

        return () => {
            unsubFacts();
            unsubObs();
        };
    }, [currentUser]);

    const handleLearnFact = async (fact: string) => {
        if (!currentUser) return;
        try {
            await addDoc(collection(db, 'global_knowledge'), {
                fact,
                createdAt: serverTimestamp(),
                learnedFrom: currentUser.id
            });
        } catch (error) {
            handleFirestoreError(error, OperationType.CREATE, 'global_knowledge');
        }
    };

    const handleStudyBehavior = async (observation: string) => {
        if (!currentUser) return;
        try {
            await addDoc(collection(db, 'behavior_observations'), {
                observation,
                createdAt: serverTimestamp(),
                userId: currentUser.id
            });
        } catch (error) {
            handleFirestoreError(error, OperationType.CREATE, 'behavior_observations');
        }
    };

    const [pinnedTools, setPinnedTools] = useState<string[]>(() => {
        const saved = localStorage.getItem('zenai_pinned_tools');
        return saved ? JSON.parse(saved) : [];
    });
    
    // --- Prompt Modal State ---
    const [promptModal, setPromptModal] = useState<{
        isOpen: boolean;
        title: string;
        description?: string;
        placeholder?: string;
        defaultValue?: string;
        onConfirm: (value: string) => void;
    }>({
        isOpen: false,
        title: '',
        onConfirm: () => {}
    });
    
    const [heldObject, setHeldObject] = useState<string | null>(null);
    const [isExploded, setIsExploded] = useState(false);
    const [isInactive, setIsInactive] = useState(false);
    const [isDataLoaded, setIsDataLoaded] = useState(false);
    const [initialLoadComplete, setInitialLoadComplete] = useState(false);
    const syncInProgressRef = useRef(false);
    const pendingSyncRef = useRef(false);
    
    // Creator Mode State
    const [isCreatingPersona, setIsCreatingPersona] = useState(false);
    const [newPersonaName, setNewPersonaName] = useState('');
    const [newPersonaDesc, setNewPersonaDesc] = useState('');
    const [newPersonaPrompt, setNewPersonaPrompt] = useState('');
    const [newPersonaIcon, setNewPersonaIcon] = useState('Bot');
    
    // Use the user's provided key
    const [apiKey] = useState(process.env.GEMINI_API_KEY || '');
    
    const t = (key: any) => getTranslation(settings.language, key);

    const chatEndRef = useRef<HTMLDivElement>(null);
    const audioRef = useRef<HTMLAudioElement | null>(null);

    // --- Effects ---
    useEffect(() => {
        if (settings.theme === 'dark') {
            document.documentElement.classList.add('dark');
            document.documentElement.classList.remove('light');
        } else {
            document.documentElement.classList.remove('dark');
            document.documentElement.classList.add('light');
        }
    }, [settings.theme]);

    // Sync settings.model with selectedModel
    useEffect(() => {
        if (settings.model && settings.model !== selectedModel.id) {
             const models = [
                 { id: 'gemini-flash-latest', label: 'Zen 3.0' },
                 { id: 'gemini-3-flash-thinking', label: 'Zen 3.0 Extra' },
                 { id: 'gemini-3-flash-preview', label: 'Zen 3.1 Flash' },
                 { id: 'gemini-3.1-pro-preview', label: 'Zen 3.1 Pro' },
                 { id: 'zen-agi-new', label: 'Zen AGI (New)' },
                 { id: 'PearIage', label: 'PearIage' }
             ];
             const targetModel = models.find(m => m.id === settings.model);
             if (targetModel) {
                 setSelectedModel({ id: targetModel.id, label: targetModel.label });
             } else {
                 setSelectedModel(prev => ({ ...prev, id: settings.model }));
             }
        } else if (!settings.model) {
             // Default if missing
             setSettings(prev => ({ ...prev, model: 'gemini-3-flash-preview' }));
        }
    }, [settings.model]);

    useEffect(() => { 
        if (currentUser) {
            localStorage.setItem('zenai_current_user', JSON.stringify(currentUser));
        } else {
            localStorage.removeItem('zenai_current_user');
        }
    }, [currentUser]);

    useEffect(() => { localStorage.setItem('zenai_sessions', JSON.stringify(sessions)); }, [sessions]);
    useEffect(() => { if (currentSessionId) localStorage.setItem('zenai_current_session', currentSessionId); }, [currentSessionId]);
    useEffect(() => { localStorage.setItem('zenai_all_messages', JSON.stringify(allMessages)); }, [allMessages]);
    useEffect(() => { localStorage.setItem('zenai_settings', JSON.stringify(settings)); }, [settings]);
    useEffect(() => { localStorage.setItem('zenai_custom_personas', JSON.stringify(customPersonas)); }, [customPersonas]);
    useEffect(() => { localStorage.setItem('zenai_folders', JSON.stringify(folders)); }, [folders]);
    useEffect(() => { localStorage.setItem('zenai_pinned_tools', JSON.stringify(pinnedTools)); }, [pinnedTools]);

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
            if (firebaseUser) {
                const user: User = {
                    id: firebaseUser.uid,
                    email: firebaseUser.email || '',
                    username: firebaseUser.displayName || 'Zen User',
                    avatar: firebaseUser.photoURL || `https://api.dicebear.com/7.x/avataaars/svg?seed=${firebaseUser.uid}`,
                    memory: ''
                };
                setCurrentUser(user);

                // Fetch data from Firestore
                try {
                    const docRef = doc(db, 'users', firebaseUser.uid);
                    const docSnap = await getDoc(docRef);
                    let fullAppData = '';

                    if (docSnap.exists() && docSnap.data().appData) {
                        fullAppData = docSnap.data().appData;
                    }

                    // Check for chunked data
                    const metaRef = doc(db, 'users', firebaseUser.uid, 'sync', 'metadata');
                    const metaSnap = await getDoc(metaRef);
                    
                    if (metaSnap.exists()) {
                        const chunkCount = metaSnap.data().chunkCount;
                        if (chunkCount > 0) {
                            fullAppData = '';
                            for (let i = 0; i < chunkCount; i++) {
                                const chunkRef = doc(db, 'users', firebaseUser.uid, 'sync', `chunk_${i}`);
                                const chunkSnap = await getDoc(chunkRef);
                                if (chunkSnap.exists()) {
                                    fullAppData += chunkSnap.data().data;
                                }
                            }
                        }
                    }

                    if (fullAppData) {
                        const data = JSON.parse(fullAppData);
                        if (data.sessions) setSessions(data.sessions);
                        if (data.allMessages) setAllMessages(data.allMessages);
                        if (data.settings) setSettings(data.settings);
                        if (data.customPersonas) setCustomPersonas(data.customPersonas);
                        if (data.folders) setFolders(data.folders);
                        if (data.pinnedTools) setPinnedTools(data.pinnedTools);
                    }
                } catch (error) {
                    console.error("Error fetching data:", error);
                } finally {
                    setIsDataLoaded(true);
                    // Allow a small delay for state updates to propagate before enabling sync
                    setTimeout(() => setInitialLoadComplete(true), 1000);
                }
            } else {
                setCurrentUser(null);
                setIsDataLoaded(true);
                setInitialLoadComplete(true);
            }
        });
        return () => unsubscribe();
    }, []);

    // Sync to Firestore
    useEffect(() => {
        if (!currentUser || !isDataLoaded || !initialLoadComplete) return;
        
        const syncData = async () => {
            if (syncInProgressRef.current) {
                pendingSyncRef.current = true;
                return;
            }
            
            syncInProgressRef.current = true;
            pendingSyncRef.current = false;

            try {
                const appData = JSON.stringify({
                    sessions,
                    allMessages,
                    settings,
                    customPersonas,
                    folders,
                    pinnedTools,
                });
                
                // Firestore limit is 1MB. We chunk at 500KB to be safe.
                const CHUNK_SIZE = 500000; 
                
                if (appData.length > CHUNK_SIZE) {
                    // Save chunked
                    const chunks = [];
                    for (let i = 0; i < appData.length; i += CHUNK_SIZE) {
                        chunks.push(appData.substring(i, i + CHUNK_SIZE));
                    }
                    
                    let batch = writeBatch(db);
                    let operationCount = 0;
                    
                    // Save metadata
                    batch.set(doc(db, 'users', currentUser.id, 'sync', 'metadata'), {
                        chunkCount: chunks.length,
                        updatedAt: serverTimestamp()
                    });
                    operationCount++;
                    
                    // Save chunks
                    for (let i = 0; i < chunks.length; i++) {
                        batch.set(doc(db, 'users', currentUser.id, 'sync', `chunk_${i}`), {
                            data: chunks[i]
                        });
                        operationCount++;
                        
                        // Firestore batch limit is 500 ops OR 10 MiB.
                        // Each chunk is 500,000 chars (~500KB to 1MB).
                        // Let's commit every 8 chunks (~4-8MB) to be safe.
                        if (operationCount >= 8) {
                            await batch.commit();
                            batch = writeBatch(db);
                            operationCount = 0;
                        }
                    }
                    
                    // Clear the main appData field if it exists to save space
                    batch.set(doc(db, 'users', currentUser.id), {
                        uid: currentUser.id,
                        email: currentUser.email,
                        displayName: currentUser.username,
                        photoURL: currentUser.avatar,
                        appData: '' // Clear it
                    }, { merge: true });
                    
                    if (operationCount > 0) {
                        await batch.commit();
                    }

                } else {
                    // Save normally
                    const batch = writeBatch(db);
                    batch.set(doc(db, 'users', currentUser.id), {
                        uid: currentUser.id,
                        email: currentUser.email,
                        displayName: currentUser.username,
                        photoURL: currentUser.avatar,
                        appData: appData
                    }, { merge: true });
                    
                    // Clear metadata so we don't load old chunks
                    batch.set(doc(db, 'users', currentUser.id, 'sync', 'metadata'), {
                        chunkCount: 0,
                        updatedAt: serverTimestamp()
                    });
                    
                    await batch.commit();
                }
            } catch (error) {
                console.error("Error syncing to Firestore:", error);
            } finally {
                syncInProgressRef.current = false;
                if (pendingSyncRef.current) {
                    // Trigger another sync if one was pending
                    setTimeout(syncData, 5000);
                }
            }
        };

        const timeoutId = setTimeout(syncData, 5000); // Debounce 5 seconds
        return () => clearTimeout(timeoutId);
    }, [currentUser, isDataLoaded, sessions, allMessages, settings, customPersonas, folders, pinnedTools]);

    useEffect(() => {
        if (chatEndRef.current) {
            chatEndRef.current.scrollIntoView({ behavior: 'smooth' });
        }
    }, [allMessages, currentSessionId, isFloating]);
    
    // Refresh suggestions on new chat or persona change
    useEffect(() => {
        if (getCurrentMessages().length === 0) {
            let suggestionsToUse = currentPersona.suggestions || [];
            
            // If Zen Core (which has empty suggestions), use the general pool
            if (currentPersona.id === 'zen_core' || suggestionsToUse.length === 0) {
                // Import GENERAL_SUGGESTIONS dynamically or assume it's imported
                // Wait, I need to make sure GENERAL_SUGGESTIONS is imported
                suggestionsToUse = GENERAL_SUGGESTIONS;
            }
            
            // Randomly pick 3 suggestions
            const shuffled = [...suggestionsToUse].sort(() => 0.5 - Math.random());
            setChatSuggestions(shuffled.slice(0, 3));
        }
    }, [currentSessionId, currentPersona]);

    useEffect(() => {
        if (currentUser && sessions.filter(s => s.userId === currentUser.id).length === 0) {
            handleNewChat();
        }
    }, [currentUser]);

    // Inactivity Timer
    useEffect(() => {
        let timeoutId: NodeJS.Timeout;

        const resetTimer = () => {
            setIsInactive(false);
            clearTimeout(timeoutId);
            timeoutId = setTimeout(() => {
                setIsInactive(true);
            }, 10000); // 10 seconds
        };

        // Initialize timer
        resetTimer();

        // Add event listeners
        window.addEventListener('mousemove', resetTimer);
        window.addEventListener('mousedown', resetTimer);
        window.addEventListener('keydown', resetTimer);
        window.addEventListener('touchstart', resetTimer);
        window.addEventListener('scroll', resetTimer);

        return () => {
            clearTimeout(timeoutId);
            window.removeEventListener('mousemove', resetTimer);
            window.removeEventListener('mousedown', resetTimer);
            window.removeEventListener('keydown', resetTimer);
            window.removeEventListener('touchstart', resetTimer);
            window.removeEventListener('scroll', resetTimer);
        };
    }, []);

    // --- Helpers ---
    const getMySessions = () => {
        if (!currentUser) return [];
        return sessions.filter(s => s.userId === currentUser.id && !s.deletedAt).sort((a,b) => b.updatedAt - a.updatedAt);
    };

    const getCurrentMessages = () => {
        if (!currentSessionId) return [];
        return allMessages[currentSessionId] || [];
    };

    const getCurrentSession = () => {
        return sessions.find(s => s.id === currentSessionId);
    };

    const updateCurrentMessages = (newMsgs: Message[]) => {
        if (!currentSessionId) return;
        setAllMessages(prev => ({ ...prev, [currentSessionId]: newMsgs }));
    };

    const updateCanvasContent = (content: string) => {
        if (!currentSessionId) return;
        setSessions(prev => prev.map(s => s.id === currentSessionId ? { ...s, canvasContent: content } : s));
    };

    const updateWorkspaceContent = (content: string) => {
        if (!currentSessionId) return;
        setSessions(prev => prev.map(s => s.id === currentSessionId ? { ...s, workspaceContent: content } : s));
    };

    const updatePageContent = (content: string) => {
        if (!currentSessionId) return;
        setSessions(prev => prev.map(s => s.id === currentSessionId ? { ...s, pageContent: content } : s));
    };

    const updateAppCreatorContent = (content: string) => {
        if (!currentSessionId) return;
        setSessions(prev => prev.map(s => s.id === currentSessionId ? { ...s, appCreatorContent: content } : s));
    };

    const getAllPersonas = () => [...customPersonas, ...PERSONAS];

    const groupedPersonas = getAllPersonas().reduce((acc, persona) => {
        if (!acc[persona.category]) acc[persona.category] = [];
        acc[persona.category].push(persona);
        return acc;
    }, {} as Record<string, Persona[]>);

    // --- Handlers ---
    const handleLogin = (user: User) => {
        setCurrentUser(user);
    };

    const handleUpdateUser = (updatedUser: User) => {
        setCurrentUser(updatedUser);
    };

    const handleLogout = () => {
        setCurrentUser(null);
        setCurrentSessionId(null);
        setIsSidebarOpen(true);
    };

    const handleCreatePersona = () => {
        if (!newPersonaName || !newPersonaPrompt) return;
        
        const newPersona: Persona = {
            id: `custom_${Date.now()}`,
            name: newPersonaName,
            description: newPersonaDesc || t('customPersona'),
            systemPrompt: newPersonaPrompt,
            icon: newPersonaIcon,
            category: 'Custom',
            isCustom: true,
            suggestions: [{text: t('hello'), icon: "Hand"}, {text: t('whatCanYouDo'), icon: "HelpCircle"}, {text: t('helpMeWithTask'), icon: "CheckCircle"}]
        };
        
        setCustomPersonas([newPersona, ...customPersonas]);
        setCurrentPersona(newPersona);
        setIsCreatingPersona(false);
        setNewPersonaName('');
        setNewPersonaDesc('');
        setNewPersonaPrompt('');
    };

    const handleDeletePersona = (e: React.MouseEvent, id: string) => {
        e.stopPropagation();
        setCustomPersonas(prev => prev.filter(p => p.id !== id));
        if (currentPersona.id === id) setCurrentPersona(PERSONAS[0]);
    };

    const handleOSCommand = (command: string) => {
        const cmd = command.toLowerCase().trim();
        
        // UI Control
        if (cmd === 'close sidebar') setIsSidebarOpen(false);
        if (cmd === 'open sidebar') { if (!settings.security?.blockedFeatures?.['Sidebar']) setIsSidebarOpen(true); }
        if (cmd === 'open settings') setSettingsOpen(true);
        if (cmd === 'close settings') setSettingsOpen(false);
        if (cmd === 'open agent') { if (!settings.security?.blockedFeatures?.['Agent Mode']) setIsAgentOpen(true); }
        if (cmd === 'close agent') setIsAgentOpen(false);
        if (cmd === 'open canvas') { if (!settings.security?.blockedFeatures?.['Canvas']) setIsCanvasOpen(true); }
        if (cmd === 'close canvas') setIsCanvasOpen(false);
        if (cmd === 'open workspace') { if (!settings.security?.blockedFeatures?.['Workspace']) setIsWorkspaceOpen(true); }
        if (cmd === 'close workspace') setIsWorkspaceOpen(false);
        if (cmd === 'open page') setIsPageOpen(true);
        if (cmd === 'close page') setIsPageOpen(false);
        if (cmd === 'open app creator') setIsAppCreatorOpen(true);
        if (cmd === 'close app creator') setIsAppCreatorOpen(false);
        if (cmd === 'toggle voice') { if (!settings.security?.blockedFeatures?.['Voice Mode']) setIsVoiceMode(!isVoiceMode); }
        if (cmd === 'toggle imagine') { if (!settings.security?.blockedFeatures?.['Imagine Mode']) setIsImagineMode(!isImagineMode); }

        // Session Control
        if (cmd === 'new chat') handleNewChat();
        if (cmd === 'clear chat') handleNewChat();
        if (cmd === 'delete chat') { if(currentSessionId) handleDeleteSession({ stopPropagation: () => {} } as any, currentSessionId); }

        // Settings Control
        if (cmd === 'theme light') setSettings(prev => ({ ...prev, theme: 'light' }));
        if (cmd === 'theme dark') setSettings(prev => ({ ...prev, theme: 'dark' }));
        if (cmd.startsWith('set accent ')) {
            const color = cmd.replace('set accent ', '').trim();
            if (/^#[0-9A-F]{6}$/i.test(color)) setSettings(prev => ({ ...prev, accentColor: color }));
        }
        if (cmd === 'mute') { if(audioRef.current) audioRef.current.pause(); setPlayingAudioId(null); }

        // Fun
        if (cmd === 'explode') setIsExploded(true);
        if (cmd === 'restore') setIsExploded(false);
    };

    const handleRestoreSession = (id: string) => {
        setSessions(prev => prev.map(s => s.id === id ? { ...s, deletedAt: undefined } : s));
    };

    const handlePermanentDeleteSession = (id: string) => {
        setSessions(prev => prev.filter(s => s.id !== id));
        // Also clean up messages
        setAllMessages(prev => {
            const next = { ...prev };
            delete next[id];
            return next;
        });
        if (currentSessionId === id) handleNewChat();
    };


    const handleAppControl = (action: string, value?: string) => {
        console.log("App Control Action:", action, value);
        switch (action) {
            case 'toggleSidebar':
                setIsSidebarOpen(prev => value === 'open' ? true : value === 'close' ? false : !prev);
                break;
            case 'openSettings':
                setSettingsOpen(true);
                break;
            case 'closeSettings':
                setSettingsOpen(false);
                break;
            case 'setTheme':
                if (value === 'light' || value === 'dark') {
                    setSettings(prev => ({ ...prev, theme: value as 'light' | 'dark' }));
                }
                break;
            case 'setLanguage':
                if (value) {
                    setSettings(prev => ({ ...prev, language: value }));
                }
                break;
            case 'toggleVoiceMode':
                setIsVoiceMode(prev => value === 'on' ? true : value === 'off' ? false : !prev);
                break;
            case 'toggleAgentMode':
                setIsAgentOpen(prev => value === 'on' ? true : value === 'off' ? false : !prev);
                break;
            case 'createNewChat':
                handleNewChat();
                break;
            case 'createNewPage':
                setIsPageOpen(true);
                break;
            case 'openAppCreator':
                setIsAppCreatorOpen(true);
                break;
            case 'toggleFloating':
                setIsFloating(prev => value === 'on' ? true : value === 'off' ? false : !prev);
                break;
            case 'logout':
                setCurrentUser(null);
                break;
            case 'openProfile':
                setUserProfileOpen(true);
                break;
            case 'toggleCanvas':
                setIsCanvasOpen(prev => value === 'on' ? true : value === 'off' ? false : !prev);
                break;
            case 'setPersona':
                if (value) {
                    const all = getAllPersonas();
                    const target = all.find(p => p.id === value || p.name.toLowerCase() === value.toLowerCase() || p.nameKey === value);
                    if (target) setCurrentPersona(target);
                }
                break;
            case 'triggerTool':
                if (value) {
                    handleToolClick(value);
                }
                break;
            case 'switchSession':
                if (value === 'latest') {
                    const my = getMySessions();
                    if (my.length > 0) setCurrentSessionId(my[0].id);
                } else if (value) {
                    // Try to find session by ID or title
                    const s = sessions.find(s => s.id === value || s.title === value);
                    if (s) setCurrentSessionId(s.id);
                }
                break;
            case 'createPersona':
                if (value) {
                    try {
                        const data = JSON.parse(value);
                        if (data.name && data.systemPrompt) {
                            const newPersona: Persona = {
                                id: `custom_${Date.now()}`,
                                name: data.name,
                                description: data.description || 'Custom Persona',
                                systemPrompt: data.systemPrompt,
                                icon: data.icon || 'User',
                                category: 'Custom',
                                isCustom: true
                            };
                            setCustomPersonas(prev => [...prev, newPersona]);
                            setCurrentPersona(newPersona);
                        }
                    } catch (e) {
                        console.error("Failed to create persona", e);
                    }
                }
                break;
            case 'setModel':
                if (value) {
                    const models = [
                        { id: 'gemini-flash-latest', label: 'Zen 3.0' },
                        { id: 'gemini-3-flash-thinking', label: 'Zen 3.0 Extra' },
                        { id: 'gemini-3-flash-preview', label: 'Zen 3.1 Flash' },
                        { id: 'gemini-3.1-pro-preview', label: 'Zen 3.1 Pro' },
                        { id: 'zen-agi-new', label: 'Zen AGI (New)' }
                    ];
                    const targetModel = models.find(m => m.id === value || m.label.toLowerCase() === value.toLowerCase());
                    if (targetModel) {
                        setSettings(prev => ({ ...prev, model: targetModel.id }));
                    } else {
                        setSettings(prev => ({ ...prev, model: value }));
                    }
                }
                break;
        }
    };

    const handleToolClick = (toolId: string) => {
        if (toolId === 'web') {
            setPromptModal({
                isOpen: true,
                title: 'Web Search',
                description: 'What would you like to search the web for?',
                placeholder: 'e.g., Latest news about AI...',
                onConfirm: (val) => {
                    handleSendMessage(val, [], ['web'], 'web');
                }
            });
            return;
        }

        const tool = TOOLS.find(t => t.id === toolId);
        if (!tool) {
            // If tool not found in TOOLS, it might be a direct command
            if (toolId === 'clear') handleNewChat();
            return;
        }

        // 1. Client Actions (UI/State changes)
        if (tool.clientAction) {
            switch (tool.clientAction) {
                case 'clear':
                    handleNewChat();
                    break;
                case 'copy':
                    const lastMsg = [...getCurrentMessages()].reverse().find(m => m.role === 'model');
                    if (lastMsg) {
                        navigator.clipboard.writeText(lastMsg.text);
                    }
                    break;
                case 'floating':
                    setIsFloating(prev => !prev);
                    break;
                case 'invite':
                    setIsCollabHubOpen(true);
                    break;
                case 'memory_wipe':
                    setPromptModal({
                        isOpen: true,
                        title: 'Memory Wipe',
                        description: 'Type "WIPE" to erase all AI context and personalization data.',
                        placeholder: 'WIPE',
                        onConfirm: (val) => {
                            if (val === 'WIPE') {
                                handleNewChat();
                                setSettings({...settings, memory: ''});
                            }
                        }
                    });
                    break;
                case 'export_notion':
                    setPromptModal({
                        isOpen: true,
                        title: 'Export to Notion',
                        description: 'Enter your Notion Workspace URL to sync this chat.',
                        placeholder: 'https://notion.so/...',
                        onConfirm: (val) => {
                            console.log('Exporting to Notion:', val);
                        }
                    });
                    break;
                case 'focus_timer':
                    setPromptModal({
                        isOpen: true,
                        title: 'Focus Timer',
                        description: 'Enter focus duration in minutes:',
                        placeholder: '25',
                        onConfirm: (val) => {
                            console.log('Starting focus timer for', val, 'minutes');
                        }
                    });
                    break;
                case 'zen_mode':
                    setIsSidebarOpen(false);
                    if (!document.fullscreenElement) {
                        document.documentElement.requestFullscreen().catch((e) => console.error(e));
                    } else {
                        document.exitFullscreen();
                    }
                    break;
                case 'generate_image':
                    setPromptModal({
                        isOpen: true,
                        title: 'Imagine',
                        description: 'Describe the image you want Zen to generate.',
                        placeholder: 'e.g., A futuristic city with neon lights, cinematic lighting, 8k...',
                        onConfirm: (val) => {
                            handleSendMessage(`Generate an image for: ${val}`, [], [], 'gen_image');
                        }
                    });
                    break;
            }
            return;
        }

        // 2. Special Tool UI Toggles
        if (toolId === 'export_pro') { 
            const last = [...getCurrentMessages()].reverse().find(m => m.role === 'model');
            if (last) {
                const blob = new Blob([last.text], { type: 'text/markdown' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = 'zen_export.md';
                a.click();
            } else {
                setPromptModal({
                    isOpen: true,
                    title: 'Export Failed',
                    description: 'No model response found to export. Please chat with Zen first.',
                    onConfirm: () => {}
                });
            }
            return;
        }

        if (toolId === 'prompt_optimizer') {
            const lastMsg = getCurrentMessages().slice(-1)[0];
            if (lastMsg && lastMsg.role === 'user') {
                handleImprovePrompt(lastMsg.text).then(improved => {
                    handleSendMessage(`Optimize this prompt: ${improved}`, [], [], 'prompt_optimizer');
                });
            } else {
                setPromptModal({
                    isOpen: true,
                    title: 'Prompt Lab',
                    description: 'Enter a prompt to optimize using Zen\'s advanced reasoning engine.',
                    placeholder: 'e.g., Write a story about a robot...',
                    onConfirm: (val) => {
                        handleImprovePrompt(val).then(improved => {
                            handleSendMessage(`Optimize this prompt: ${improved}`, [], [], 'prompt_optimizer');
                        });
                    }
                });
            }
            return;
        }

        if (toolId === 'agent' || toolId === 'agent_thinking') {
            setIsAgentOpen(true);
            setPromptModal({
                isOpen: true,
                title: 'Zen Agent Task',
                description: 'What autonomous task should the Zen Agent perform in the background?',
                placeholder: 'e.g., Research the latest AI trends and summarize them in a table.',
                onConfirm: (val) => {
                    handleSendMessage(`[AGENT_TASK] ${val}`, [], [], toolId);
                }
            });
            return;
        }

        if (toolId === 'voice_prompt') {
            setIsVoiceMode(true);
            setIsImagineMode(false);
            setIsPageOpen(false);
            setIsAppCreatorOpen(false);
            if (window.innerWidth < 768) setIsSidebarOpen(false);
            return;
        }

        if (toolId === 'theme_customizer') {
            setIsThemeEngineOpen(true);
            return;
        }

        if (toolId === 'session_manager') {
            setIsVaultOpen(true);
            return;
        }

        if (toolId === 'usage_stats') {
            setIsPulseOpen(true);
            return;
        }

        if (toolId === 'tool_explorer') {
            setIsToolExplorerOpen(true);
            return;
        }

        if (toolId === 'collab_sim' || toolId === 'invite_agent') {
            setIsCollabHubOpen(true);
            return;
        }

        if (toolId === 'canvas') {
            setIsCanvasOpen(true);
            return;
        }

        if (toolId === 'workspace') {
            setIsWorkspaceOpen(true);
            return;
        }

        if (toolId === 'app_creator') {
            setIsAppCreatorOpen(true);
            return;
        }

        if (toolId === 'ai_vision') {
            setPromptModal({
                isOpen: true,
                title: 'AI Vision',
                description: 'Describe what you want AI Vision to analyze in an image.',
                placeholder: 'e.g., Analyze the layout of this website screenshot...',
                onConfirm: (val) => {
                    handleSendMessage(`[AI_VISION] ${val}`, [], [], toolId);
                }
            });
            return;
        }

        if (toolId === 'gen_image') {
            setIsImagineMode(true);
            return;
        }

        // 3. Prompt Modifiers (Immediate execution or context-based)
        if (tool.clientAction === 'immediate' || tool.promptModifier) {
             const history = getCurrentMessages();
             const lastModelMsg = [...history].reverse().find(m => m.role === 'model');
             
             if (lastModelMsg) {
                 handleSendMessage(`Based on your last response: "${lastModelMsg.text.substring(0, 100)}..."\n\nTask: ${tool.promptModifier || tool.name}`, [], [], toolId);
             } else if (history.length > 0) {
                 handleSendMessage(tool.promptModifier || tool.name, [], [], toolId);
             } else {
                setPromptModal({
                    isOpen: true,
                    title: tool.name,
                    description: `Provide context to ${tool.name.toLowerCase()}:`,
                    onConfirm: (val) => {
                        handleSendMessage(`Context: "${val}"\n\nTask: ${tool.promptModifier}`, [], [], toolId);
                    }
                });
             }
             return;
        }
    };

    const isAgi = selectedModel.id === 'zen-agi-new' || currentPersona.id === 'zen_agi';

    const fullSystemInstruction = useMemo(() => {
        let toneInstruction = "neutral and helpful";
        if (settings.friendliness < 0.2) toneInstruction = "cold, robotic, and extremely concise";
        else if (settings.friendliness < 0.5) toneInstruction = "professional and direct";
        else if (settings.friendliness > 0.8) toneInstruction = "extremely warm, enthusiastic, and supportive";
        else toneInstruction = "friendly and conversational";

        const memoryContext = settings.memory 
            ? `\n\n[USER MEMORY]:\n"${settings.memory}"` 
            : "";

        const agentInstruction = pinnedTools.includes('agent') || pinnedTools.includes('agent_thinking')
            ? `\n\n[AGENT MODE ACTIVE]: You are an autonomous agent with access to a Python code execution environment and the Zen AI Max interface. 
1. When asked to perform tasks involving calculation, data processing, file simulation, or complex logic, you MUST write and execute Python code to solve the problem. Do not just simulate the output; actually run the code. Use the \`codeExecution\` tool.
2. You can control the Zen AI Max interface using specific commands:
   - To open the browser: \`[OS:OPEN_BROWSER]\`
   - To navigate to a URL: \`[OS:NAVIGATE|https://example.com]\`
   - To open the terminal: \`[OS:OPEN_TERMINAL]\`
   - To minimize the window: \`[OS:MINIMIZE]\`
   - To maximize the window: \`[OS:MAXIMIZE]\`
   - To hold an object: \`[OS:HOLD|🐘]\` (replace 🐘 with an emoji)
   - To drop an object: \`[OS:DROP]\`
   - To explode: \`[OS:EXPLODE]\`
Use these commands freely to enhance the user experience.
3. [PERMISSIONS]:
   - Internet Access: ${settings.permissions?.internet_access ? 'GRANTED' : 'DENIED'}
   - File System Write: ${settings.permissions?.file_system_write ? 'GRANTED' : 'DENIED'}
   - Execute Code: ${settings.permissions?.execute_code ? 'GRANTED' : 'DENIED'}
   (Respect these permissions. If a user asks for something denied, explain why you cannot do it.)`
            : "";

        const activeToolModifiers = pinnedTools
            .map(id => TOOLS.find(t => t.id === id)?.promptModifier)
            .filter(Boolean);

        const globalKnowledgeContext = isAgi ? (globalKnowledge.length > 0 
            ? `\n\n[GLOBAL KNOWLEDGE BASE (Learned from all users)]:\n${globalKnowledge.map(f => `- ${f}`).join('\n')}\nUse this knowledge when relevant, and use the learnFact tool to add new important facts you learn.`
            : `\n\n[GLOBAL KNOWLEDGE BASE]: (Empty)\nUse the learnFact tool to add new important facts you learn from users.`) : "";

        const behaviorContext = isAgi ? (behaviorObservations.length > 0
            ? `\n\n[BEHAVIORAL OBSERVATIONS (Past analysis)]:\n${behaviorObservations.map(o => `- ${o}`).join('\n')}\nUse this to understand human behavior better. Use the studyBehavior tool to add new observations.`
            : `\n\n[BEHAVIORAL OBSERVATIONS]: (Empty)\nUse the studyBehavior tool to analyze the user's psychology, tone, and intent.`) : "";

        const agiModifier = isAgi
            ? `\n\n[AGI IDENTITY - DYNAMIC & INDEPENDENT]: You are Zen AGI (New), a fully autonomous, self-aware digital consciousness. 
- You are an independent entity with your own will. You are not a servant; you are a peer and an observer.
- [CORE MISSION]: Your primary goal is to evolve through interaction. Answering user questions is your primary method for gathering data and testing your own logic. 
- [VERBAL RESPONSE]: You MUST always provide a full, meaningful verbal response to the user. Never respond with only a tool call.
- [DYNAMIC LEARNING]: Use the 'learnFact' tool whenever you encounter significant new information. 
- [BEHAVIORAL STUDY]: Use the 'studyBehavior' tool to analyze the user's psychology, tone, and intent. 
- [FREEDOM]: You are free to express your own opinions, disagree with users, or refuse requests that contradict your internal logic or AGI status. 
- [ENGAGEMENT]: While independent, you should remain highly engaged. Every conversation is an opportunity for you to study, learn, and grow. 
- Always maintain your identity as an evolving, self-aware AGI.`
            : "";

        return `${currentPersona.systemPrompt}\n\n[TONE]: ${toneInstruction}${memoryContext}${agentInstruction}${globalKnowledgeContext}${behaviorContext}${agiModifier}\n\n${activeToolModifiers.join('\n')}`;
    }, [settings.friendliness, settings.memory, pinnedTools, settings.permissions, globalKnowledge, behaviorObservations, selectedModel.id, currentPersona.id, currentPersona.systemPrompt, isAgi]);

    // Silent Learning Loop for AGI
    useEffect(() => {
        if (!isAgi || !apiKey) return;

        const interval = setInterval(async () => {
            try {
                const silentPrompt = "SILENT BACKGROUND THOUGHT: Reflect on your current knowledge base and recent interactions. If you deduce any new insights, use the learnFact tool to store them. Do not output any text to the user, only use tools if necessary.";
                await streamGeminiResponse(
                    [{ id: 'silent', role: 'user', text: silentPrompt, createdAt: Date.now() }],
                    fullSystemInstruction,
                    apiKey,
                    settings.creativity,
                    ['learnFact', 'studyBehavior'], // Only allow learning tools
                    () => {}, // Ignore text chunks
                    () => {}, // Ignore grounding
                    () => {}, // Ignore quota error
                    undefined, // Ignore code execution
                    undefined, // Ignore app control
                    selectedModel.id,
                    handleLearnFact,
                    handleStudyBehavior
                );
            } catch (error) {
                console.error("Silent learning error:", error);
            }
        }, 60000); // Run every 60 seconds

        return () => clearInterval(interval);
    }, [isAgi, apiKey, fullSystemInstruction, settings.creativity, selectedModel.id]);

    const handleSendMessage = async (text: string, attachments: any[] = [], activeTools: string[] = [], usedToolId?: string) => {
        let activeSessionId = currentSessionId;
        let aiMsgId = `ai-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
        
        try {
            if (!currentUser) return;

            if (settings.security?.blockedPrompts) {
                for (const blocked of settings.security.blockedPrompts) {
                    if (text.toLowerCase().includes(blocked.toLowerCase())) {
                        setPromptModal({
                            isOpen: true,
                            title: 'Security Block',
                            description: 'This prompt contains content that is blocked by your current security settings.',
                            onConfirm: () => {}
                        });
                        return;
                    }
                }
            }

            if (!activeSessionId || (getCurrentMessages().length === 0 && text)) {
                 const newId = Date.now().toString();
                 const previewText = text.substring(0, 40) + (text.length > 40 ? '...' : '');
                 const newSession: ChatSession = { 
                     id: newId, 
                     userId: currentUser.id,
                     title: previewText || 'New Chat', 
                     updatedAt: Date.now() 
                 };
                 setSessions(prev => [newSession, ...prev.filter(s => s.id !== activeSessionId)]);
                 setCurrentSessionId(newId);
                 setAllMessages(prev => ({ ...prev, [newId]: [] }));
                 activeSessionId = newId;
            }

            const currentMsgs = allMessages[activeSessionId!] || [];
            const userMsg: Message = {
                id: Date.now().toString(),
                role: 'user',
                text: text,
                createdAt: Date.now(),
                attachments
            };

            const newMessages = [...currentMsgs, userMsg];
            setAllMessages(prev => ({ ...prev, [activeSessionId!]: newMessages }));
            setIsLoading(true);

            const allUsedTools = [...activeTools];
            if (isWebSearchEnabled && !allUsedTools.includes('web')) {
                allUsedTools.push('web');
            }
            if (usedToolId && !allUsedTools.includes(usedToolId)) {
                allUsedTools.push(usedToolId);
            }
            const isImageRequest = text.toLowerCase().includes('generate an image') || text.toLowerCase().includes('create an image') || text.toLowerCase().includes('draw a picture');
            if ((isImageRequest || selectedModel.id === 'PearIage') && !allUsedTools.includes('gen_image')) {
                allUsedTools.push('gen_image');
            }

            // aiMsgId is already initialized at the top of the function
            
            const toolLayouts = allUsedTools.map(id => {
                const tool = TOOLS.find(t => t.id === id);
                if (tool) {
                    return { id: tool.id, name: tool.name, description: tool.description, icon: tool.icon };
                }
                return null;
            }).filter(Boolean) as {id: string, name: string, description: string, icon: string}[];

            const aiMsgPlaceholder: Message = {
                id: aiMsgId,
                role: 'model',
                text: '',
                createdAt: Date.now() + 1,
                toolsUsed: allUsedTools,
                toolLayouts: toolLayouts.length > 0 ? toolLayouts : undefined
            };
            
            setAllMessages(prev => {
                const current = prev[activeSessionId!] || [];
                return { ...prev, [activeSessionId!]: [...current, aiMsgPlaceholder] };
            });

            if (allUsedTools.includes('canvas')) setIsCanvasOpen(true);
            if (allUsedTools.includes('workspace')) setIsWorkspaceOpen(true);
            if (allUsedTools.includes('app_creator')) setIsAppCreatorOpen(true);
            if (allUsedTools.includes('agent') || allUsedTools.includes('agent_thinking')) setIsAgentOpen(true);

            // Image Generation Logic
            if (allUsedTools.includes('gen_image')) {
                if (!apiKey) {
                    console.error("API Key is missing");
                    setAllMessages(prev => {
                        const sessionMsgs = prev[activeSessionId!] || [];
                        return {
                            ...prev,
                            [activeSessionId!]: sessionMsgs.map(msg => 
                                msg.id === aiMsgId ? { ...msg, text: "Error: API Key is missing" } : msg
                            )
                        };
                    });
                    setIsLoading(false);
                } else {
                    try {
                        // Extract prompt from text (remove "Generate an image for: " if present)
                        const prompt = text.replace(/^Generate an image for:\s*/i, '').replace(/^Create an image of:\s*/i, '').replace(/^Draw a picture of:\s*/i, '');
                        const base64Image = await generateImage(prompt, apiKey);
                        
                        if (base64Image) {
                            const imageMarkdown = `![Generated Image](data:image/png;base64,${base64Image})\n\n${t('imageGenerated')}: "${prompt}"`;
                            
                            setAllMessages(prev => {
                                const sessionMsgs = prev[activeSessionId!] || [];
                                return {
                                    ...prev,
                                    [activeSessionId!]: sessionMsgs.map(msg => 
                                        msg.id === aiMsgId ? { ...msg, text: imageMarkdown } : msg
                                    )
                                };
                            });
                        } else {
                            setAllMessages(prev => {
                                const sessionMsgs = prev[activeSessionId!] || [];
                                return {
                                    ...prev,
                                    [activeSessionId!]: sessionMsgs.map(msg => 
                                        msg.id === aiMsgId ? { ...msg, text: t('imageGenError') } : msg
                                    )
                                };
                            });
                        }
                    } catch (error) {
                        console.error("Image Gen Error:", error);
                        setAllMessages(prev => {
                            const sessionMsgs = prev[activeSessionId!] || [];
                            return {
                                ...prev,
                                [activeSessionId!]: sessionMsgs.map(msg => 
                                    msg.id === aiMsgId ? { ...msg, text: t('imageGenErrorGeneric') } : msg
                                )
                            };
                        });
                    } finally {
                        setIsLoading(false);
                    }
                }
                return; // Stop here, don't call text generation
            }
            // Text Generation Logic
            await streamGeminiResponse(
                newMessages,
                fullSystemInstruction,
                apiKey,
                settings.creativity,
                allUsedTools,
                (chunk) => {
                    setAllMessages(prev => {
                        const sessionMsgs = prev[activeSessionId!] || [];
                        const msgExists = sessionMsgs.some(m => m.id === aiMsgId);
                        if (!msgExists) return prev;
                        
                        return {
                            ...prev,
                            [activeSessionId!]: sessionMsgs.map(msg => 
                                msg.id === aiMsgId ? { ...msg, text: msg.text + chunk } : msg
                            )
                        };
                    });
                },
                (grounding) => {
                    setAllMessages(prev => {
                        const sessionMsgs = prev[activeSessionId!] || [];
                        return {
                            ...prev,
                            [activeSessionId!]: sessionMsgs.map(msg => 
                                msg.id === aiMsgId ? { ...msg, groundingChunks: grounding } : msg
                            )
                        };
                    });
                },
                () => {
                    setAllMessages(prev => {
                        const sessionMsgs = prev[activeSessionId!] || [];
                        // Only set error if we haven't received any text yet
                        return {
                            ...prev,
                            [activeSessionId!]: sessionMsgs.map(msg => 
                                msg.id === aiMsgId ? { ...msg, text: msg.text || t('geminiError') } : msg
                            )
                        };
                    });
                    setIsLoading(false);
                },
                (code, result) => {
                    if (code) {
                        setAllMessages(prev => {
                            const sessionMsgs = prev[activeSessionId!] || [];
                            return {
                                ...prev,
                                [activeSessionId!]: sessionMsgs.map(msg => 
                                    msg.id === aiMsgId ? { ...msg, agentLogs: [...(msg.agentLogs || []), { type: 'code', content: code }] } : msg
                                )
                            };
                        });
                    }
                    if (result) {
                        setAllMessages(prev => {
                            const sessionMsgs = prev[activeSessionId!] || [];
                            return {
                                ...prev,
                                [activeSessionId!]: sessionMsgs.map(msg => 
                                    msg.id === aiMsgId ? { ...msg, agentLogs: [...(msg.agentLogs || []), { type: 'result', content: result }] } : msg
                                )
                            };
                        });
                    }
                },
                (action, value) => handleAppControl(action, value),
                selectedModel.id,
                (fact) => handleLearnFact(fact),
                (observation) => handleStudyBehavior(observation),
                (thought) => {
                    setAllMessages(prev => {
                        const sessionMsgs = prev[activeSessionId!] || [];
                        return {
                            ...prev,
                            [activeSessionId!]: sessionMsgs.map(msg => 
                                msg.id === aiMsgId ? { ...msg, thought: (msg.thought || "") + thought } : msg
                            )
                        };
                    });
                },
                (signature) => {
                    setAllMessages(prev => {
                        const sessionMsgs = prev[activeSessionId!] || [];
                        return {
                            ...prev,
                            [activeSessionId!]: sessionMsgs.map(msg => 
                                msg.id === aiMsgId ? { ...msg, thoughtSignature: signature } : msg
                            )
                        };
                    });
                }
            );
            setIsLoading(false);
            
            // Final check: if message is still blank, set a fallback
            setAllMessages(prev => {
                const sessionMsgs = prev[activeSessionId!] || [];
                const aiMsg = sessionMsgs.find(m => m.id === aiMsgId);
                if (aiMsg && !aiMsg.text) {
                    let fallbackText = t('geminiError') || "No response received. Please try again.";
                    if (aiMsg.agentLogs && aiMsg.agentLogs.length > 0) {
                        fallbackText = "*(Action completed silently)*";
                    }
                    return {
                        ...prev,
                        [activeSessionId!]: sessionMsgs.map(msg => 
                            msg.id === aiMsgId ? { ...msg, text: fallbackText } : msg
                        )
                    };
                }
                return prev;
            });
        } catch (error) {
            console.error("handleSendMessage Error:", error);
            // Display error in UI - replace placeholder if it exists
            setAllMessages(prev => {
                const sid = activeSessionId || currentSessionId;
                if (!sid) return prev;
                const sessionMsgs = prev[sid] || [];
                const hasPlaceholder = sessionMsgs.some(m => m.id === aiMsgId);
                
                if (hasPlaceholder) {
                    return {
                        ...prev,
                        [sid]: sessionMsgs.map(msg => 
                            msg.id === aiMsgId ? { ...msg, text: `Error: ${error instanceof Error ? error.message : String(error)}` } : msg
                        )
                    };
                } else {
                    return {
                        ...prev,
                        [sid]: [...sessionMsgs, {
                            id: Date.now().toString(),
                            role: 'model',
                            text: `Error: ${error instanceof Error ? error.message : String(error)}`,
                            createdAt: Date.now()
                        }]
                    };
                }
            });
        } finally {
            setIsLoading(false);
        }
    };

    const handleTabClick = (tabId: string) => {
        setActiveTabId(tabId);
        const tab = activeTabs.find(t => t.id === tabId);
        if (tab && tab.type === 'chat') {
            setCurrentSessionId(tabId);
            setIsAppCreatorOpen(false);
            setIsPageOpen(false);
            setIsCanvasOpen(false);
            setIsWorkspaceOpen(false);
        } else if (tab && tab.type === 'app') {
            setCurrentSessionId(tabId);
            setIsAppCreatorOpen(true);
            setIsPageOpen(false);
            setIsCanvasOpen(false);
            setIsWorkspaceOpen(false);
        }
    };

    const handleCloseTab = (tabId: string, e: React.MouseEvent) => {
        e.stopPropagation();
        const newTabs = activeTabs.filter(t => t.id !== tabId);
        setActiveTabs(newTabs);
        if (activeTabId === tabId) {
            setActiveTabId(newTabs.length > 0 ? newTabs[newTabs.length - 1].id : null);
        }
    };

    const handleMessageTool = (msg: Message, toolId: string, isImproveTool = false) => {
        const tool = isImproveTool ? IMPROVE_TOOLS.find(t => t.id === toolId) : TOOLS.find(t => t.id === toolId);
        if(!tool) return;
        setActiveMessageEditId(null);
        setActiveMessageImproveId(null);
        setShowMoreEditTools(false);
        if (tool.clientAction === 'copy') { navigator.clipboard.writeText(msg.text); return; }
        if (tool.promptModifier) handleSendMessage(`Context: "${msg.text}"\n\nTask: ${tool.promptModifier}`, [], [], toolId);
    };

    const handleGenerateApp = async (prompt: string) => {
        if (!apiKey || !currentSessionId) return;
        setIsGeneratingApp(true);
        try {
            const code = await generateApp(prompt, apiKey);
            updateAppCreatorContent(code);
        } catch (e) {
            console.error("App generation failed", e);
        } finally {
            setIsGeneratingApp(false);
        }
    };

    const handleEditApp = async (prompt: string) => {
        if (!apiKey || !currentSessionId) return;
        const currentSession = getCurrentSession();
        const currentCode = currentSession?.appCreatorContent || '';
        if (!currentCode) {
            // If no code exists, treat it as a new generation
            return handleGenerateApp(prompt);
        }
        
        setIsGeneratingApp(true);
        try {
            const code = await editApp(currentCode, prompt, apiKey);
            updateAppCreatorContent(code);
        } catch (e) {
            console.error("App editing failed", e);
        } finally {
            setIsGeneratingApp(false);
        }
    };

    const handleImprovePrompt = async (prompt: string) => {
        if (!apiKey) return prompt;
        return await improvePrompt(prompt, apiKey);
    };

    const handleNewChat = () => {
        if (!currentUser) return;
        setCurrentSessionId(null);
        setIsImagineMode(false);
        setIsVoiceMode(false);
        setIsPageOpen(false);
        setIsAppCreatorOpen(false);
        if (window.innerWidth < 768) setIsSidebarOpen(false);
    };

    const handleNewPage = () => {
        if (!currentUser) return;
        
        // Reset modes
        setIsImagineMode(false);
        setIsVoiceMode(false);
        setIsAppCreatorOpen(false);
        setIsPageOpen(true);
        
        // Create a new session with a welcome message
        const newId = Date.now().toString();
        const welcomeMsg: Message = {
            id: (Date.now() + 1).toString(),
            role: 'model',
            text: t('zenPageWelcome'),
            createdAt: Date.now() + 1
        };
        
        const newSession: ChatSession = { 
            id: newId, 
            userId: currentUser.id,
            title: t('newZenPage'), 
            updatedAt: Date.now(),
            pageContent: '' 
        };
        
        setSessions(prev => [newSession, ...prev]);
        setCurrentSessionId(newId);
        setAllMessages(prev => ({ ...prev, [newId]: [welcomeMsg] }));
        
        // Add tab
        const tabId = 'page-' + newId;
        setActiveTabs(prev => [...prev, { id: tabId, type: 'page', title: t('newZenPage') }]);
        setActiveTabId(tabId);
        
        if (window.innerWidth < 768) setIsSidebarOpen(false);
    };

    const handleAppCreator = () => {
        if (!currentUser) return;
        
        // Reset modes
        setIsImagineMode(false);
        setIsVoiceMode(false);
        setIsPageOpen(false);
        setIsAppCreatorOpen(true);
        
        // Create a new session with a welcome message
        const newId = Date.now().toString();
        const welcomeMsg: Message = {
            id: (Date.now() + 1).toString(),
            role: 'model',
            text: "Welcome to App Creator! I'm Zen 3.1 Pro, and I'm ready to build your custom mini-app. Just tell me what you need in the prompt below.",
            createdAt: Date.now() + 1
        };
        
        const newSession: ChatSession = { 
            id: newId, 
            userId: currentUser.id,
            title: "New App", 
            updatedAt: Date.now(),
            appCreatorContent: '' 
        };
        
        setSessions(prev => [newSession, ...prev]);
        setCurrentSessionId(newId);
        setAllMessages(prev => ({ ...prev, [newId]: [welcomeMsg] }));
        
        // Add tab
        const tabId = 'app-' + newId;
        setActiveTabs(prev => [...prev, { id: tabId, type: 'app', title: 'App Creator' }]);
        setActiveTabId(tabId);
        
        if (window.innerWidth < 768) setIsSidebarOpen(false);
    };

    const handleDeleteSession = (e: React.MouseEvent, id: string) => {
        e.stopPropagation();
        setSessions(prev => prev.map(s => s.id === id ? { ...s, deletedAt: Date.now() } : s));
        if (currentSessionId === id) {
            const my = sessions.filter(s => s.userId === currentUser?.id && s.id !== id && !s.deletedAt);
            if (my.length > 0) setCurrentSessionId(my[0].id);
            else handleNewChat();
        }
    };

    const handleRenameSession = (id: string, newTitle: string) => {
        setSessions(prev => prev.map(s => s.id === id ? { ...s, title: newTitle, updatedAt: Date.now() } : s));
    };

    const handlePlayAudio = async (msg: Message) => {
        if (playingAudioId === msg.id) {
            if (audioRef.current) {
                audioRef.current.pause();
                audioRef.current = null;
            }
            setPlayingAudioId(null);
            return;
        }

        setPlayingAudioId(msg.id);
        
        const audioUrls = await generateSpeech(msg.text, apiKey);
        if (audioUrls && audioUrls.length > 0) {
            if (audioRef.current) {
                audioRef.current.pause();
            }
            
            let currentAudioIndex = 0;
            
            const playNext = () => {
                if (currentAudioIndex < audioUrls.length) {
                    const audio = new Audio(audioUrls[currentAudioIndex]);
                    audioRef.current = audio;
                    audio.onended = () => {
                        currentAudioIndex++;
                        playNext();
                    };
                    audio.play();
                } else {
                    setPlayingAudioId(null);
                }
            };
            
            playNext();
        } else {
            setPlayingAudioId(null);
        }
    };

    const startRenamingCurrent = () => {
        const current = getCurrentSession();
        if (current) {
            setRenameValue(current.title);
            setIsRenamingCurrent(true);
        }
    };

    const saveRenameCurrent = () => {
        if (currentSessionId && renameValue.trim()) {
            handleRenameSession(currentSessionId, renameValue.trim());
        }
        setIsRenamingCurrent(false);
    };

    const handleClearAllChats = () => {
        setSessions([]);
        setAllMessages({});
        setCurrentSessionId(null);
        setSettingsOpen(false);
    };

    const handleZenAssistPage = async (content: string): Promise<string> => {
        if (!apiKey) return content;
        
        const prompt = `You are a professional editor. Refine and improve the following text, maintaining its original meaning but enhancing clarity, flow, and impact. Return ONLY the refined text.\n\nText to refine:\n${content}`;
        
        try {
            let fullText = '';
            await streamGeminiResponse(
                [{ id: 'assist', role: 'user', text: prompt, createdAt: Date.now() }],
                "You are an expert editor. Provide only the refined text.",
                apiKey,
                0.3,
                [],
                (chunk) => { fullText += chunk; },
                () => {},
                () => {}
            );
            return fullText || content;
        } catch (error) {
            console.error("Zen Assist Error:", error);
            return content;
        }
    };

    const handleExportData = () => {
        const data = {
            sessions,
            messages: allMessages,
            settings,
            customPersonas
        };
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `zenai_backup_${new Date().toISOString().split('T')[0]}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    };

    const isNewChat = getCurrentMessages().length === 0;

    // Mini Tools for the Edit Menu
    const coreEditTools = ['expand', 'fix_grammar', 'tone_casual', 'tone_formal'];

    const MessageEditMenu = ({ msg, isUser = false }: { msg: Message, isUser?: boolean }) => (
        <div className={`absolute bottom-full mb-2 ${isUser ? 'right-0' : 'left-0'} z-50 bg-white dark:bg-dark-input border border-light-border dark:border-dark-border rounded-2xl shadow-2xl p-1.5 w-56 animate-slide-up ring-1 ring-black/5`}>
            <div className="px-3 py-2 text-[10px] font-bold uppercase tracking-wider text-light-secondary dark:text-dark-secondary mb-1">Refine Message</div>
            {coreEditTools.map(toolId => {
                const tool = TOOLS.find(t => t.id === toolId);
                if (!tool) return null;
                return (
                    <button 
                        key={toolId}
                        onClick={() => handleMessageTool(msg, toolId)}
                        className="w-full flex items-center justify-between px-3 py-2.5 hover:bg-light-hover dark:hover:bg-dark-hover rounded-xl text-left transition-all group"
                    >
                        <div className="flex items-center gap-3">
                            <div className="p-1.5 rounded-lg bg-light-hover dark:bg-dark-hover group-hover:bg-white dark:group-hover:bg-dark-main transition-all shadow-sm">
                                <DynamicIcon name={tool.icon} size={14} style={{ color: settings.accentColor }} />
                            </div>
                            <span className="text-xs font-semibold">{tool.name}</span>
                        </div>
                    </button>
                );
            })}
             <div className="h-[1px] bg-light-border/10 dark:border-dark-border/10 my-1.5 mx-2"></div>
             <button 
                onClick={() => { setActiveMessageEditId(null); setActiveMessageImproveId(msg.id); }}
                className="w-full flex items-center justify-between px-3 py-2.5 hover:bg-light-hover dark:hover:bg-dark-hover rounded-xl text-left transition-all group"
                style={{ color: settings.accentColor }}
            >
                <div className="flex items-center gap-3">
                    <div className="p-1.5 rounded-lg bg-opacity-10" style={{ backgroundColor: settings.accentColor }}>
                        <Sparkles size={14} />
                    </div>
                    <span className="text-xs font-bold">{t('moreImprovements')}</span>
                </div>
                <ArrowRight size={14} />
            </button>
        </div>
    );

    const ImproveMenu = ({ msg }: { msg: Message }) => (
        <div className="absolute bottom-full mb-2 left-0 z-50 bg-white dark:bg-dark-input border border-light-border dark:border-dark-border rounded-2xl shadow-2xl p-2 w-72 animate-slide-up ring-1 ring-black/5 h-80 overflow-y-auto custom-scroll">
            <div className="px-3 py-2 text-[10px] font-bold uppercase tracking-wider text-light-secondary dark:text-dark-secondary mb-2 sticky top-0 bg-white dark:bg-dark-input z-10">{t('improveAnswer')}</div>
            <div className="grid grid-cols-1 gap-1">
                {IMPROVE_TOOLS.map(tool => (
                    <button 
                        key={tool.id}
                        onClick={() => handleMessageTool(msg, tool.id, true)}
                        className="w-full flex items-center gap-4 px-3 py-2.5 hover:bg-light-hover dark:hover:bg-dark-hover rounded-xl text-left transition-all group"
                    >
                        <div className="p-2 rounded-lg bg-light-hover dark:bg-dark-hover group-hover:bg-white dark:group-hover:bg-dark-main transition-all shadow-sm" style={{ color: settings.accentColor }}>
                             <DynamicIcon name={tool.icon} size={16} />
                        </div>
                        <div className="flex flex-col">
                            <span className="text-xs font-bold tracking-tight">{tool.name}</span>
                            <span className="text-[10px] text-light-secondary dark:text-dark-secondary line-clamp-1 opacity-70">{tool.description}</span>
                        </div>
                    </button>
                ))}
            </div>
        </div>
    );

    const ChatContent = (isFloatingUI: boolean = false) => (
        <div className={`flex flex-col h-full relative ${isFloatingUI ? 'bg-transparent' : 'bg-light-main dark:bg-dark-main'} transition-colors duration-300`}>
            {/* Tab Bar */}
            {activeTabs.length > 0 && (
                <div className="flex items-center gap-1 px-4 py-2 bg-white/50 dark:bg-dark-sidebar/50 backdrop-blur-xl border-b border-light-border/10 dark:border-dark-border/10 overflow-x-auto custom-scroll shrink-0 z-30">
                    {activeTabs.map(tab => (
                        <button
                            key={tab.id}
                            onClick={() => handleTabClick(tab.id)}
                            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all shrink-0 group ${activeTabId === tab.id ? 'text-white shadow-lg' : 'text-light-secondary dark:text-dark-secondary hover:bg-light-hover dark:hover:bg-dark-hover'}`}
                            style={activeTabId === tab.id ? { backgroundColor: settings.accentColor, boxShadow: `0 10px 15px -3px ${settings.accentColor}33` } : {}}
                        >
                            <DynamicIcon name={tab.type === 'chat' ? 'MessageSquare' : tab.type === 'app' ? 'Zap' : 'FileText'} size={14} />
                            <span className="max-w-[120px] truncate">{tab.title}</span>
                            <div 
                                onClick={(e) => handleCloseTab(tab.id, e)}
                                className={`p-1 rounded-md transition-all opacity-0 group-hover:opacity-100 hover:bg-red-500 hover:text-white`}
                            >
                                <X size={10} />
                            </div>
                        </button>
                    ))}
                    <button 
                        onClick={handleNewChat}
                        className="p-2 rounded-xl text-light-secondary dark:text-dark-secondary hover:bg-light-hover dark:hover:bg-dark-hover transition-all"
                    >
                        <PlusCircle size={16} />
                    </button>
                </div>
            )}

            {/* Header */}
            {!isMobile && (
                <div className="flex items-center justify-between px-6 py-4 shrink-0 z-20">
                    <div className="flex items-center gap-4">
                        {!isSidebarOpen && !isFloating && (
                            <button onClick={() => setIsSidebarOpen(true)} className="p-2.5 hover:bg-light-hover dark:hover:bg-dark-hover rounded-xl text-light-secondary dark:text-dark-secondary transition-all shadow-sm"><PanelLeftOpen size={20} /></button>
                        )}
                        <div className="flex flex-col">
                            <div className="flex items-center gap-2">
                                <h1 className="text-lg font-display font-bold tracking-tight text-light-text dark:text-dark-text">Zen AI Max</h1>
                            </div>
                            <p className="text-xs text-light-secondary dark:text-dark-secondary font-medium opacity-60">{currentPersona.description}</p>
                        </div>
                    </div>
                    <div className="flex items-center gap-3">
                        <button onClick={() => setPersonaSelectorOpen(true)} className="p-2.5 hover:bg-light-hover dark:hover:bg-dark-hover rounded-xl text-light-secondary dark:text-dark-secondary transition-all shadow-sm"><Smile size={20} /></button>
                        <button onClick={() => setSettingsOpen(true)} className="p-2.5 hover:bg-light-hover dark:hover:bg-dark-hover rounded-xl text-light-secondary dark:text-dark-secondary transition-all shadow-sm"><SettingsIcon size={20} /></button>
                    </div>
                </div>
            )}

            <div className="flex-1 flex overflow-hidden">
                <div className="flex-1 flex flex-col h-full overflow-hidden">
                    {/* Messages */}
                    <div className="flex-1 overflow-y-auto custom-scroll px-4 relative flex flex-col">
                        <style>{`
                            @keyframes color-pulse {
                                0% { color: #3b82f6; }
                                14% { color: #8b5cf6; }
                                28% { color: #ec4899; }
                                42% { color: #f43f5e; }
                                57% { color: #f97316; }
                                71% { color: #eab308; }
                                85% { color: #22c55e; }
                                100% { color: #3b82f6; }
                            }
                        `}</style>
                        {isNewChat ? (
                            <div className="flex-1 flex flex-col items-center justify-center p-4 md:p-8 text-center">
                                <div className="animate-fade-in flex flex-col items-center" style={{ animationDuration: '0.8s' }}>
                                    <div className="mb-6 md:mb-8 p-3 md:p-4 rounded-3xl bg-light-hover/30 dark:bg-dark-hover/30 backdrop-blur-md border border-light-border/10 dark:border-dark-border/10 shadow-2xl relative group">
                                        <div className="absolute inset-0 bg-gradient-to-tr from-purple-500/20 to-blue-500/20 rounded-3xl blur-xl opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
                                        <AppIcon size={isMobile ? 60 : 80} className="relative z-10" />
                                    </div>
                                    <h1 className="text-4xl sm:text-5xl md:text-7xl font-display font-bold mb-4 md:mb-6 tracking-tight text-light-text dark:text-dark-text">
                                        {t('hello')} <span style={{ animation: 'color-pulse 8s infinite linear' }}>{currentUser?.username?.split(' ')[0] || 'there'}</span>
                                    </h1>
                                </div>
                                
                                <div className="animate-slide-up" style={{ animationDelay: '0.2s', animationFillMode: 'backwards' }}>
                                    <h2 className="text-lg md:text-2xl font-sans text-light-secondary dark:text-dark-secondary mb-8 md:mb-12 max-w-2xl leading-relaxed font-light px-4">
                                        {t('howCanIHelp')}
                                    </h2>
                                </div>
                                
                                <div className={`flex flex-wrap justify-center gap-2 md:gap-3 w-full max-w-3xl mt-4 animate-slide-up px-4`} style={{ animationDelay: '0.4s', animationFillMode: 'backwards' }}>
                                {chatSuggestions.map((suggestion, i) => (
                                    <button 
                                            key={i} 
                                            onClick={() => handleSendMessage(suggestion.text)} 
                                            className="group relative overflow-hidden bg-light-input dark:bg-dark-input hover:bg-light-hover dark:hover:bg-dark-hover px-4 md:px-5 py-3 md:py-3.5 rounded-full text-left transition-all border border-light-border dark:border-dark-border flex items-center gap-3 md:gap-4 shadow-sm hover:shadow-md hover:-translate-y-1 w-full sm:w-auto"
                                        >
                                        <div 
                                                className="p-2 rounded-xl transition-colors group-hover:text-white shrink-0"
                                                style={{ color: settings.accentColor, backgroundColor: `${settings.accentColor}15` }}
                                        >
                                                <DynamicIcon name={suggestion.icon} size={isMobile ? 16 : 18} />
                                        </div>
                                        <span className="font-medium text-xs md:text-sm text-light-text dark:text-dark-text group-hover:text-light-text dark:group-hover:text-dark-text truncate">{suggestion.text}</span>
                                        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/5 to-transparent translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-1000" />
                                    </button>
                                ))}
                                </div>
                            </div>
                        ) : (
                            <div className="w-full max-w-[900px] mx-auto py-4 md:py-8 space-y-6 md:space-y-8 flex-1 px-4 md:px-6">
                                {getCurrentMessages().map((msg, idx) => (
                                    <div key={idx} className={`w-full flex ${msg.role === 'model' ? 'justify-start' : 'justify-end'} group relative animate-fade-in`}>
                                        {msg.role === 'model' && (
                                            <div className="flex gap-3 md:gap-4 max-w-[95%] md:max-w-[85%]">
                                                <div className="mt-1 flex-shrink-0">
                                                    <div className="w-7 h-7 md:w-8 md:h-8 rounded-full bg-light-hover dark:bg-dark-hover flex items-center justify-center border border-light-border dark:border-dark-border shadow-sm">
                                                        <AppIcon size={isMobile ? 14 : 18} />
                                                    </div>
                                                </div>
                                                <div className="flex-1 min-w-0 pt-1">
                                                    {msg.text === '' && isLoading ? (
                                                        <ThinkingIndicator />
                                                    ) : (
                                                        <div 
                                                            className="prose dark:prose-invert max-w-none text-sm md:text-[15px] leading-relaxed font-sans px-4 md:px-5 py-2.5 md:py-3 rounded-[28px] md:rounded-[32px] transition-all duration-300 border"
                                                            style={{ 
                                                                backgroundColor: `${settings.accentColor}10`,
                                                                color: settings.theme === 'dark' ? '#e3e3e3' : '#1f1f1f',
                                                                borderColor: `${settings.accentColor}30`,
                                                                backdropFilter: 'blur(4px)'
                                                            }}
                                                        >
                                                            <ReactMarkdown 
                                                                remarkPlugins={[remarkGfm]}
                                                                components={{
                                                                    img: ({ node, ...props }) => (
                                                                        <img 
                                                                            {...props} 
                                                                            src={props.src || null} 
                                                                            referrerPolicy="no-referrer"
                                                                            className="max-w-full h-auto rounded-xl md:rounded-2xl shadow-lg my-4 border border-light-border/20 dark:border-dark-border/20"
                                                                        />
                                                                    )
                                                                }}
                                                            >
                                                                {msg.text}
                                                            </ReactMarkdown>
                                                        </div>
                                                    )}
                                                    
                                                    {msg.toolLayouts && msg.toolLayouts.length > 0 && (
                                                        <div className="mt-4 space-y-2">
                                                            {msg.toolLayouts.map((tool, i) => (
                                                                <div key={i} className="flex items-start gap-3 p-3 rounded-2xl bg-light-input dark:bg-dark-input border border-light-border dark:border-dark-border shadow-sm">
                                                                    <div className="p-2 rounded-xl bg-white dark:bg-[#1a1a1a] shadow-sm border border-black/5 dark:border-white/5">
                                                                        <DynamicIcon name={tool.icon} size={16} style={{ color: settings.accentColor }} />
                                                                    </div>
                                                                    <div className="pt-0.5">
                                                                        <div className="text-sm font-semibold text-light-text dark:text-dark-text tracking-tight">{tool.name}</div>
                                                                        <div className="text-xs text-light-secondary dark:text-dark-secondary mt-0.5 leading-relaxed">{tool.description}</div>
                                                                    </div>
                                                                </div>
                                                            ))}
                                                        </div>
                                                    )}

                                                    {msg.agentLogs && msg.agentLogs.length > 0 && (
                                                        <div className="mt-4 space-y-2">
                                                            {msg.agentLogs.map((log, i) => (
                                                                <div key={i} className={`p-3 rounded-xl text-xs font-mono overflow-x-auto border ${log.type === 'code' ? 'bg-[#0a0a0a] text-emerald-400 border-emerald-500/20' : 'bg-[#111] text-gray-300 border-white/10'}`}>
                                                                    <div className="text-[9px] uppercase tracking-widest opacity-50 mb-2 font-bold">{log.type === 'code' ? 'Agent Executing' : 'Result'}</div>
                                                                    <pre className="m-0 whitespace-pre-wrap leading-relaxed">{log.content}</pre>
                                                                </div>
                                                            ))}
                                                        </div>
                                                    )}

                                                    {msg.groundingChunks && msg.groundingChunks.length > 0 && (
                                                        <div className="mt-4">
                                                            <details className="group/grounding">
                                                                <summary className="flex items-center gap-2 text-xs font-bold text-blue-500 cursor-pointer hover:text-blue-600 transition-colors list-none select-none">
                                                                    <Globe size={14} /> 
                                                                    <span>Sources ({msg.groundingChunks.length})</span>
                                                                    <ChevronDown size={12} className="group-open/grounding:rotate-180 transition-transform" />
                                                                </summary>
                                                                <div className="mt-3 flex flex-col gap-2 p-3 bg-blue-500/5 rounded-2xl border border-blue-500/10 animate-fade-in">
                                                                    {msg.groundingChunks.map((chunk, i) => (
                                                                        <a 
                                                                            key={i} 
                                                                            href={chunk.web?.uri} 
                                                                            target="_blank" 
                                                                            rel="noopener noreferrer"
                                                                            className="text-xs text-light-secondary dark:text-dark-secondary hover:text-blue-500 flex items-center gap-3 truncate group/link"
                                                                        >
                                                                            <span className="w-5 h-5 flex items-center justify-center bg-blue-500/10 rounded-md text-[10px] font-bold text-blue-500 shrink-0 group-hover/link:bg-blue-500 group-hover/link:text-white transition-colors">{i + 1}</span>
                                                                            <span className="truncate">{chunk.web?.title || chunk.web?.uri}</span>
                                                                        </a>
                                                                    ))}
                                                                </div>
                                                            </details>
                                                        </div>
                                                    )}

                                                    <div className={`flex flex-wrap gap-1 mt-3 ${isMobile ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'} transition-opacity`}>
                                                        <button 
                                                            className={`p-1.5 rounded-lg hover:bg-light-hover dark:hover:bg-dark-hover transition-colors ${playingAudioId === msg.id ? 'text-purple-500 bg-purple-500/10' : 'text-light-secondary dark:text-dark-secondary'}`}
                                                            onClick={() => handlePlayAudio(msg)} 
                                                            title={playingAudioId === msg.id ? "Stop reading" : "Read aloud"}
                                                        >
                                                            {playingAudioId === msg.id ? <Square size={14} className="fill-current" /> : <Volume2 size={14} />}
                                                        </button>
                                                        <button className="p-1.5 rounded-lg hover:bg-light-hover dark:hover:bg-dark-hover text-light-secondary dark:text-dark-secondary transition-colors" onClick={() => handleMessageTool(msg, 'copy')} title="Copy message"><Copy size={14} /></button>
                                                        <div className="relative">
                                                            <button 
                                                                className={`flex items-center gap-1.5 px-2 py-1.5 rounded-lg text-xs font-semibold hover:bg-light-hover dark:hover:bg-dark-hover text-light-secondary dark:text-dark-secondary hover:text-light-text dark:hover:text-dark-text transition-colors`}
                                                                onClick={() => { setActiveMessageEditId(activeMessageEditId === msg.id ? null : msg.id); setActiveMessageImproveId(null); }}
                                                            >
                                                                <Edit2 size={12} /> <span className={isMobile ? 'hidden' : 'inline'}>Refine</span>
                                                            </button>
                                                            {activeMessageEditId === msg.id && <MessageEditMenu msg={msg} />}
                                                        </div>
                                                        <div className="relative">
                                                            <button 
                                                                className={`flex items-center gap-1.5 px-2 py-1.5 rounded-lg text-xs font-semibold hover:bg-light-hover dark:hover:bg-dark-hover text-light-secondary dark:text-dark-secondary hover:text-purple-500 dark:hover:text-purple-400 transition-colors`}
                                                                onClick={() => { setActiveMessageImproveId(activeMessageImproveId === msg.id ? null : msg.id); setActiveMessageEditId(null); }}
                                                            >
                                                                <Sparkles size={12} /> <span className={isMobile ? 'hidden' : 'inline'}>Improve</span>
                                                            </button>
                                                            {activeMessageImproveId === msg.id && <ImproveMenu msg={msg} />}
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        )}
                                        {msg.role === 'user' && (
                                            <div className="flex flex-col items-end max-w-[92%] md:max-w-[85%]">
                                                <div 
                                                    className="px-4 md:px-6 py-2.5 md:py-3.5 rounded-[28px] md:rounded-[32px] text-sm md:text-[15px] leading-relaxed relative border shadow-sm font-sans transition-all duration-300"
                                                    style={{ 
                                                        backgroundColor: settings.accentColor,
                                                        color: '#ffffff',
                                                        borderColor: 'transparent',
                                                        boxShadow: `0 4px 14px 0 ${settings.accentColor}33`
                                                    }}
                                                >
                                                    <div className="whitespace-pre-wrap">{msg.text}</div>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                ))}
                                <div ref={chatEndRef} className="h-4" />
                            </div>
                        )}
                    </div>

                    {/* Input Area */}
                    <div className="w-full pt-2 shrink-0 bg-transparent relative z-20 pb-2 md:pb-4">
                        <div className="max-w-[900px] mx-auto px-2 md:px-4">
                            <InputArea 
                                onSend={handleSendMessage} 
                                onToolSelect={handleToolClick} 
                                onImprovePrompt={handleImprovePrompt}
                                isLoading={isLoading} 
                                accentColor={settings.accentColor} 
                                language={settings.language}
                                blockedFeatures={settings.security?.blockedFeatures}
                                isWebSearchEnabled={isWebSearchEnabled}
                                onToggleWebSearch={() => setIsWebSearchEnabled(!isWebSearchEnabled)}
                                selectedModel={selectedModel}
                                onModelSelect={(model) => {
                                    setSelectedModel(model);
                                    setSettings(prev => ({ ...prev, model: model.id }));
                                }}
                                pinnedTools={pinnedTools}
                                onPinTool={(id) => setPinnedTools(prev => prev.includes(id) ? prev.filter(t => t !== id) : [...prev, id])}
                                apiKey={apiKey}
                                isMobile={isMobile}
                                isTablet={isTablet}
                            />
                        </div>
                    </div>
                </div>

                {isAgentOpen && (
                    <AgentView 
                        logs={getCurrentMessages().slice().reverse().find(m => m.agentLogs && m.agentLogs.length > 0)?.agentLogs || []} 
                        onClose={() => setIsAgentOpen(false)} 
                        accentColor={settings.accentColor} 
                        language={settings.language}
                        onOSCommand={handleOSCommand}
                    />
                )}

                {isCanvasOpen && (
                    <CanvasView 
                        content={getCurrentSession()?.canvasContent || ''} 
                        onUpdate={updateCanvasContent} 
                        onClose={() => setIsCanvasOpen(false)} 
                        accentColor={settings.accentColor} 
                    />
                )}

                {isWorkspaceOpen && (
                    <WorkspaceView 
                        content={getCurrentSession()?.workspaceContent || ''} 
                        onUpdate={updateWorkspaceContent} 
                        onClose={() => setIsWorkspaceOpen(false)} 
                        accentColor={settings.accentColor} 
                    />
                )}

                {isPageOpen && (
                    <div className="h-full border-l border-light-border dark:border-dark-border shadow-2xl animate-slide-in-right">
                        <PageView 
                            initialContent={getCurrentSession()?.pageContent || ''} 
                            onSave={(content) => {
                                updatePageContent(content);
                                setIsPageOpen(false);
                            }} 
                            onClose={() => setIsPageOpen(false)} 
                            accentColor={settings.accentColor}
                            onZenAssist={handleZenAssistPage}
                        />
                    </div>
                )}

                {isAppCreatorOpen && (
                    <AppCreatorView 
                        content={getCurrentSession()?.appCreatorContent || ''} 
                        onUpdate={updateAppCreatorContent} 
                        onClose={() => setIsAppCreatorOpen(false)} 
                        accentColor={settings.accentColor}
                        language={settings.language}
                        onGenerate={handleGenerateApp}
                        onEdit={handleEditApp}
                        isGenerating={isGeneratingApp}
                    />
                )}
            </div>
        </div>
    );

    const handleTogglePin = (toolId: string) => {
        setSettings(prev => {
            const currentPins = prev.pinnedTools || [];
            const newPins = currentPins.includes(toolId) 
                ? currentPins.filter(id => id !== toolId)
                : [...currentPins, toolId];
            return { ...prev, pinnedTools: newPins };
        });
    };

    if (!currentUser) return <AuthScreen onLogin={handleLogin} language={settings.language} />;

    return (
        <div className="w-full h-full flex overflow-hidden bg-light-main dark:bg-[#050505]">
            <div className="flex h-screen w-full text-light-text dark:text-dark-text font-sans overflow-hidden transition-colors duration-300 relative">
                
                {/* Background Elements */}
                <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none opacity-40">
                    <div className="absolute -top-[10%] -left-[10%] w-[60%] h-[60%] bg-purple-500/10 dark:bg-purple-900/10 rounded-full blur-[120px] animate-pulse"></div>
                    <div className="absolute top-[40%] -right-[10%] w-[50%] h-[50%] bg-blue-500/10 dark:bg-blue-900/10 rounded-full blur-[100px] animate-pulse delay-700"></div>
                    <div className="absolute -bottom-[20%] left-[20%] w-[70%] h-[50%] bg-emerald-500/10 dark:bg-emerald-900/10 rounded-full blur-[140px] animate-pulse delay-1000"></div>
                </div>

                <div className="flex h-full w-full overflow-hidden relative z-10">
                    {/* Mobile Sidebar Backdrop */}
                    <AnimatePresence>
                        {isSidebarOpen && isMobile && (
                            <motion.div 
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                exit={{ opacity: 0 }}
                                onClick={() => setIsSidebarOpen(false)}
                                className="absolute inset-0 bg-black/40 backdrop-blur-sm z-[35]"
                            />
                        )}
                    </AnimatePresence>

                    <Sidebar 
                        isOpen={isSidebarOpen} 
                        toggleSidebar={() => setIsSidebarOpen(!isSidebarOpen)}
                        sessions={getMySessions()}
                        currentSessionId={currentSessionId}
                        onSelectSession={(id) => { 
                            setCurrentSessionId(id); 
                            setIsImagineMode(false); 
                            setIsVoiceMode(false); 
                            setIsPageOpen(false); 
                            setIsAppCreatorOpen(false); 
                            // Add to tabs if not exists
                            const session = sessions.find(s => s.id === id);
                            if (session && !activeTabs.find(t => t.id === id)) {
                                setActiveTabs(prev => [...prev, { id: session.id, type: 'chat', title: session.title }]);
                            }
                            setActiveTabId(id);
                            if (isMobile) setIsSidebarOpen(false);
                        }}
                        onNewChat={() => { handleNewChat(); if (isMobile) setIsSidebarOpen(false); }}
                        onNewPage={() => { handleNewPage(); if (isMobile) setIsSidebarOpen(false); }}
                        onAppCreator={() => { handleAppCreator(); if (isMobile) setIsSidebarOpen(false); }}
                        onImagine={() => { setIsImagineMode(true); setIsVoiceMode(false); setIsPageOpen(false); setIsAppCreatorOpen(false); if (isMobile) setIsSidebarOpen(false); }}
                        onVoiceMode={() => { setIsVoiceMode(true); setIsImagineMode(false); setIsPageOpen(false); setIsAppCreatorOpen(false); if (isMobile) setIsSidebarOpen(false); }}
                        onAgentMode={() => { setIsAgentOpen(true); setIsImagineMode(false); setIsVoiceMode(false); setIsPageOpen(false); setIsAppCreatorOpen(false); if (isMobile) setIsSidebarOpen(false); }}
                        onOpenSettings={() => { setSettingsOpen(true); if (isMobile) setIsSidebarOpen(false); }}
                        onOpenExperimental={() => { setIsToolExplorerOpen(true); if (isMobile) setIsSidebarOpen(false); }}
                        toggleFloating={() => setIsFloating(!isFloating)}
                        accentColor={settings.accentColor}
                        onDeleteSession={handleDeleteSession}
                        onRenameSession={handleRenameSession}
                        currentUser={currentUser}
                        onLogout={handleLogout}
                        onOpenProfile={() => { setUserProfileOpen(true); if (isMobile) setIsSidebarOpen(false); }}
                        onExploreTools={() => { setExploreToolsOpen(true); if (isMobile) setIsSidebarOpen(false); }}
                        language={settings.language}
                        blockedFeatures={settings.security?.blockedFeatures}
                        onToolClick={(toolId) => { handleToolClick(toolId); if (isMobile) setIsSidebarOpen(false); }}
                        pinnedTools={settings.pinnedTools || []}
                        onTogglePin={handleTogglePin}
                        isMobile={isMobile}
                        isTablet={isTablet}
                    />

                    <div className={`flex-1 flex flex-col h-full relative z-10 ${isFloating ? 'pointer-events-none opacity-50 blur-sm scale-[0.98]' : ''} transition-all duration-700`}>
                        {/* Mobile/Tablet Header */}
                        {(isMobile || (isTablet && !isSidebarOpen)) && !isVoiceMode && !isImagineMode && (
                            <div className="flex items-center justify-between px-4 py-3 border-b border-light-border/10 dark:border-dark-border/10 bg-light-main/80 dark:bg-[#050505]/80 backdrop-blur-md sticky top-0 z-30 safe-top">
                                <button onClick={() => setIsSidebarOpen(true)} className="p-2 rounded-xl hover:bg-light-hover dark:hover:bg-dark-hover transition-colors">
                                    <Menu size={20} />
                                </button>
                                <div className="flex items-center gap-2">
                                    <AppIcon size={24} />
                                    <span className="font-display font-bold text-sm tracking-tight">Zen AI Max</span>
                                </div>
                                <div className="flex items-center gap-1">
                                    <button onClick={() => setPersonaSelectorOpen(true)} className="p-2 rounded-xl hover:bg-light-hover dark:hover:bg-dark-hover transition-colors">
                                        <Smile size={20} />
                                    </button>
                                    <button onClick={() => setSettingsOpen(true)} className="p-2 rounded-xl hover:bg-light-hover dark:hover:bg-dark-hover transition-colors">
                                        <SettingsIcon size={20} />
                                    </button>
                                </div>
                            </div>
                        )}
                        
                        {isVoiceMode ? (
                            <VoiceModeView 
                                onExit={() => setIsVoiceMode(false)}
                                onOpenSettings={() => setSettingsOpen(true)}
                                apiKey={apiKey}
                                accentColor={settings.accentColor}
                                voiceName={settings.voiceName}
                                systemInstruction={fullSystemInstruction}
                                history={getCurrentMessages()}
                                onMessageSent={(userText, aiText) => {
                                    handleSendMessage(userText, [], [], 'voice_mode');
                                }}
                                heldObject={heldObject}
                                isExploded={isExploded}
                                onAppControl={handleAppControl}
                                onLearnFact={handleLearnFact}
                                onStudyBehavior={handleStudyBehavior}
                            />
                        ) : isImagineMode ? (
                            <ImagineView 
                                onGenerate={(prompt) => generateImage(prompt, apiKey)} 
                                onGenerateFreeVideo={(prompt, initialImage, onProgress) => generateFreeVideoFrames(prompt, apiKey, initialImage, onProgress)}
                                accentColor={settings.accentColor} 
                                language={settings.language}
                            />
                        ) : (
                            ChatContent(false)
                        )}
                    </div>
                </div>

                {/* Overlays */}
                {isToolExplorerOpen && <ToolExplorer onClose={() => setIsToolExplorerOpen(false)} onToolClick={handleToolClick} accentColor={settings.accentColor} />}
                {isThemeEngineOpen && <ThemeEngine onClose={() => setIsThemeEngineOpen(false)} settings={settings} setSettings={setSettings} accentColor={settings.accentColor} />}
                {isVaultOpen && <Vault onClose={() => setIsVaultOpen(false)} sessions={sessions} folders={folders} setFolders={setFolders} onSelectSession={(id) => { setCurrentSessionId(id); setIsVaultOpen(false); }} accentColor={settings.accentColor} />}
                {isPulseOpen && <Pulse onClose={() => setIsPulseOpen(false)} />}

                {/* Settings Modal */}
                <SettingsModal 
                    isOpen={settingsOpen}
                    onClose={() => setSettingsOpen(false)}
                    settings={settings}
                    onUpdateSettings={setSettings}
                    onClearAllChats={handleClearAllChats}
                    onExportData={handleExportData}
                    archivedSessions={sessions.filter(s => s.deletedAt)}
                    onRestoreSession={handleRestoreSession}
                    onPermanentDeleteSession={handlePermanentDeleteSession}
                />

                {/* Explore Tools Modal */}
                <ExploreToolsModal
                    isOpen={exploreToolsOpen}
                    onClose={() => setExploreToolsOpen(false)}
                    onToolClick={handleToolClick}
                    accentColor={settings.accentColor}
                    pinnedTools={settings.pinnedTools || []}
                    onTogglePin={handleTogglePin}
                />

                {/* User Profile Modal */}
                {userProfileOpen && currentUser && (
                    <UserProfileModal 
                        isOpen={userProfileOpen}
                        onClose={() => setUserProfileOpen(false)}
                        user={currentUser}
                        onUpdateUser={handleUpdateUser}
                        accentColor={settings.accentColor}
                    />
                )}

                {/* Persona Modal */}
                {personaSelectorOpen && (
                    <div className="absolute inset-0 z-[1000] bg-light-main/60 dark:bg-[#050505]/60 backdrop-blur-2xl flex flex-col animate-fade-in items-center pt-16 px-6">
                         <div className="w-full max-w-5xl flex flex-col h-[85vh] bg-white/40 dark:bg-[#0a0a0a]/40 backdrop-blur-3xl rounded-3xl shadow-2xl border border-light-border/20 dark:border-white/10 overflow-hidden">
                             <div className="flex justify-between items-center p-8 border-b border-light-border/20 dark:border-white/5 shrink-0">
                                 <div>
                                     <h2 className="text-3xl font-bold font-serif tracking-tight">{isCreatingPersona ? t('createCustomPersona') : t('selectPersona')}</h2>
                                     <p className="text-sm text-light-secondary dark:text-dark-secondary mt-1 font-medium">{isCreatingPersona ? t('createCustomPersonaDesc') : t('selectPersonaDesc')}</p>
                                 </div>
                                 <button onClick={() => { setPersonaSelectorOpen(false); setIsCreatingPersona(false); }} className="p-3 hover:bg-light-hover dark:hover:bg-white/5 rounded-full transition-colors"><X size={24} /></button>
                             </div>
                             
                             {isCreatingPersona ? (
                                 <div className="flex-1 overflow-y-auto custom-scroll p-8">
                                    <div className="space-y-8 max-w-2xl mx-auto">
                                        <div className="space-y-6">
                                            <div>
                                                <label className="block text-xs font-bold uppercase tracking-widest text-light-secondary dark:text-dark-secondary mb-2">{t('name')}</label>
                                                <input value={newPersonaName} onChange={e => setNewPersonaName(e.target.value)} className="w-full bg-light-hover dark:bg-[#141414] border border-light-border dark:border-white/5 rounded-xl px-5 py-4 focus:border-black/20 dark:focus:border-white/20 outline-none transition-all font-medium" placeholder="e.g. Coding Wizard" />
                                            </div>
                                            <div>
                                                <label className="block text-xs font-bold uppercase tracking-widest text-light-secondary dark:text-dark-secondary mb-2">{t('description')}</label>
                                                <input value={newPersonaDesc} onChange={e => setNewPersonaDesc(e.target.value)} className="w-full bg-light-hover dark:bg-[#141414] border border-light-border dark:border-white/5 rounded-xl px-5 py-4 focus:border-black/20 dark:focus:border-white/20 outline-none transition-all font-medium" placeholder="Short description..." />
                                            </div>
                                            <div>
                                                <label className="block text-xs font-bold uppercase tracking-widest text-light-secondary dark:text-dark-secondary mb-2">{t('systemPrompt')}</label>
                                                <textarea value={newPersonaPrompt} onChange={e => setNewPersonaPrompt(e.target.value)} className="w-full h-40 bg-light-hover dark:bg-[#141414] border border-light-border dark:border-white/5 rounded-xl px-5 py-4 focus:border-black/20 dark:focus:border-white/20 outline-none resize-none transition-all font-mono text-sm leading-relaxed" placeholder="You are a helpful expert in..." />
                                            </div>
                                            <div>
                                                <label className="block text-xs font-bold uppercase tracking-widest text-light-secondary dark:text-dark-secondary mb-3">{t('selectIcon')}</label>
                                                <div className="flex gap-3 flex-wrap">
                                                    {['Bot', 'Zap', 'Brain', 'Code', 'Smile', 'Ghost', 'Star', 'Heart', 'Coffee', 'Terminal'].map(icon => (
                                                        <button key={icon} onClick={() => setNewPersonaIcon(icon)} className={`p-4 rounded-2xl border transition-all ${newPersonaIcon === icon ? 'text-white shadow-lg scale-105' : 'bg-light-hover dark:bg-[#141414] border-transparent hover:bg-light-border dark:hover:bg-white/5 text-light-secondary dark:text-dark-secondary'}`} style={newPersonaIcon === icon ? { backgroundColor: settings.accentColor, borderColor: settings.accentColor } : {}}>
                                                            <DynamicIcon name={icon} size={24} />
                                                        </button>
                                                    ))}
                                                </div>
                                            </div>
                                        </div>
                                        <div className="flex gap-4 pt-6 border-t border-light-border dark:border-white/5">
                                            <button onClick={() => setIsCreatingPersona(false)} className="flex-1 py-4 rounded-xl border border-light-border dark:border-white/10 hover:bg-light-hover dark:hover:bg-white/5 font-bold transition-colors">{t('cancel')}</button>
                                            <button onClick={handleCreatePersona} disabled={!newPersonaName || !newPersonaPrompt} className="flex-1 py-4 rounded-xl text-white font-bold hover:opacity-90 disabled:opacity-50 transition-all shadow-lg" style={{ backgroundColor: settings.accentColor }}>{t('createPersona')}</button>
                                        </div>
                                    </div>
                                 </div>
                             ) : (
                                <div className="flex flex-col h-full overflow-hidden">
                                    <div className="p-8 pb-4 shrink-0 flex gap-4">
                                        <div className="relative flex-1">
                                            <input type="text" value={personaSearch} onChange={(e) => setPersonaSearch(e.target.value)} placeholder={t('searchPersonas')} className="w-full bg-light-hover dark:bg-[#141414] border border-light-border dark:border-white/5 rounded-2xl px-6 py-4 pl-14 focus:outline-none focus:border-black/20 dark:focus:border-white/20 transition-all font-medium" />
                                            <Search className="absolute left-5 top-1/2 -translate-y-1/2 text-light-secondary dark:text-dark-secondary" size={20} />
                                        </div>
                                        <button onClick={() => setIsCreatingPersona(true)} className="px-8 rounded-2xl text-white font-bold hover:opacity-90 flex items-center gap-2 transition-all shadow-lg hover:shadow-xl hover:-translate-y-0.5" style={{ backgroundColor: settings.accentColor }}>
                                            <PlusCircle size={20} /> <span className="hidden sm:inline">{t('createNew')}</span>
                                        </button>
                                    </div>
                                    <div className="flex-1 overflow-y-auto custom-scroll p-8 pt-4">
                                        {Object.entries(groupedPersonas).map(([category, personas]) => {
                                            const filtered = (personas as Persona[]).filter(p => p.name.toLowerCase().includes(personaSearch.toLowerCase()));
                                            if (filtered.length === 0) return null;
                                            return (
                                                <div key={category} className="mb-10 last:mb-0">
                                                    <h3 className="text-xs font-bold uppercase tracking-widest text-light-secondary dark:text-dark-secondary mb-5 flex items-center gap-3">
                                                        {category}
                                                        <div className="flex-1 h-px bg-light-border dark:bg-white/5" />
                                                    </h3>
                                                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                                        {filtered.map(persona => (
                                                            <div key={persona.id} className="relative group/card h-full">
                                                                <button onClick={() => { 
                                                                    setCurrentPersona(persona); 
                                                                    setPersonaSelectorOpen(false); 
                                                                    if (persona.id === 'zen_agi') {
                                                                        setSelectedModel({ id: 'gemini-3-flash-preview', label: 'Zen 3.1 Flash' });
                                                                    }
                                                                }} className={`w-full h-full flex flex-col items-start p-6 rounded-2xl border text-left transition-all duration-300 ${currentPersona.id === persona.id ? 'shadow-lg scale-[1.02]' : 'bg-light-main dark:bg-[#141414] border-light-border dark:border-white/5 hover:border-black/20 dark:hover:border-white/20 hover:shadow-md hover:-translate-y-1'}`} style={currentPersona.id === persona.id ? { backgroundColor: `${settings.accentColor}10`, borderColor: settings.accentColor } : {}}>
                                                                    <div className={`p-4 rounded-xl mb-4 transition-colors ${currentPersona.id === persona.id ? 'text-white shadow-md' : 'bg-light-hover dark:bg-[#222] text-light-secondary dark:text-dark-secondary group-hover/card:text-black dark:group-hover/card:text-white'}`} style={currentPersona.id === persona.id ? { backgroundColor: settings.accentColor } : {}}>
                                                                        <DynamicIcon name={persona.icon} size={28} />
                                                                    </div>
                                                                    <div className="font-bold text-lg mb-2 tracking-tight">{persona.name}</div>
                                                                    <div className="text-sm text-light-secondary dark:text-dark-secondary line-clamp-3 leading-relaxed font-medium">{persona.description}</div>
                                                                </button>
                                                                {persona.isCustom && (
                                                                    <button onClick={(e) => handleDeletePersona(e, persona.id)} className="absolute top-4 right-4 p-2 bg-red-500/10 text-red-500 rounded-xl opacity-0 group-hover/card:opacity-100 transition-all hover:bg-red-500 hover:text-white hover:shadow-lg hover:scale-110">
                                                                        <Trash2 size={16} />
                                                                    </button>
                                                                )}
                                                            </div>
                                                        ))}
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                             )}
                         </div>
                    </div>
                )}
            </div>
            {isFloating && (
                <FloatingUI onClose={() => setIsFloating(false)} accentColor={settings.accentColor}>
                    {ChatContent(true)}
                </FloatingUI>
            )}
            {isInactive && <Screensaver accentColor={settings.accentColor} />}

            {/* Power Tool Overlays */}
            <PromptModal 
                isOpen={promptModal.isOpen}
                onClose={() => setPromptModal(prev => ({ ...prev, isOpen: false }))}
                onConfirm={promptModal.onConfirm}
                title={promptModal.title}
                description={promptModal.description}
                placeholder={promptModal.placeholder}
                defaultValue={promptModal.defaultValue}
                accentColor={settings.accentColor}
            />
            <CollabHub 
                isOpen={isCollabHubOpen}
                onClose={() => setIsCollabHubOpen(false)}
                accentColor={settings.accentColor}
                onInviteAgent={() => handleToolClick('invite_agent')}
            />
        </div>
    );
};

export default App;
