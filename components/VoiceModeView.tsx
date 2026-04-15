import React, { useState, useRef, useEffect } from 'react';
import { Mic, MicOff, X, Volume2, Loader2, Radio, Video, VideoOff, Maximize2, Minimize2, Settings, MapPin, Globe, Terminal, BrainCircuit, Zap, ExternalLink } from 'lucide-react';
import { transcribeAudio, streamGeminiResponse, generateSpeech } from '../services/geminiService';
import { Message, Attachment } from '../types';
import AIFace from './AIFace';
import { motion, AnimatePresence } from 'framer-motion';
import { getTranslation } from '../translations';

interface VoiceModeViewProps {
    onExit: () => void;
    onOpenSettings?: () => void;
    apiKey: string;
    accentColor: string;
    voiceName: string;
    systemInstruction: string;
    history: Message[];
    onMessageSent: (userText: string, aiText: string) => void;
    heldObject?: string | null;
    isExploded?: boolean;
    language?: string;
    onAppControl?: (action: string, value?: string) => void;
    onLearnFact?: (fact: string) => void;
    onStudyBehavior?: (observation: string) => void;
}

type VoiceState = 'idle' | 'listening' | 'processing' | 'speaking';

const VoiceModeView: React.FC<VoiceModeViewProps> = ({ 
    onExit, onOpenSettings, apiKey, accentColor, voiceName, systemInstruction, history, onMessageSent,
    heldObject: externalHeldObject, isExploded: externalIsExploded, language, onAppControl,
    onLearnFact, onStudyBehavior
}) => {
    const t = (key: any) => getTranslation(language || 'English', key);
    const [voiceState, setVoiceState] = useState<VoiceState>('idle');
    const [transcript, setTranscript] = useState('');
    const [aiResponseText, setAiResponseText] = useState('');
    const [emotion, setEmotion] = useState<'neutral' | 'happy' | 'thinking' | 'surprised' | 'sad' | 'angry' | 'confused' | 'excited' | 'sleepy' | 'shy' | 'evil' | 'good' | 'bad' | 'tired' | 'love' | 'shock'>('neutral');
    const [heldObject, setHeldObject] = useState<string | null>(externalHeldObject || null);
    const [isExploded, setIsExploded] = useState(externalIsExploded || false);
    const [error, setError] = useState<string | null>(null);
    const [isVideoEnabled, setIsVideoEnabled] = useState(false);
    const [isSelfViewLarge, setIsSelfViewLarge] = useState(false);
    const [activeTools, setActiveTools] = useState<string[]>(['app_control']);
    const [groundingChunks, setGroundingChunks] = useState<any[]>([]);
    const [agentLogs, setAgentLogs] = useState<{type: 'code' | 'result', content: string}[]>([]);

    const mediaRecorderRef = useRef<MediaRecorder | null>(null);
    const audioChunksRef = useRef<Blob[]>([]);
    const audioPlayerRef = useRef<HTMLAudioElement | null>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const videoRef = useRef<HTMLVideoElement>(null);
    const streamRef = useRef<MediaStream | null>(null);
    const animationFrameRef = useRef<number>(0);
    const analyserRef = useRef<AnalyserNode | null>(null);
    const dataArrayRef = useRef<Uint8Array | null>(null);

    const toggleTool = (toolName: string) => {
        setActiveTools(prev => 
            prev.includes(toolName) 
                ? prev.filter(t => t !== toolName)
                : [...prev, toolName]
        );
    };

    // Camera Stream Management
    useEffect(() => {
        let activeStream: MediaStream | null = null;

        const startCamera = async () => {
            if (isVideoEnabled) {
                try {
                    // Stop any existing stream before starting a new one
                    if (streamRef.current) {
                        streamRef.current.getTracks().forEach(track => track.stop());
                    }

                    const stream = await navigator.mediaDevices.getUserMedia({ 
                        video: { 
                            width: { ideal: 1280 },
                            height: { ideal: 720 },
                            facingMode: "user"
                        } 
                    });
                    
                    if (videoRef.current) {
                        videoRef.current.srcObject = stream;
                        // Ensure video starts playing
                        videoRef.current.onloadedmetadata = () => {
                            videoRef.current?.play().catch(e => console.error("Video play error:", e));
                        };
                    }
                    streamRef.current = stream;
                    activeStream = stream;
                } catch (err: any) {
                    console.error("Error accessing camera:", err);
                    const msg = err.name === 'NotAllowedError'
                        ? "Camera access denied. Please allow access in your browser settings."
                        : "Could not access camera.";
                    setError(msg);
                    setIsVideoEnabled(false);
                }
            } else {
                if (streamRef.current) {
                    streamRef.current.getVideoTracks().forEach(track => track.stop());
                }
                if (videoRef.current) {
                    videoRef.current.srcObject = null;
                }
            }
        };

        startCamera();

        return () => {
            if (activeStream) {
                activeStream.getTracks().forEach(track => track.stop());
            }
        };
    }, [isVideoEnabled]);

    // Visualizer Logic
    useEffect(() => {
        if (voiceState === 'idle') {
            cancelAnimationFrame(animationFrameRef.current!);
            return;
        }

        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        const draw = () => {
            const width = canvas.width;
            const height = canvas.height;
            ctx.clearRect(0, 0, width, height);

            const centerX = width / 2;
            const centerY = height / 2;
            
            // Base circle
            ctx.beginPath();
            ctx.arc(centerX, centerY, 60, 0, 2 * Math.PI);
            ctx.fillStyle = `${accentColor}20`; // 20% opacity
            ctx.fill();

            if (voiceState === 'listening' || voiceState === 'speaking') {
                // Dynamic visualization based on state (simulated for now if no analyser)
                const time = Date.now() / 1000;
                const scale = 1 + Math.sin(time * 3) * 0.1;
                
                ctx.beginPath();
                ctx.arc(centerX, centerY, 60 * scale, 0, 2 * Math.PI);
                ctx.strokeStyle = accentColor;
                ctx.lineWidth = 2;
                ctx.stroke();

                // Ripples
                for (let i = 0; i < 3; i++) {
                    const rippleScale = 1 + ((time * 2 + i) % 3) * 0.3;
                    const opacity = 1 - ((time * 2 + i) % 3) / 3;
                    
                    ctx.beginPath();
                    ctx.arc(centerX, centerY, 60 * rippleScale, 0, 2 * Math.PI);
                    ctx.strokeStyle = `${accentColor}${Math.floor(opacity * 255).toString(16).padStart(2, '0')}`;
                    ctx.lineWidth = 1;
                    ctx.stroke();
                }
            } else if (voiceState === 'processing') {
                // Spinner
                const time = Date.now() / 500;
                ctx.beginPath();
                ctx.arc(centerX, centerY, 70, time, time + 1.5 * Math.PI);
                ctx.strokeStyle = accentColor;
                ctx.lineWidth = 4;
                ctx.stroke();
            }

            animationFrameRef.current = requestAnimationFrame(draw);
        };

        draw();

        return () => cancelAnimationFrame(animationFrameRef.current!);
    }, [voiceState, accentColor]);

    const startListening = async () => {
        try {
            // Basic check for API support
            if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
                setError("Your browser does not support microphone access in this context.");
                return;
            }

            // Check if permissions API is available to provide better feedback
            if (navigator.permissions && (navigator.permissions as any).query) {
                try {
                    const result = await navigator.permissions.query({ name: 'microphone' as any });
                    if (result.state === 'denied') {
                        setError("Microphone access is BLOCKED. Please click the lock icon in the address bar, allow the microphone, and refresh.");
                        return;
                    }
                } catch (e) {
                    console.log("Permission query not supported for microphone");
                }
            }

            // Request audio stream separately to avoid interrupting video if possible
            const audioStream = await navigator.mediaDevices.getUserMedia({ 
                audio: {
                    echoCancellation: true,
                    noiseSuppression: true
                },
                video: false 
            });
            
            // If video is enabled, we might already have a stream in streamRef.current
            // We should use the audio track from audioStream and keep the video track from streamRef.current
            const tracks = [...audioStream.getAudioTracks()];
            if (isVideoEnabled && streamRef.current) {
                const videoTrack = streamRef.current.getVideoTracks()[0];
                if (videoTrack) tracks.push(videoTrack);
            }
            
            const combinedStream = new MediaStream(tracks);
            
            // Try to find a supported mime type
            const mimeType = MediaRecorder.isTypeSupported('audio/webm') 
                ? 'audio/webm' 
                : MediaRecorder.isTypeSupported('audio/mp4') 
                    ? 'audio/mp4' 
                    : '';
            
            const options = mimeType ? { mimeType } : {};
            const mediaRecorder = new MediaRecorder(combinedStream, options);
            mediaRecorderRef.current = mediaRecorder;
            audioChunksRef.current = [];

            mediaRecorder.ondataavailable = (event) => {
                if (event.data.size > 0) {
                    audioChunksRef.current.push(event.data);
                }
            };

            mediaRecorder.onstop = async () => {
                setVoiceState('processing');
                const finalMimeType = mediaRecorder.mimeType || 'audio/webm';
                const audioBlob = new Blob(audioChunksRef.current, { type: finalMimeType });
                const reader = new FileReader();
                reader.readAsDataURL(audioBlob);
                reader.onloadend = async () => {
                    const base64data = (reader.result as string).split(',')[1];
                    
                    try {
                        // 1. Transcribe
                        const userText = await transcribeAudio(base64data, finalMimeType, apiKey);
                        if (!userText) {
                            setError("Could not hear you. Try again.");
                            setVoiceState('idle');
                            return;
                        }
                        setTranscript(userText);

                        // 2. Get AI Response
                        let fullAiText = '';
                        setVoiceState('processing');

                        // Simple emotion detection based on text
                        const detectEmotion = (text: string) => {
                            const lowerText = text.toLowerCase();
                            if (lowerText.includes('love') || lowerText.includes('heart') || lowerText.includes('adore')) setEmotion('love');
                            else if (lowerText.includes('shy') || lowerText.includes('blush') || lowerText.includes('gift') || lowerText.includes('flower')) setEmotion('shy');
                            else if (lowerText.includes('evil') || lowerText.includes('destroy') || lowerText.includes('muahaha')) setEmotion('evil');
                            else if (lowerText.includes('good') || lowerText.includes('kind') || lowerText.includes('nice')) setEmotion('good');
                            else if (lowerText.includes('bad') || lowerText.includes('terrible') || lowerText.includes('awful')) setEmotion('bad');
                            else if (lowerText.includes('shock') || lowerText.includes('gasp') || lowerText.includes('unbelievable')) setEmotion('shock');
                            else if (lowerText.includes('happy') || lowerText.includes('glad') || lowerText.includes('wonderful') || lowerText.includes('!')) setEmotion('happy');
                            else if (lowerText.includes('sorry') || lowerText.includes('sad') || lowerText.includes('unfortunately')) setEmotion('sad');
                            else if (lowerText.includes('wow') || lowerText.includes('really?') || lowerText.includes('surprised')) setEmotion('surprised');
                            else if (lowerText.includes('angry') || lowerText.includes('hate') || lowerText.includes('stop')) setEmotion('angry');
                            else if (lowerText.includes('confused') || lowerText.includes('what?') || lowerText.includes('how?')) setEmotion('confused');
                            else if (lowerText.includes('excited') || lowerText.includes('awesome') || lowerText.includes('great')) setEmotion('excited');
                            else if (lowerText.includes('sleepy') || lowerText.includes('tired') || lowerText.includes('night') || lowerText.includes('exhausted')) setEmotion('tired');
                            else setEmotion('neutral');
                        };

                        const modifiedSystemInstruction = systemInstruction + "\n\nCRITICAL: If the user gives you an object or asks you to hold something (like an elephant, desk, flower, etc.), you MUST include [HOLD: 🐘] in your response, replacing 🐘 with EXACTLY ONE emoji that represents the object. DO NOT include text inside the brackets, ONLY the emoji. If you are no longer holding it, include [DROP]. If the user asks you to explode or disintegrate, include [EXPLODE].";

                        let attachments: Attachment[] = [];
                        if (isVideoEnabled && videoRef.current && videoRef.current.readyState >= 2) {
                            try {
                                const canvas = document.createElement('canvas');
                                canvas.width = videoRef.current.videoWidth;
                                canvas.height = videoRef.current.videoHeight;
                                const ctx = canvas.getContext('2d');
                                if (ctx) {
                                    ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
                                    const base64Image = canvas.toDataURL('image/jpeg', 0.8).split(',')[1];
                                    attachments.push({
                                        type: 'image/jpeg',
                                        name: 'camera_frame.jpg',
                                        data: base64Image
                                    });
                                }
                            } catch (e) {
                                console.error("Failed to capture video frame:", e);
                            }
                        }

                        setAgentLogs([]);
                        await streamGeminiResponse(
                            [...history, { id: 'temp', role: 'user', text: userText, attachments, createdAt: Date.now() }],
                            modifiedSystemInstruction,
                            apiKey,
                            0.7,
                            activeTools,
                            (chunk) => { fullAiText += chunk; },
                            (chunks) => { setGroundingChunks(chunks); }, // onGrounding
                            () => {},  // onComplete
                            (code, result) => {
                                if (code) setAgentLogs(prev => [...prev, { type: 'code', content: code }]);
                                if (result) setAgentLogs(prev => [...prev, { type: 'result', content: result }]);
                            },
                            (action, value) => {
                                // Handle app control actions in voice mode
                                if (action === 'open_browser') setIsVideoEnabled(false); 
                                if (onAppControl) onAppControl(action, value);
                            },
                            undefined, // modelId
                            onLearnFact,
                            onStudyBehavior
                        );
                        
                        // Parse held object
                        let cleanAiText = fullAiText;
                        
                        // Support both [HOLD: 🐘] and [OS:HOLD|🐘]
                        const holdMatch = fullAiText.match(/\[(?:OS:)?HOLD[:|]\s*(.+?)\]/);
                        if (holdMatch) {
                            setHeldObject(holdMatch[1].trim());
                            cleanAiText = cleanAiText.replace(/\[(?:OS:)?HOLD[:|]\s*.+?\]/g, '');
                        }
                        
                        if (fullAiText.includes('[DROP]') || fullAiText.includes('[OS:DROP]')) {
                            setHeldObject(null);
                            cleanAiText = cleanAiText.replace(/\[(?:OS:)?DROP\]/g, '');
                        }
                        
                        if (fullAiText.includes('[EXPLODE]') || fullAiText.includes('[OS:EXPLODE]')) {
                            setIsExploded(true);
                            cleanAiText = cleanAiText.replace(/\[(?:OS:)?EXPLODE\]/g, '');
                        }
                        
                        setAiResponseText(cleanAiText);

                        // 2.5 Detect Emotion
                        detectEmotion(cleanAiText);

                        // 3. Generate Speech
                        const audioUrls = await generateSpeech(cleanAiText, apiKey, voiceName);
                        if (audioUrls && audioUrls.length > 0) {
                            setVoiceState('speaking');
                            let currentAudioIndex = 0;
                            
                            const playNext = () => {
                                if (currentAudioIndex < audioUrls.length) {
                                    const audio = new Audio(audioUrls[currentAudioIndex]);
                                    audioPlayerRef.current = audio;
                                    audio.onended = () => {
                                        currentAudioIndex++;
                                        playNext();
                                    };
                                    audio.play();
                                } else {
                                    setVoiceState('idle');
                                    onMessageSent(userText, cleanAiText);
                                }
                            };
                            
                            playNext();
                        } else {
                            setVoiceState('idle');
                            onMessageSent(userText, cleanAiText);
                        }
                    } catch (err) {
                        console.error("Voice Mode Error:", err);
                        setError("An error occurred. Please try again.");
                        setVoiceState('idle');
                    }
                };
                
                // Only stop the audio tracks we just requested, not the video stream
                audioStream.getTracks().forEach(track => track.stop());
            };

            mediaRecorder.start();
            setVoiceState('listening');
            setError(null);
        } catch (err: any) {
            console.error("Microphone access error:", err);
            let msg = "Could not access microphone.";
            if (err.name === 'NotAllowedError' || err.message?.includes('denied') || err.name === 'PermissionDeniedError') {
                msg = "Microphone access denied. Try clicking the 'Open in new tab' icon in the top right of the preview.";
            } else if (err.name === 'NotFoundError') {
                msg = "No microphone found.";
            } else if (err.name === 'NotReadableError') {
                msg = "Microphone is busy.";
            } else {
                msg += ` (${err.name})`;
            }
            setError(msg);
        }
    };

    const stopListening = () => {
        if (mediaRecorderRef.current && voiceState === 'listening') {
            mediaRecorderRef.current.stop();
        }
    };

    const cancelSpeaking = () => {
        if (audioPlayerRef.current) {
            audioPlayerRef.current.pause();
            audioPlayerRef.current = null;
        }
        setVoiceState('idle');
    };

    const toggleInteraction = () => {
        if (voiceState === 'idle') startListening();
        else if (voiceState === 'listening') stopListening();
        else if (voiceState === 'speaking') cancelSpeaking();
    };

    const toggleVideo = () => {
        setIsVideoEnabled(!isVideoEnabled);
        if (voiceState === 'listening' || voiceState === 'speaking') {
            // Restart stream to apply video change
            stopListening();
            setTimeout(startListening, 100);
        }
    };

    return (
        <div className="flex flex-col h-full w-full bg-light-main dark:bg-dark-main relative overflow-hidden">
            {/* Ambient Background */}
            <div className="absolute inset-0 pointer-events-none">
                <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-b from-transparent to-black/5 dark:to-black/20" />
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-purple-500/5 rounded-full blur-[150px]" />
            </div>

            {/* Header */}
            <div className="relative z-50 p-6 flex justify-between items-center bg-gradient-to-b from-black/20 to-transparent pointer-events-none">
                <div className="flex items-center gap-4 pointer-events-auto">
                    <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 backdrop-blur-md border border-white/20 shadow-lg">
                        <Radio size={16} className={voiceState === 'listening' ? 'text-red-500 animate-pulse' : 'text-white'} />
                        <span className="text-xs font-bold text-white uppercase tracking-widest">
                            {voiceState === 'idle' ? 'Ready' : voiceState === 'listening' ? 'Listening' : voiceState === 'processing' ? 'Thinking' : 'Speaking'}
                        </span>
                    </div>
                    
                    {onOpenSettings && (
                        <button 
                            onClick={onOpenSettings}
                            className="p-2.5 rounded-full bg-white/10 backdrop-blur-md border border-white/20 hover:bg-white/20 transition-all shadow-lg text-white"
                        >
                            <Settings size={18} />
                        </button>
                    )}

                    <div className="flex items-center gap-2 bg-white/10 backdrop-blur-md rounded-full p-1 border border-white/20 shadow-lg">
                        <button
                            onClick={() => toggleTool('googleSearch')}
                            className={`p-1.5 rounded-full transition-colors ${activeTools.includes('googleSearch') ? 'bg-blue-500 text-white' : 'text-white/50 hover:text-white hover:bg-white/10'}`}
                            title="Google Search"
                        >
                            <Globe size={16} />
                        </button>
                        <button
                            onClick={() => toggleTool('googleMaps')}
                            className={`p-1.5 rounded-full transition-colors ${activeTools.includes('googleMaps') ? 'bg-green-500 text-white' : 'text-white/50 hover:text-white hover:bg-white/10'}`}
                            title="Google Maps"
                        >
                            <MapPin size={16} />
                        </button>
                        <button
                            onClick={() => toggleTool('agent')}
                            className={`p-1.5 rounded-full transition-colors ${activeTools.includes('agent') ? 'bg-purple-500 text-white' : 'text-white/50 hover:text-white hover:bg-white/10'}`}
                            title="Agent OS"
                        >
                            <Terminal size={16} />
                        </button>
                        <button
                            onClick={() => toggleTool('agent_thinking')}
                            className={`p-1.5 rounded-full transition-colors ${activeTools.includes('agent_thinking') ? 'bg-amber-500 text-white' : 'text-white/50 hover:text-white hover:bg-white/10'}`}
                            title="Agent Thinking"
                        >
                            <BrainCircuit size={16} />
                        </button>
                        <button
                            onClick={() => toggleTool('app_control')}
                            className={`p-1.5 rounded-full transition-colors ${activeTools.includes('app_control') ? 'bg-red-500 text-white' : 'text-white/50 hover:text-white hover:bg-white/10'}`}
                            title="App Control"
                        >
                            <Zap size={16} />
                        </button>
                    </div>
                </div>

                <button 
                    onClick={onExit} 
                    className="p-3 rounded-full bg-white/10 backdrop-blur-md border border-white/20 hover:bg-white/20 transition-all shadow-lg pointer-events-auto active:scale-90"
                >
                    <X size={24} className="text-white" />
                </button>
            </div>

            {/* Main Content Area: Messenger Layout */}
            <div className="flex-1 relative flex flex-col md:flex-row items-center justify-center gap-4 md:gap-8 p-4 md:p-8 z-10 w-full max-w-7xl mx-auto overflow-y-auto">
                
                {/* Tool Layouts */}
                {activeTools.length > 0 && (
                    <div className="flex-none md:flex-1 flex flex-col gap-4 w-full md:max-w-md h-auto md:h-full max-h-[40vh] md:max-h-[60vh] overflow-y-auto md:pr-4 custom-scrollbar">
                        {activeTools.includes('googleSearch') && (
                            <motion.div 
                                initial={{ opacity: 0, x: -20 }}
                                animate={{ opacity: 1, x: 0 }}
                                className="bg-white/5 backdrop-blur-md rounded-2xl p-4 border border-blue-500/20 shadow-lg"
                            >
                                <div className="flex items-center gap-2 mb-3 text-blue-400">
                                    <Globe size={18} />
                                    <h3 className="font-semibold text-sm uppercase tracking-wider">Web Search</h3>
                                </div>
                                <div className="space-y-2">
                                    {groundingChunks.filter(c => c.web).length > 0 ? (
                                        groundingChunks.filter(c => c.web).map((chunk, idx) => (
                                            <a key={idx} href={chunk.web.uri} target="_blank" rel="noopener noreferrer" className="block p-2 rounded-lg bg-blue-500/10 hover:bg-blue-500/20 transition-colors text-sm text-blue-100 truncate">
                                                {chunk.web.title}
                                            </a>
                                        ))
                                    ) : (
                                        <div className="h-20 flex items-center justify-center text-blue-400/50 text-sm italic">
                                            {voiceState === 'processing' ? 'Searching the web...' : 'Ready to search'}
                                        </div>
                                    )}
                                </div>
                            </motion.div>
                        )}

                        {activeTools.includes('googleMaps') && (
                            <motion.div 
                                initial={{ opacity: 0, x: -20 }}
                                animate={{ opacity: 1, x: 0 }}
                                className="bg-white/5 backdrop-blur-md rounded-2xl p-4 border border-green-500/20 shadow-lg"
                            >
                                <div className="flex items-center gap-2 mb-3 text-green-400">
                                    <MapPin size={18} />
                                    <h3 className="font-semibold text-sm uppercase tracking-wider">Maps & Location</h3>
                                </div>
                                <div className="space-y-2">
                                    {groundingChunks.filter(c => c.maps).length > 0 ? (
                                        groundingChunks.filter(c => c.maps).map((chunk, idx) => (
                                            <a key={idx} href={chunk.maps.uri} target="_blank" rel="noopener noreferrer" className="block p-2 rounded-lg bg-green-500/10 hover:bg-green-500/20 transition-colors text-sm text-green-100 truncate">
                                                {chunk.maps.title || 'Map Location'}
                                            </a>
                                        ))
                                    ) : (
                                        <div className="h-20 flex items-center justify-center text-green-400/50 text-sm italic">
                                            {voiceState === 'processing' ? 'Locating places...' : 'Ready to navigate'}
                                        </div>
                                    )}
                                </div>
                            </motion.div>
                        )}

                        {activeTools.includes('agent') && (
                            <motion.div 
                                initial={{ opacity: 0, x: -20 }}
                                animate={{ opacity: 1, x: 0 }}
                                className="bg-[#1e1e1e] rounded-2xl p-4 border border-purple-500/30 shadow-lg font-mono"
                            >
                                <div className="flex items-center gap-2 mb-3 text-purple-400">
                                    <Terminal size={18} />
                                    <h3 className="font-semibold text-sm uppercase tracking-wider">Agent OS</h3>
                                </div>
                                <div className="bg-black/50 rounded-lg p-3 text-xs text-green-400 h-32 overflow-y-auto">
                                    <div className="opacity-50"># System initialized</div>
                                    <div className="opacity-50"># Code execution environment ready</div>
                                    {voiceState === 'processing' && (
                                        <motion.div 
                                            animate={{ opacity: [0.5, 1, 0.5] }} 
                                            transition={{ repeat: Infinity, duration: 1.5 }}
                                            className="mt-2 text-purple-300"
                                        >
                                            &gt; Executing agent tasks...
                                        </motion.div>
                                    )}
                                    {aiResponseText.includes('```') && (
                                        <div className="mt-2 text-blue-300">
                                            &gt; Code block detected in response
                                        </div>
                                    )}
                                </div>
                            </motion.div>
                        )}

                        {activeTools.includes('agent_thinking') && (
                            <motion.div 
                                initial={{ opacity: 0, x: -20 }}
                                animate={{ opacity: 1, x: 0 }}
                                className="bg-white/5 backdrop-blur-md rounded-2xl p-4 border border-amber-500/20 shadow-lg"
                            >
                                <div className="flex items-center gap-2 mb-3 text-amber-400">
                                    <BrainCircuit size={18} />
                                    <h3 className="font-semibold text-sm uppercase tracking-wider">Deep Thinking</h3>
                                </div>
                                <div className="relative h-24 flex items-center justify-center overflow-hidden rounded-lg bg-black/20">
                                    {voiceState === 'processing' ? (
                                        <>
                                            <motion.div 
                                                animate={{ rotate: 360 }} 
                                                transition={{ repeat: Infinity, duration: 8, ease: "linear" }}
                                                className="absolute inset-0 border-2 border-dashed border-amber-500/30 rounded-full scale-150"
                                            />
                                            <motion.div 
                                                animate={{ rotate: -360 }} 
                                                transition={{ repeat: Infinity, duration: 12, ease: "linear" }}
                                                className="absolute inset-0 border-2 border-dashed border-amber-400/20 rounded-full scale-110"
                                            />
                                            <div className="text-amber-300/80 text-sm font-medium z-10">
                                                Reasoning...
                                            </div>
                                        </>
                                    ) : (
                                        <div className="text-amber-500/30 text-sm italic">
                                            Awaiting complex tasks
                                        </div>
                                    )}
                                </div>
                            </motion.div>
                        )}
                    </div>
                )}

                {/* AI Face Section (Main Tile) */}
                <div className={`flex-1 flex flex-col items-center justify-center transition-all duration-500 ${isSelfViewLarge ? 'opacity-20 scale-90 blur-sm' : 'opacity-100 scale-100'}`}>
                    <div className="relative group" onClick={toggleInteraction}>
                        <AIFace 
                            voiceName={voiceName} 
                            state={voiceState} 
                            accentColor={accentColor} 
                            emotion={emotion}
                            heldObject={heldObject}
                            isExploded={isExploded}
                        />
                        
                        {/* Status Overlay */}
                        <div className="absolute -bottom-8 left-1/2 -translate-x-1/2 whitespace-nowrap">
                            <AnimatePresence mode="wait">
                                <motion.span 
                                    key={voiceState}
                                    initial={{ opacity: 0, y: 10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, y: -10 }}
                                    className="text-sm font-medium text-light-secondary dark:text-dark-secondary bg-light-sidebar/50 dark:bg-dark-sidebar/50 backdrop-blur-sm px-4 py-1 rounded-full border border-light-border dark:border-dark-border"
                                >
                                    {voiceState === 'idle' && t('tapToTalk')}
                                    {voiceState === 'listening' && t('listeningToYou')}
                                    {voiceState === 'processing' && t('thinking')}
                                    {voiceState === 'speaking' && `${voiceName} ${t('isSpeaking')}`}
                                </motion.span>
                            </AnimatePresence>
                        </div>
                    </div>

                    {/* Transcript Overlay */}
                    <div className="mt-10 md:mt-20 max-w-xl text-center px-4">
                        <AnimatePresence mode="wait">
                            {transcript && (
                                <motion.p 
                                    key={transcript}
                                    initial={{ opacity: 0, y: 20 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0 }}
                                    className="text-lg md:text-2xl font-semibold text-light-text dark:text-dark-text leading-tight"
                                >
                                    "{transcript}"
                                </motion.p>
                            )}
                        </AnimatePresence>
                    </div>
                </div>

                {/* Self View (User Webcam) - Floating/PiP Style */}
                <motion.div 
                    layout
                    className={`absolute transition-all duration-500 z-40 overflow-hidden rounded-3xl border-2 border-white/20 shadow-2xl bg-black/20 backdrop-blur-xl ${
                        isSelfViewLarge 
                        ? 'inset-4 md:inset-20' 
                        : 'bottom-28 md:bottom-32 right-4 md:right-8 w-32 h-44 md:w-64 md:h-80'
                    }`}
                >
                    {!isVideoEnabled ? (
                        <div className="w-full h-full flex flex-col items-center justify-center gap-4 text-white/40">
                            <VideoOff size={48} />
                            <span className="text-xs font-bold uppercase tracking-widest">{t('cameraOff')}</span>
                        </div>
                    ) : (
                        <video 
                            ref={videoRef} 
                            autoPlay 
                            muted 
                            playsInline 
                            className="w-full h-full object-cover mirror"
                        />
                    )}
                    
                    {/* Self View Controls */}
                    <div className="absolute top-4 right-4 flex gap-2">
                        <button 
                            onClick={() => setIsSelfViewLarge(!isSelfViewLarge)}
                            className="p-2 rounded-full bg-black/40 hover:bg-black/60 text-white transition-colors"
                        >
                            {isSelfViewLarge ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
                        </button>
                    </div>
                </motion.div>
            </div>

            {/* Bottom Controls Bar */}
            <div className="relative z-50 p-4 md:p-8 flex justify-center items-center gap-4 md:gap-6 bg-gradient-to-t from-black/10 to-transparent backdrop-blur-sm">
                <button 
                    onClick={toggleVideo}
                    className={`p-4 md:p-5 rounded-full border-2 transition-all shadow-xl active:scale-90 ${
                        isVideoEnabled 
                        ? 'bg-purple-500 border-purple-400 text-white' 
                        : 'bg-white/10 backdrop-blur-md border-white/20 text-white hover:bg-white/20'
                    }`}
                    title={isVideoEnabled ? t('turnCameraOff') : t('turnCameraOn')}
                >
                    {isVideoEnabled ? <Video size={24} /> : <VideoOff size={24} />}
                </button>

                <button 
                    onClick={toggleInteraction}
                    className={`p-6 md:p-8 rounded-full border-4 transition-all shadow-2xl active:scale-95 group ${
                        voiceState === 'listening'
                        ? 'bg-red-500 border-red-400 text-white animate-pulse'
                        : voiceState === 'speaking'
                            ? 'bg-amber-500 border-amber-400 text-white'
                            : 'bg-white border-white/20 text-black hover:scale-105'
                    }`}
                    style={voiceState === 'idle' ? { backgroundColor: accentColor, borderColor: `${accentColor}40` } : {}}
                >
                    {voiceState === 'idle' && <Mic size={28} className="text-white md:w-9 md:h-9" />}
                    {voiceState === 'listening' && <MicOff size={28} className="md:w-9 md:h-9" />}
                    {voiceState === 'processing' && <Loader2 size={28} className="animate-spin md:w-9 md:h-9" />}
                    {voiceState === 'speaking' && <Volume2 size={28} className="md:w-9 md:h-9" />}
                </button>

                <button 
                    onClick={onExit}
                    className="px-6 md:px-8 py-3 md:py-4 rounded-full bg-white/10 backdrop-blur-md border border-white/20 text-white text-sm md:text-base font-bold uppercase tracking-widest hover:bg-white/20 transition-all shadow-xl active:scale-95"
                >
                    {t('end')}
                </button>
            </div>

            {/* Error Toast */}
            <AnimatePresence>
                {error && (
                    <motion.div 
                        initial={{ opacity: 0, y: 50 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 50 }}
                        className="absolute bottom-32 left-1/2 -translate-x-1/2 z-[100] px-6 py-4 bg-white dark:bg-[#1a1a1a] border border-red-500/30 text-light-text dark:text-white rounded-3xl shadow-2xl flex flex-col items-center gap-3 min-w-[300px] max-w-[90vw]"
                    >
                        <div className="flex items-center gap-3 w-full">
                            <div className="w-10 h-10 rounded-full bg-red-500/10 flex items-center justify-center text-red-500 shrink-0">
                                <Radio size={20} className="animate-pulse" />
                            </div>
                            <div className="text-sm font-medium flex-1">{error}</div>
                            <button onClick={() => setError(null)} className="p-1 hover:bg-black/5 dark:hover:bg-white/5 rounded-full">
                                <X size={18} />
                            </button>
                        </div>
                        
                        {(error.includes('denied') || error.includes('BLOCKED')) && (
                            <button 
                                onClick={() => window.open(window.location.href, '_blank')}
                                className="w-full py-2.5 bg-red-500 text-white rounded-xl text-xs font-bold hover:bg-red-600 transition-all shadow-lg shadow-red-500/20 active:scale-95 flex items-center justify-center gap-2"
                            >
                                <ExternalLink size={14} />
                                Open in New Tab to Fix
                            </button>
                        )}
                    </motion.div>
                )}
            </AnimatePresence>

            <style>{`
                .mirror {
                    transform: scaleX(-1);
                }
            `}</style>
        </div>
    );
};

export default VoiceModeView;
