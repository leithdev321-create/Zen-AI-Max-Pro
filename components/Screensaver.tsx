import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Sparkles } from 'lucide-react';

interface ScreensaverProps {
    accentColor: string;
}

const Screensaver: React.FC<ScreensaverProps> = ({ accentColor }) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [time, setTime] = useState(new Date());

    useEffect(() => {
        const timer = setInterval(() => setTime(new Date()), 1000);
        return () => clearInterval(timer);
    }, []);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;

        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        let animationFrameId: number;
        let width = window.innerWidth;
        let height = window.innerHeight;

        canvas.width = width;
        canvas.height = height;

        const handleResize = () => {
            width = window.innerWidth;
            height = window.innerHeight;
            canvas.width = width;
            canvas.height = height;
        };

        window.addEventListener('resize', handleResize);

        // Neural Network Particles
        const particles: { x: number, y: number, vx: number, vy: number, radius: number, color: string }[] = [];
        const numParticles = Math.min(150, Math.floor((width * height) / 12000)); // Responsive particle count
        
        // Use the accent color and some complementary/analogous colors
        const colors = [accentColor, '#ffffff', accentColor, '#ffffff', accentColor]; 

        for (let i = 0; i < numParticles; i++) {
            particles.push({
                x: Math.random() * width,
                y: Math.random() * height,
                vx: (Math.random() - 0.5) * 0.6,
                vy: (Math.random() - 0.5) * 0.6,
                radius: Math.random() * 2 + 0.5,
                color: colors[Math.floor(Math.random() * colors.length)]
            });
        }

        const draw = () => {
            // Clear with a slight trail effect
            ctx.fillStyle = 'rgba(5, 5, 10, 0.3)'; // Dark background with trail
            ctx.fillRect(0, 0, width, height);

            const maxDistance = 180;

            for (let i = 0; i < numParticles; i++) {
                const p = particles[i];

                // Update position
                p.x += p.vx;
                p.y += p.vy;

                // Bounce off edges smoothly
                if (p.x < 0 || p.x > width) p.vx *= -1;
                if (p.y < 0 || p.y > height) p.vy *= -1;

                // Draw particle
                ctx.beginPath();
                ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
                ctx.fillStyle = p.color;
                ctx.fill();

                // Draw connections
                for (let j = i + 1; j < numParticles; j++) {
                    const p2 = particles[j];
                    const dx = p.x - p2.x;
                    const dy = p.y - p2.y;
                    const distance = Math.sqrt(dx * dx + dy * dy);

                    if (distance < maxDistance) {
                        ctx.beginPath();
                        ctx.moveTo(p.x, p.y);
                        ctx.lineTo(p2.x, p2.y);
                        const opacity = 1 - (distance / maxDistance);
                        
                        // Create gradient line
                        const gradient = ctx.createLinearGradient(p.x, p.y, p2.x, p2.y);
                        // Convert hex to rgba for gradient
                        const hexToRgba = (hex: string, alpha: number) => {
                            // Handle shorthand hex
                            let fullHex = hex;
                            if (hex.length === 4) {
                                fullHex = '#' + hex[1] + hex[1] + hex[2] + hex[2] + hex[3] + hex[3];
                            }
                            const r = parseInt(fullHex.slice(1, 3), 16) || 255;
                            const g = parseInt(fullHex.slice(3, 5), 16) || 255;
                            const b = parseInt(fullHex.slice(5, 7), 16) || 255;
                            return `rgba(${r}, ${g}, ${b}, ${alpha})`;
                        };
                        
                        gradient.addColorStop(0, hexToRgba(p.color, opacity));
                        gradient.addColorStop(1, hexToRgba(p2.color, opacity));
                        
                        ctx.strokeStyle = gradient;
                        ctx.lineWidth = opacity * 1.5;
                        ctx.stroke();
                    }
                }
            }

            animationFrameId = requestAnimationFrame(draw);
        };

        draw();

        return () => {
            window.removeEventListener('resize', handleResize);
            cancelAnimationFrame(animationFrameId);
        };
    }, [accentColor]);

    const formatTime = (date: Date) => {
        return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    };

    const formatDate = (date: Date) => {
        return date.toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' });
    };

    return (
        <div className="fixed inset-0 z-[9999] bg-[#05050a] cursor-none overflow-hidden font-sans">
            {/* Background Canvas */}
            <canvas ref={canvasRef} className="absolute inset-0 w-full h-full opacity-70" />
            
            {/* Ambient Gradients */}
            <div className="absolute inset-0 pointer-events-none">
                <div className="absolute top-1/4 left-1/4 w-[40rem] h-[40rem] rounded-full blur-[120px] mix-blend-screen animate-pulse" style={{ backgroundColor: accentColor, opacity: 0.15, animationDuration: '10s' }}></div>
                <div className="absolute bottom-1/4 right-1/4 w-[40rem] h-[40rem] rounded-full blur-[120px] mix-blend-screen animate-pulse" style={{ backgroundColor: accentColor, opacity: 0.1, animationDuration: '12s', animationDelay: '2s' }}></div>
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[50rem] h-[50rem] rounded-full blur-[150px] mix-blend-screen animate-pulse" style={{ backgroundColor: accentColor, opacity: 0.05, animationDuration: '15s', animationDelay: '5s' }}></div>
            </div>

            {/* Content */}
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none z-10">
                <motion.div 
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 1.5, ease: "easeOut" }}
                    className="flex flex-col items-center"
                >
                    <div className="relative">
                        <h1 className="text-white text-8xl md:text-[140px] font-light tracking-tighter drop-shadow-2xl" style={{ textShadow: `0 0 40px ${accentColor}40` }}>
                            {formatTime(time)}
                        </h1>
                    </div>
                    <div className="flex items-center gap-4 mt-6">
                        <div className="h-[1px] w-12 bg-white/20"></div>
                        <p className="text-white/70 text-xl md:text-2xl font-medium tracking-[0.2em] uppercase drop-shadow-md">
                            {formatDate(time)}
                        </p>
                        <div className="h-[1px] w-12 bg-white/20"></div>
                    </div>
                </motion.div>
            </div>

            {/* Branding */}
            <div className="absolute bottom-12 left-0 right-0 flex justify-center pointer-events-none z-10">
                <motion.div 
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 1, duration: 1 }}
                    className="flex items-center gap-3 px-6 py-3 rounded-full bg-white/5 backdrop-blur-md border border-white/10 shadow-2xl"
                >
                    <Sparkles size={16} style={{ color: accentColor }} />
                    <span className="text-white/80 text-xs font-bold tracking-[0.3em] uppercase">Zen AI System</span>
                </motion.div>
            </div>
        </div>
    );
};

export default Screensaver;
