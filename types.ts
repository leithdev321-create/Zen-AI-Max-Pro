
export interface User {
    id: string;
    username: string;
    email: string;
    password?: string; // Optional for Google Auth users
    avatar?: string;
    memory?: string; // Long-term memory/custom instructions
    country?: string;
    age?: string; // Date of birth
    nickname?: string;
    name?: string;
}

export interface Message {
    id: string;
    role: 'user' | 'model';
    text: string;
    createdAt: number;
    attachments?: Attachment[];
    toolsUsed?: string[]; // IDs of tools used in this turn
    groundingChunks?: any[]; // Grounding metadata
    agentLogs?: {type: 'code' | 'result', content: string}[];
    toolLayouts?: {id: string, name: string, description: string, icon: string}[];
    thought?: string;
    thoughtSignature?: string;
}

export interface Attachment {
    name: string;
    type: string;
    data: string; // Base64
}

export interface Suggestion {
    text: string;
    icon: string; // Lucide icon name
}

export interface Persona {
    id: string;
    name: string;
    description: string;
    nameKey?: string;
    descriptionKey?: string;
    systemPrompt: string;
    icon: string; // Lucide icon name
    category: 'General' | 'Coding' | 'Creative' | 'Professional' | 'Academic' | 'Fun' | 'Custom';
    suggestions?: Suggestion[];
    isCustom?: boolean;
}

export interface Tool {
    id: string;
    name: string;
    description: string;
    nameKey?: string;
    descriptionKey?: string;
    icon: string;
    promptModifier?: string; // Appended to user prompt
    systemModifier?: string; // Appended to system prompt
    clientAction?: 'copy' | 'clear' | 'export' | 'summary' | 'expand' | 'tone_formal' | 'tone_casual' | 'fix_grammar' | 'generate_image' | 'immediate' | 'floating' | 'invite' | 'memory_wipe' | 'export_notion' | 'focus_timer' | 'zen_mode';
    category?: 'Special' | 'Essentials' | 'Writing' | 'Editing' | 'Coding' | 'Ideation' | 'Analysis' | 'Social' | 'Business' | 'Academic' | 'Fun' | 'Power' | 'Toolbar';
    isExperimentalOnly?: boolean;
}

export interface ChatSession {
    id: string;
    userId: string;
    title: string;
    updatedAt: number;
    preview?: string;
    canvasContent?: string;
    workspaceContent?: string;
    pageContent?: string;
    appCreatorContent?: string;
    folderId?: string;
    deletedAt?: number; // For soft delete
}

export interface AppSettings {
    creativity: number; // 0.0 to 1.5
    friendliness: number; // 0.0 to 1.0
    accentColor: string;
    theme: 'light' | 'dark';
    memory?: string;
    voiceName: 'Puck' | 'Charon' | 'Kore' | 'Fenrir' | 'Zephyr' | 'Aoede' | 'Eos' | 'Orpheus' | 'Hermes' | 'Artemis' | 'Dionysus';
    language: string;
    model: string; // e.g., 'gemini-2.5-flash', 'gemini-2.0-flash-thinking-exp-01-21', 'gemini-3-flash-preview', 'gemini-3.1-pro-preview'
    permissions: { [key: string]: boolean };
    security?: {
        blockedPrompts: string[];
        blockedFeatures: { [key: string]: boolean }; // toolId -> boolean
    };
    pinnedTools?: string[];
}
