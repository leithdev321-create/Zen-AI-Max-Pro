import React, { useState, useEffect, useRef } from 'react';
import { Sparkles, Image as ImageIcon, Download, Share2, Wand2, Video, Film, Key, Play, Grid, Zap, Star, Upload, X } from 'lucide-react';
import { getTranslation } from '../translations';

declare global {
    interface Window {
        aistudio?: {
            hasSelectedApiKey: () => Promise<boolean>;
            openSelectKey: () => Promise<void>;
        };
    }
}

interface ImagineViewProps {
    onGenerate: (prompt: string) => Promise<string | null>;
    onGenerateFreeVideo: (prompt: string, initialImage?: string, onProgress?: (msg: string) => void) => Promise<string[] | null>;
    accentColor: string;
    language: string;
}

const ImagineView: React.FC<ImagineViewProps> = ({ onGenerate, onGenerateFreeVideo, accentColor, language }) => {
    const [prompt, setPrompt] = useState('');
    const t = (key: any) => getTranslation(language, key);
    const [isGenerating, setIsGenerating] = useState(false);
    const [generatedImage, setGeneratedImage] = useState<string | null>(null);
    const [generatedVideo, setGeneratedVideo] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [mode, setMode] = useState<'image' | 'video'>('image');
    const [uploadedImage, setUploadedImage] = useState<string | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);
    
    // Helper to convert frames to video blob with smooth transitions and Ken Burns effect
    const framesToVideo = async (frames: string[]): Promise<string | null> => {
        if (!frames || frames.length === 0) return null;

        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        if (!ctx) return null;

        // Load all images first
        const images: HTMLImageElement[] = [];
        for (const frame of frames) {
            const img = new Image();
            img.src = `data:image/png;base64,${frame}`;
            await new Promise(r => img.onload = r);
            images.push(img);
        }
        
        // Set canvas size to first image
        canvas.width = images[0].width;
        canvas.height = images[0].height;

        // Setup recorder
        const stream = canvas.captureStream(60); // 60 FPS for smooth playback
        
        // Try different mime types for better compatibility
        const mimeTypes = [
            'video/webm;codecs=vp9',
            'video/webm;codecs=vp8',
            'video/webm',
            'video/mp4'
        ];
        
        let selectedMimeType = '';
        for (const type of mimeTypes) {
            if (MediaRecorder.isTypeSupported(type)) {
                selectedMimeType = type;
                break;
            }
        }

        if (!selectedMimeType) {
            console.error("No supported MediaRecorder mime types found");
            return null;
        }

        const recorder = new MediaRecorder(stream, { 
            mimeType: selectedMimeType,
            videoBitsPerSecond: 5000000 // 5 Mbps for higher quality
        });
        
        const chunks: Blob[] = [];
        recorder.ondataavailable = (e) => {
            if (e.data.size > 0) chunks.push(e.data);
        };

        return new Promise((resolve) => {
            recorder.onstop = () => {
                const blob = new Blob(chunks, { type: 'video/webm' });
                resolve(URL.createObjectURL(blob));
            };

            recorder.start();

            // Animation parameters
            const fps = 60; 
            const transitionDuration = 800; // 0.8s per transition for a visible animation
            const framesPerTransition = (transitionDuration / 1000) * fps;
            const totalLoops = 3; // Loop the sequence 3 times to ensure a playable duration
            
            let currentLoop = 0;
            let currentFrameIndex = 0;
            let progress = 0; // 0 to 1 for transition

            const draw = () => {
                // If we've reached the last frame of the last loop, stop
                if (currentFrameIndex >= images.length - 1) {
                    if (currentLoop < totalLoops - 1) {
                        currentLoop++;
                        currentFrameIndex = 0;
                        progress = 0;
                    } else {
                        recorder.stop();
                        return;
                    }
                }

                const img1 = images[currentFrameIndex];
                const img2 = images[currentFrameIndex + 1];

                // Clear canvas
                ctx.clearRect(0, 0, canvas.width, canvas.height);

                // Ken Burns Effect: Subtle zoom and pan
                const zoomFactor = 0.05; 
                
                const drawImageWithEffect = (img: HTMLImageElement, alpha: number, p: number) => {
                    ctx.globalAlpha = alpha;
                    const s = 1.0 + (p * zoomFactor);
                    const w = canvas.width * s;
                    const h = canvas.height * s;
                    const x = (canvas.width - w) / 2;
                    const y = (canvas.height - h) / 2;
                    ctx.drawImage(img, x, y, w, h);
                };

                // Draw first image (base)
                drawImageWithEffect(img1, 1 - progress, progress);

                // Draw second image (overlay) with opacity based on progress
                drawImageWithEffect(img2, progress, progress);

                // Reset alpha
                ctx.globalAlpha = 1;

                // Advance progress
                progress += 1 / framesPerTransition;

                if (progress >= 1) {
                    progress = 0;
                    currentFrameIndex++;
                }

                // Continue loop
                setTimeout(draw, 1000 / fps);
            };

            // Start drawing loop
            draw();
        });
    };

    const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            const reader = new FileReader();
            reader.onloadend = () => {
                setUploadedImage(reader.result as string);
            };
            reader.readAsDataURL(file);
        }
    };

    const [generationProgress, setGenerationProgress] = useState<string>('');

    const handleGenerate = async () => {
        if (!prompt.trim() && !uploadedImage) return;
        
        setIsGenerating(true);
        setGenerationProgress('Initializing AI engine...');
        setError(null);
        setGeneratedImage(null);
        setGeneratedVideo(null);

        try {
            if (mode === 'image') {
                const base64 = await onGenerate(prompt);
                if (base64) {
                    setGeneratedImage(base64);
                } else {
                    setError("Failed to generate image. Please try again.");
                }
            } else {
                // Video Mode (Client-side stitching)
                const frames = await onGenerateFreeVideo(
                    prompt, 
                    uploadedImage || undefined, 
                    (msg) => setGenerationProgress(msg)
                );
                if (frames && frames.length > 0) {
                    setGenerationProgress(`Compiling ${frames.length} frames...`);
                    const videoUrl = await framesToVideo(frames);
                    if (videoUrl) {
                        setGeneratedVideo(videoUrl);
                    } else {
                        setError("Failed to compile video. Please try again.");
                    }
                } else {
                    setError("Failed to generate video frames. Please try again.");
                }
            }
        } catch (err: any) {
             console.error("Generation Error:", err);
             const msg = err.message || JSON.stringify(err);
             setError("An error occurred: " + msg);
        } finally {
            setIsGenerating(false);
            setGenerationProgress('');
        }
    };

    return (
        <div className="flex flex-col h-full w-full bg-light-main dark:bg-dark-main overflow-y-auto custom-scroll relative">
            {/* Background Ambience */}
            <div className="absolute inset-0 overflow-hidden pointer-events-none">
                <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-br from-purple-500/5 via-transparent to-pink-500/5 dark:from-purple-900/10 dark:to-pink-900/10" />
                <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-purple-500/10 rounded-full blur-[100px] animate-pulse" />
                <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-pink-500/10 rounded-full blur-[100px] animate-pulse delay-1000" />
            </div>

            <div className="relative z-10 flex flex-col items-center justify-center min-h-full p-4 md:p-8 max-w-5xl mx-auto w-full">
                
                {/* Header */}
                <div className="text-center mb-6 md:mb-8 space-y-2 md:space-y-4">
                    <div className="inline-flex items-center justify-center p-3 md:p-4 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 shadow-lg shadow-purple-500/20 mb-2 md:mb-4">
                        {mode === 'image' ? <Wand2 size={24} className="text-white md:w-8 md:h-8" /> : 
                         <Video size={24} className="text-white md:w-8 md:h-8" />}
                    </div>
                    <h1 className="text-3xl md:text-5xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-purple-600 to-pink-600 dark:from-purple-400 dark:to-pink-400">
                        {mode === 'image' ? t('imagineAnything') : t('freeAiVideo')}
                    </h1>
                    <p className="text-base md:text-lg text-light-secondary dark:text-dark-secondary max-w-lg mx-auto">
                        {mode === 'image' 
                            ? t('imagineDesc')
                            : t('videoDesc')}
                    </p>
                </div>

                {/* Mode Toggles */}
                <div className="flex flex-wrap justify-center gap-2 p-1 bg-light-input dark:bg-dark-input rounded-xl border border-light-border dark:border-dark-border mb-8 shadow-sm">
                    <button 
                        onClick={() => { setMode('image'); setError(null); }}
                        className={`px-4 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-2 ${mode === 'image' ? 'bg-white dark:bg-dark-sidebar shadow-sm text-purple-600 dark:text-purple-400' : 'text-light-secondary dark:text-dark-secondary hover:text-light-text dark:hover:text-dark-text'}`}
                    >
                        <ImageIcon size={16} /> {t('image')}
                    </button>
                    <button 
                        onClick={() => { setMode('video'); setError(null); }}
                        className={`px-4 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-2 ${mode === 'video' ? 'bg-white dark:bg-dark-sidebar shadow-sm text-blue-600 dark:text-blue-400' : 'text-light-secondary dark:text-dark-secondary hover:text-light-text dark:hover:text-dark-text'}`}
                    >
                        <Film size={16} /> {t('video')}
                    </button>
                </div>

                {/* Input Section */}
                <div className="w-full max-w-2xl relative group">
                    <div className={`absolute -inset-1 bg-gradient-to-r ${mode === 'image' ? 'from-purple-600 to-pink-600' : 'from-blue-500 to-cyan-500'} rounded-2xl opacity-20 group-hover:opacity-40 transition duration-500 blur`}></div>
                    <div className="relative flex flex-col bg-white dark:bg-dark-input rounded-2xl shadow-xl border border-light-border dark:border-dark-border overflow-hidden p-2">
                        
                        {/* Image Upload Preview */}
                        {uploadedImage && mode === 'video' && (
                            <div className="relative w-full h-32 mb-2 bg-light-hover dark:bg-dark-hover rounded-xl overflow-hidden flex items-center justify-center border border-dashed border-light-border dark:border-dark-border">
                                <img src={uploadedImage || null} alt="Preview" className="h-full object-contain" />
                                <button 
                                    onClick={() => setUploadedImage(null)}
                                    className="absolute top-2 right-2 p-1 bg-black/50 text-white rounded-full hover:bg-black/70"
                                >
                                    <X size={16} />
                                </button>
                            </div>
                        )}

                        <div className="flex items-center w-full">
                            {/* Upload Button for Video Modes */}
                            {mode === 'video' && !uploadedImage && (
                                <button 
                                    onClick={() => fileInputRef.current?.click()}
                                    className="p-3 mr-2 text-light-secondary dark:text-dark-secondary hover:text-light-text dark:hover:text-dark-text hover:bg-light-hover dark:hover:bg-dark-hover rounded-xl transition-colors"
                                    title="Upload Image for Video"
                                >
                                    <Upload size={20} />
                                    <input 
                                        type="file" 
                                        ref={fileInputRef} 
                                        className="hidden" 
                                        accept="image/*"
                                        onChange={handleImageUpload}
                                    />
                                </button>
                            )}

                            <input 
                                value={prompt}
                                onChange={(e) => setPrompt(e.target.value)}
                                onKeyDown={(e) => e.key === 'Enter' && handleGenerate()}
                                placeholder={
                                    mode === 'image' ? "A futuristic city..." : 
                                    uploadedImage ? "Animate this image..." :
                                    "A cinematic drone shot..."
                                }
                                className="flex-1 bg-transparent border-none outline-none px-4 py-3 text-lg text-light-text dark:text-dark-text placeholder-light-secondary dark:placeholder-dark-secondary"
                                disabled={isGenerating}
                            />
                            <button 
                                onClick={handleGenerate}
                                disabled={(!prompt.trim() && !uploadedImage) || isGenerating}
                                className={`px-6 py-3 rounded-xl bg-gradient-to-r ${mode === 'image' ? 'from-purple-600 to-pink-600' : 'from-blue-500 to-cyan-600'} text-white font-semibold shadow-lg hover:shadow-xl hover:scale-[1.02] active:scale-[0.98] transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2`}
                            >
                                {isGenerating ? (
                                    <>
                                        <Sparkles size={20} className="animate-spin" />
                                        <div className="flex flex-col items-start">
                                            <span className="text-sm leading-none">{mode === 'image' ? t('creating') : t('generating')}</span>
                                            {generationProgress && <span className="text-[10px] opacity-70 font-normal">{generationProgress}</span>}
                                        </div>
                                    </>
                                ) : (
                                    <>
                                        {mode === 'image' ? <Wand2 size={20} /> : <Zap size={20} />}
                                        <span>{t('generate')}</span>
                                    </>
                                )}
                            </button>
                        </div>
                    </div>
                </div>

                {/* Error Message */}
                {error && (
                    <div className="mt-6 p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-500 flex flex-col items-center gap-2 animate-fade-in text-center">
                        <div className="flex items-center gap-2">
                            <span className="font-bold">Error:</span> {error}
                        </div>
                    </div>
                )}

                {/* Result Section */}
                {(generatedImage || generatedVideo) && (
                    <div className="mt-12 w-full max-w-3xl animate-fade-in-up">
                        <div className="relative group rounded-3xl overflow-hidden shadow-2xl border border-light-border dark:border-dark-border bg-light-sidebar dark:bg-dark-sidebar min-h-[300px] flex items-center justify-center bg-black">
                            {mode === 'image' && generatedImage && (
                                <img 
                                    src={generatedImage ? `data:image/png;base64,${generatedImage}` : null} 
                                    alt="Generated" 
                                    className="w-full h-auto object-cover"
                                />
                            )}
                            {mode === 'video' && generatedVideo && (
                                <video 
                                    src={generatedVideo || null} 
                                    controls 
                                    autoPlay 
                                    loop 
                                    className="w-full h-auto rounded-3xl"
                                />
                            )}
                            
                            <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-4 backdrop-blur-sm pointer-events-none group-hover:pointer-events-auto">
                                <button 
                                    onClick={() => {
                                        const link = document.createElement('a');
                                        link.href = mode === 'image' ? `data:image/png;base64,${generatedImage}` : generatedVideo!;
                                        link.download = mode === 'image' ? `imagine-${Date.now()}.png` : `vedizen-${Date.now()}.mp4`;
                                        link.click();
                                    }}
                                    className="p-4 rounded-full bg-white/10 hover:bg-white/20 text-white backdrop-blur-md transition-all transform hover:scale-110"
                                    title="Download"
                                >
                                    <Download size={24} />
                                </button>
                            </div>
                        </div>
                        <div className="mt-6 flex justify-center">
                            <p className="text-sm text-light-secondary dark:text-dark-secondary italic">
                                "{prompt}"
                            </p>
                        </div>
                    </div>
                )}

                {/* Empty State / Inspiration */}
                {!generatedImage && !generatedVideo && !isGenerating && (
                    <div className="mt-16 grid grid-cols-1 sm:grid-cols-3 gap-6 w-full max-w-4xl opacity-60">
                         {/* Placeholders for inspiration - simplified for now */}
                         {[1, 2, 3].map((i) => (
                             <div key={i} className="aspect-square rounded-2xl bg-light-hover dark:bg-dark-hover border border-light-border dark:border-dark-border flex items-center justify-center">
                                 {mode === 'image' ? (
                                     <ImageIcon size={32} className="text-light-secondary dark:text-dark-secondary opacity-50" />
                                 ) : (
                                     <Video size={32} className="text-light-secondary dark:text-dark-secondary opacity-50" />
                                 )}
                             </div>
                         ))}
                    </div>
                )}
            </div>
        </div>
    );

};

export default ImagineView;
