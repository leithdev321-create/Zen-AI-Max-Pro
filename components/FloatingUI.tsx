import React, { useState, useRef, useEffect } from 'react';
import { X, Maximize2, Move, Minimize2, GripHorizontal } from 'lucide-react';

interface FloatingUIProps {
    onClose: () => void;
    children: React.ReactNode;
    accentColor: string;
}

const FloatingUI: React.FC<FloatingUIProps> = ({ onClose, children, accentColor }) => {
    const [position, setPosition] = useState(() => {
        return { x: window.innerWidth / 2 - 220, y: window.innerHeight / 2 - 360 };
    });
    const [size, setSize] = useState({ width: 440, height: 720 });
    const [isDragging, setIsDragging] = useState(false);
    const [isResizing, setIsResizing] = useState(false);
    
    const dragRef = useRef({ x: 0, y: 0 });
    const resizeRef = useRef({ x: 0, y: 0, w: 0, h: 0 });

    const handleMouseDown = (e: React.MouseEvent) => {
        if (!(e.target as HTMLElement).closest('.drag-handle')) return;
        setIsDragging(true);
        dragRef.current = { x: e.clientX - position.x, y: e.clientY - position.y };
    };

    const handleResizeDown = (e: React.MouseEvent) => {
        e.preventDefault();
        e.stopPropagation();
        setIsResizing(true);
        resizeRef.current = { 
            x: e.clientX, 
            y: e.clientY, 
            w: size.width, 
            h: size.height 
        };
    };

    useEffect(() => {
        const handleMouseMove = (e: MouseEvent) => {
            if (isDragging) {
                setPosition({
                    x: e.clientX - dragRef.current.x,
                    y: e.clientY - dragRef.current.y
                });
            }
            if (isResizing) {
                const deltaX = e.clientX - resizeRef.current.x;
                const deltaY = e.clientY - resizeRef.current.y;
                setSize({
                    width: Math.max(380, resizeRef.current.w + deltaX),
                    height: Math.max(500, resizeRef.current.h + deltaY)
                });
            }
        };

        const handleMouseUp = () => {
            setIsDragging(false);
            setIsResizing(false);
        };

        if (isDragging || isResizing) {
            window.addEventListener('mousemove', handleMouseMove);
            window.addEventListener('mouseup', handleMouseUp);
        }

        return () => {
            window.removeEventListener('mousemove', handleMouseMove);
            window.removeEventListener('mouseup', handleMouseUp);
        };
    }, [isDragging, isResizing]);

    return (
        <div 
            className="fixed z-[1000] bg-white/70 dark:bg-dark-sidebar/70 backdrop-blur-2xl border border-light-border dark:border-dark-border rounded-[32px] shadow-[0_40px_100px_-15px_rgba(0,0,0,0.6)] flex flex-col overflow-hidden animate-slide-up ring-1 ring-black/5 dark:ring-white/10 transition-shadow duration-300"
            style={{ 
                left: position.x, 
                top: position.y, 
                width: size.width, 
                height: size.height,
                boxShadow: `0 40px 100px -15px rgba(0,0,0,0.4), 0 0 20px -5px ${accentColor}33`
            }}
        >
            {/* Draggable Handle Overlay */}
            <div 
                className="absolute top-0 left-0 w-full h-14 z-[110] flex items-center justify-between px-6 cursor-move drag-handle group"
                onMouseDown={handleMouseDown}
            >
                <div className="flex items-center gap-3">
                    <div className="flex gap-1.5">
                        <div className="w-3 h-3 rounded-full bg-red-500/80"></div>
                        <div className="w-3 h-3 rounded-full bg-amber-500/80"></div>
                        <div className="w-3 h-3 rounded-full bg-emerald-500/80"></div>
                    </div>
                    <div className="h-4 w-[1px] bg-gray-400/30 mx-1"></div>
                    <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                        <Move size={12} className="text-gray-400" />
                        <span className="text-[10px] font-bold uppercase tracking-widest text-gray-500/80">Floating Window</span>
                    </div>
                </div>
                
                <div className="flex items-center gap-1 no-drag pointer-events-auto">
                    <button 
                        onClick={onClose} 
                        className="p-2 hover:bg-black/5 dark:hover:bg-white/5 rounded-xl text-gray-400 transition-colors"
                        title="Return to Fullscreen"
                    >
                        <Minimize2 size={16} />
                    </button>
                    <button 
                        onClick={onClose} 
                        className="p-2 hover:bg-red-500/10 dark:hover:bg-red-500/20 rounded-xl text-gray-400 hover:text-red-500 transition-colors"
                    >
                        <X size={18} />
                    </button>
                </div>
            </div>

            {/* Application Content */}
            <div className="flex-1 overflow-hidden pointer-events-auto mt-2">
                {children}
            </div>

            {/* Resize Handle */}
            <div 
                className="absolute bottom-0 right-0 w-8 h-8 cursor-nwse-resize z-[120] flex items-end justify-end p-1.5 opacity-40 hover:opacity-100 transition-opacity"
                onMouseDown={handleResizeDown}
            >
                <div className="w-4 h-4 border-r-2 border-b-2 border-gray-400 rounded-br-sm"></div>
            </div>
            
            {/* Subtle Grip indicator at bottom */}
            <div className="absolute bottom-2 left-1/2 -translate-x-1/2 opacity-20 pointer-events-none">
                <GripHorizontal size={14} />
            </div>
        </div>
    );
};

export default FloatingUI;