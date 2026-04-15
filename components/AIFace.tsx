import React, { useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface AIFaceProps {
    voiceName: string;
    state: 'idle' | 'listening' | 'processing' | 'speaking';
    accentColor: string;
    emotion?: 'neutral' | 'happy' | 'thinking' | 'surprised' | 'sad' | 'angry' | 'confused' | 'excited' | 'sleepy' | 'shy' | 'evil' | 'good' | 'bad' | 'tired' | 'love' | 'shock';
    heldObject?: string | null;
    isExploded?: boolean;
}

const AIFace: React.FC<AIFaceProps> = ({ voiceName, state, accentColor, emotion = 'neutral', heldObject, isExploded }) => {
    // Map voice names to "personalities"
    const personality = useMemo(() => {
        const voices = {
            'Puck': { type: 'playful', eyes: 'round', color: '#FF6B6B', accessory: 'hat', gender: 'Male', country: 'UK', age: '25' },
            'Charon': { type: 'stoic', eyes: 'narrow', color: '#4D96FF', accessory: 'glasses', gender: 'Male', country: 'Greece', age: '40' },
            'Kore': { type: 'gentle', eyes: 'soft', color: '#6BCB77', accessory: 'flower', gender: 'Female', country: 'Japan', age: '22' },
            'Fenrir': { type: 'bold', eyes: 'sharp', color: '#FFD93D', accessory: 'earring', gender: 'Male', country: 'Norway', age: '35' },
            'Zephyr': { type: 'airy', eyes: 'wide', color: '#9B72AA', accessory: 'none', gender: 'Non-binary', country: 'Canada', age: '28' },
            'Aoede': { type: 'musical', eyes: 'curvy', color: '#F24A72', accessory: 'notes', gender: 'Female', country: 'Italy', age: '30' },
            'Eos': { type: 'bright', eyes: 'sunny', color: '#FDAF75', accessory: 'rays', gender: 'Female', country: 'Spain', age: '26' },
            'Orpheus': { type: 'deep', eyes: 'melancholy', color: '#334756', accessory: 'tears', gender: 'Male', country: 'France', age: '32' },
            'Hermes': { type: 'quick', eyes: 'darting', color: '#00D7FF', accessory: 'wings', gender: 'Male', country: 'USA', age: '24' },
            'Artemis': { type: 'focused', eyes: 'keen', color: '#2C3333', accessory: 'bow', gender: 'Female', country: 'Brazil', age: '29' },
            'Dionysus': { type: 'jovial', eyes: 'relaxed', color: '#781C68', accessory: 'grapes', gender: 'Male', country: 'Australia', age: '38' },
        };
        return (voices as any)[voiceName] || voices['Zephyr'];
    }, [voiceName]);

    const isSpeaking = state === 'speaking';
    const isThinking = state === 'processing';
    const isListening = state === 'listening';

    // Dynamic Mouth Paths
    const getMouthPath = () => {
        if (isSpeaking) return "M 70 130 Q 100 160 130 130";
        
        switch (emotion) {
            case 'happy': 
            case 'good':
            case 'love': return "M 70 135 Q 100 165 130 135";
            case 'sad': 
            case 'bad': return "M 70 150 Q 100 130 130 150";
            case 'surprised': 
            case 'shock': return "M 85 150 A 15 15 0 1 0 115 150 A 15 15 0 1 0 85 150";
            case 'angry': 
            case 'evil': return "M 75 150 Q 100 140 125 150";
            case 'confused': return "M 80 145 Q 100 140 110 155";
            case 'excited': return "M 70 130 Q 100 175 130 130 Z";
            case 'sleepy': 
            case 'tired': return "M 85 145 L 115 145";
            case 'thinking': return "M 85 140 L 115 140";
            case 'shy': return "M 85 140 Q 100 145 115 140";
            default: return isListening ? "M 80 140 Q 100 150 120 140" : "M 80 140 Q 100 145 120 140";
        }
    };

    const displayHeldObject = useMemo(() => {
        if (!heldObject) return null;
        // Extract first emoji or character
        const emojiMatch = heldObject.match(/(\p{Emoji_Presentation}|\p{Emoji}\uFE0F|\p{Emoji})/u);
        return emojiMatch ? emojiMatch[0] : heldObject.charAt(0);
    }, [heldObject]);

    if (isExploded) {
        return (
            <div className="relative w-64 h-64 flex items-center justify-center">
                {[...Array(40)].map((_, i) => (
                    <motion.div
                        key={i}
                        initial={{ x: 0, y: 0, opacity: 1, scale: 1 }}
                        animate={{ 
                            x: (Math.random() - 0.5) * 800, 
                            y: (Math.random() - 0.5) * 800, 
                            opacity: 0,
                            rotate: Math.random() * 720,
                            scale: 0
                        }}
                        transition={{ duration: 2, ease: "easeOut" }}
                        className="absolute w-4 h-4 rounded-sm"
                        style={{ backgroundColor: accentColor }}
                    />
                ))}
            </div>
        );
    }

    return (
        <div className="relative w-64 h-64 flex items-center justify-center">
            {/* Glow Aura */}
            <motion.div 
                animate={{ 
                    scale: isSpeaking ? [1, 1.25, 1] : 1,
                    opacity: isSpeaking ? [0.4, 0.8, 0.4] : 0.2,
                    rotate: isThinking ? 360 : 0
                }}
                transition={{ 
                    scale: { repeat: Infinity, duration: 1.5 },
                    opacity: { repeat: Infinity, duration: 1.5 },
                    rotate: { repeat: Infinity, duration: 8, ease: "linear" }
                }}
                className="absolute inset-0 rounded-full blur-[80px]"
                style={{ backgroundColor: accentColor }}
            />

            <svg viewBox="0 0 200 200" className="w-full h-full relative z-10 drop-shadow-[0_0_20px_rgba(0,0,0,0.5)]">
                <defs>
                    <radialGradient id="faceGradient" cx="30%" cy="30%" r="70%">
                        <stop offset="0%" stopColor="var(--face-light, #ffffff)" />
                        <stop offset="100%" stopColor="var(--face-dark, #e2e8f0)" />
                    </radialGradient>
                    <filter id="shadow">
                        <feDropShadow dx="0" dy="2" stdDeviation="3" floodOpacity="0.3" />
                    </filter>
                </defs>

                {/* Female Cosmetics: Long Hair */}
                {personality.gender === 'Female' && (
                    <motion.path
                        d="M 40 100 Q 20 150 30 190 Q 50 170 60 140 Q 80 160 100 140 Q 120 160 140 140 Q 150 170 170 190 Q 180 150 160 100 Z"
                        fill={accentColor}
                        opacity="0.4"
                        className="dark:opacity-50"
                        animate={{
                            d: isSpeaking ? [
                                "M 40 100 Q 20 150 30 190 Q 50 170 60 140 Q 80 160 100 140 Q 120 160 140 140 Q 150 170 170 190 Q 180 150 160 100 Z",
                                "M 38 100 Q 18 155 28 195 Q 48 175 58 145 Q 80 165 100 145 Q 120 165 142 145 Q 152 175 172 195 Q 182 155 162 100 Z",
                                "M 40 100 Q 20 150 30 190 Q 50 170 60 140 Q 80 160 100 140 Q 120 160 140 140 Q 150 170 170 190 Q 180 150 160 100 Z"
                            ] : "M 40 100 Q 20 150 30 190 Q 50 170 60 140 Q 80 160 100 140 Q 120 160 140 140 Q 150 170 170 190 Q 180 150 160 100 Z"
                        }}
                        transition={{ repeat: Infinity, duration: 2 }}
                    />
                )}

                {/* Face Shape */}
                {emotion === 'love' ? (
                    <motion.path
                        d="M 100 160 C 100 160 30 100 30 60 C 30 30 60 20 80 40 C 100 60 100 60 100 60 C 100 60 100 60 120 40 C 140 20 170 30 170 60 C 170 100 100 160 100 160 Z"
                        fill="#ffb3ba"
                        className="dark:fill-pink-900"
                        initial={false}
                        animate={{ 
                            scale: isSpeaking ? [1, 1.1, 1] : [1, 1.05, 1],
                        }}
                        transition={{ repeat: Infinity, duration: 1.5 }}
                    />
                ) : (
                    <motion.circle 
                        cx="100" cy="100" r="80" 
                        fill="url(#faceGradient)" 
                        initial={false}
                        animate={{ 
                            scale: isSpeaking ? [1, 1.05, 1] : 1,
                            r: isThinking ? 78 : 80,
                            fill: (emotion === 'angry' || emotion === 'evil') ? '#fee2e2' : emotion === 'excited' ? '#fef9c3' : undefined
                        }}
                    />
                )}

                {/* Explosion effect for angry */}
                <AnimatePresence>
                    {(emotion === 'angry' || emotion === 'evil') && (
                        <motion.g initial={{ opacity: 0, scale: 0 }} animate={{ opacity: [0, 1, 0], scale: [0.5, 1.8, 2.2] }} transition={{ duration: 0.4, repeat: Infinity }}>
                            <path d="M 100 20 L 110 40 L 130 30 L 120 50 L 140 60 L 120 70 L 130 90 L 110 80 L 100 100 L 90 80 L 70 90 L 80 70 L 60 60 L 80 50 L 70 30 L 90 40 Z" fill="#ef4444" opacity="0.6" />
                        </motion.g>
                    )}
                </AnimatePresence>

                {/* Cheeks/Blush */}
                <AnimatePresence>
                    {(emotion === 'happy' || emotion === 'excited' || emotion === 'surprised' || emotion === 'shy' || emotion === 'love') && (
                        <motion.g initial={{ opacity: 0 }} animate={{ opacity: emotion === 'shy' || emotion === 'love' ? 0.7 : 0.4 }} exit={{ opacity: 0 }}>
                            <circle cx="55" cy="115" r={emotion === 'shy' ? 18 : 14} fill="#FF6B6B" filter="blur(6px)" />
                            <circle cx="145" cy="115" r={emotion === 'shy' ? 18 : 14} fill="#FF6B6B" filter="blur(6px)" />
                        </motion.g>
                    )}
                </AnimatePresence>
                
                {/* Eyebrows */}
                <g className="eyebrows">
                    <motion.path 
                        d="M 45 65 Q 65 60 85 65"
                        stroke={accentColor}
                        strokeWidth="5"
                        strokeLinecap="round"
                        fill="none"
                        animate={{
                            y: (emotion === 'surprised' || emotion === 'shock') ? -12 : (emotion === 'angry' || emotion === 'evil') ? 8 : (emotion === 'sad' || emotion === 'bad' || emotion === 'tired') ? 4 : emotion === 'shy' ? 5 : 0,
                            rotate: (emotion === 'angry' || emotion === 'evil') ? 20 : (emotion === 'surprised' || emotion === 'shock') ? -8 : (emotion === 'sad' || emotion === 'bad' || emotion === 'tired' || emotion === 'shy') ? -12 : 0
                        }}
                    />
                    <motion.path 
                        d="M 115 65 Q 135 60 155 65"
                        stroke={accentColor}
                        strokeWidth="5"
                        strokeLinecap="round"
                        fill="none"
                        animate={{
                            y: (emotion === 'surprised' || emotion === 'shock') ? -12 : (emotion === 'angry' || emotion === 'evil') ? 8 : (emotion === 'sad' || emotion === 'bad' || emotion === 'tired') ? 4 : emotion === 'shy' ? 5 : 0,
                            rotate: (emotion === 'angry' || emotion === 'evil') ? -20 : (emotion === 'surprised' || emotion === 'shock') ? 8 : (emotion === 'sad' || emotion === 'bad' || emotion === 'tired' || emotion === 'shy') ? 12 : 0
                        }}
                    />
                </g>
                
                {/* Eyes */}
                <g className="eyes">
                    <motion.g transform="translate(65, 85)">
                        <motion.ellipse 
                            cx="0" cy="0" rx={emotion === 'shock' ? 16 : 12} ry={isThinking || emotion === 'sleepy' || emotion === 'tired' ? 3 : emotion === 'shock' ? 16 : 12}
                            fill={accentColor}
                            animate={{ 
                                ry: isThinking || emotion === 'sleepy' || emotion === 'tired' ? [3, 4, 3] : emotion === 'shock' ? 16 : [12, 1, 12],
                                scaleY: isThinking || emotion === 'sleepy' || emotion === 'tired' ? 1 : [1, 0.1, 1],
                                rotate: (emotion === 'angry' || emotion === 'evil') ? 25 : emotion === 'confused' ? -15 : 0
                            }}
                            transition={{ 
                                repeat: Infinity, 
                                duration: isThinking ? 1.2 : 5,
                                times: [0, 0.05, 1]
                            }}
                        />
                        <circle cx="-3" cy="-3" r="3" fill="white" opacity="0.3" />
                    </motion.g>
                    
                    <motion.g transform="translate(135, 85)">
                        <motion.ellipse 
                            cx="0" cy="0" rx={emotion === 'shock' ? 16 : 12} ry={isThinking || emotion === 'sleepy' || emotion === 'tired' ? 3 : emotion === 'shock' ? 16 : 12}
                            fill={accentColor}
                            animate={{ 
                                ry: isThinking || emotion === 'sleepy' || emotion === 'tired' ? [3, 4, 3] : emotion === 'shock' ? 16 : [12, 1, 12],
                                scaleY: isThinking || emotion === 'sleepy' || emotion === 'tired' ? 1 : [1, 0.1, 1],
                                rotate: (emotion === 'angry' || emotion === 'evil') ? -25 : emotion === 'confused' ? 20 : 0
                            }}
                            transition={{ 
                                repeat: Infinity, 
                                duration: isThinking ? 1.2 : 5,
                                times: [0, 0.05, 1]
                            }}
                        />
                        <circle cx="-3" cy="-3" r="3" fill="white" opacity="0.3" />
                    </motion.g>
                </g>

                {/* Mouth */}
                <motion.path 
                    d={getMouthPath()}
                    fill={emotion === 'surprised' || emotion === 'excited' ? accentColor : "none"}
                    stroke={personality.gender === 'Female' ? '#ec4899' : accentColor}
                    strokeWidth={personality.gender === 'Female' ? "10" : "8"}
                    strokeLinecap="round"
                    animate={isSpeaking ? {
                        d: [
                            "M 70 130 Q 100 140 130 130",
                            "M 70 130 Q 100 175 130 130",
                            "M 70 130 Q 100 140 130 130"
                        ]
                    } : {}}
                    transition={{ repeat: Infinity, duration: 0.15 }}
                />

                {/* Hands and Held Object */}
                <AnimatePresence>
                    {(emotion === 'shy' || emotion === 'love' || displayHeldObject) && (
                        <motion.g initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 30 }}>
                            <motion.circle cx="60" cy="170" r="18" fill={accentColor} opacity="0.9" filter="url(#shadow)" />
                            <motion.circle cx="140" cy="170" r="18" fill={accentColor} opacity="0.9" filter="url(#shadow)" />
                            
                            {displayHeldObject && (
                                <motion.text 
                                    x="100" 
                                    y="170" 
                                    fontSize="45" 
                                    textAnchor="middle" 
                                    dominantBaseline="central"
                                    animate={{ y: [170, 160, 170], rotate: [0, 5, -5, 0] }}
                                    transition={{ repeat: Infinity, duration: 2.5 }}
                                >
                                    {displayHeldObject}
                                </motion.text>
                            )}
                        </motion.g>
                    )}
                </AnimatePresence>

                {/* Accessories */}
                {personality.accessory === 'flower' && (
                    <motion.g transform="translate(165, 35)" animate={{ rotate: [0, 15, 0] }} transition={{ repeat: Infinity, duration: 4 }}>
                        <circle r="10" fill="#FFD93D" />
                        {[0, 72, 144, 216, 288].map(deg => (
                            <ellipse key={deg} rx="15" ry="8" fill="#FF6B6B" transform={`rotate(${deg}) translate(15, 0)`} />
                        ))}
                    </motion.g>
                )}
                {personality.accessory === 'glasses' && (
                    <g stroke={accentColor} strokeWidth="4" fill="none" opacity="0.8">
                        <circle cx="65" cy="85" r="22" />
                        <circle cx="135" cy="85" r="22" />
                        <path d="M 87 85 L 113 85" />
                        <path d="M 43 85 L 25 75" />
                        <path d="M 157 85 L 175 75" />
                    </g>
                )}
                {personality.accessory === 'hat' && (
                    <motion.path d="M 30 55 Q 100 0 170 55 L 160 70 L 40 70 Z" fill={accentColor} animate={{ y: [0, -5, 0] }} transition={{ repeat: Infinity, duration: 3 }} />
                )}
            </svg>

            {/* Status Rings */}
            {isListening && (
                <motion.div 
                    initial={{ scale: 0.8, opacity: 0 }}
                    animate={{ scale: 2.2, opacity: 0 }}
                    transition={{ repeat: Infinity, duration: 1.2 }}
                    className="absolute inset-0 border-[6px] rounded-full pointer-events-none"
                    style={{ borderColor: accentColor }}
                />
            )}
        </div>
    );
};

export default AIFace;
