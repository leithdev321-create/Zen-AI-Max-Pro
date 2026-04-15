import React, { useState } from 'react';
import { User } from '../types';
import { Sparkles, Eye, EyeOff, ArrowRight, LogIn } from 'lucide-react';
import { getTranslation } from '../translations';
import { signInWithGoogle } from '../firebase';
import { motion } from 'motion/react';

interface AuthScreenProps {
    onLogin: (user: User) => void;
    language: string;
}

const AuthScreen: React.FC<AuthScreenProps> = ({ onLogin, language }) => {
    const [isLogin, setIsLogin] = useState(true);
    const t = (key: any) => getTranslation(language, key);
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [username, setUsername] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState('');
    const [isAuthenticating, setIsAuthenticating] = useState(false);

    const handleGoogleLogin = async () => {
        setIsAuthenticating(true);
        setError('');
        try {
            const firebaseUser = await signInWithGoogle();
            const user: User = {
                id: firebaseUser.uid,
                email: firebaseUser.email || '',
                username: firebaseUser.displayName || 'Zen User',
                avatar: firebaseUser.photoURL || `https://api.dicebear.com/7.x/avataaars/svg?seed=${firebaseUser.uid}`,
                memory: ''
            };
            onLogin(user);
        } catch (err: any) {
            setError(err.message || 'Google Login failed');
        } finally {
            setIsAuthenticating(false);
        }
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        
        const cleanEmail = email.trim().toLowerCase();
        const cleanPassword = password.trim();
        const cleanUsername = username.trim();

        const users: User[] = JSON.parse(localStorage.getItem('zenai_users') || '[]');

        if (isLogin) {
            if (!cleanEmail || !cleanPassword) {
                 setError('Please fill in all fields');
                 return;
            }
            const user = users.find(u => u.email.toLowerCase() === cleanEmail && u.password === cleanPassword);
            if (user) {
                onLogin(user);
            } else {
                setError('Invalid email or password');
            }
        } else {
            if (!cleanEmail || !cleanPassword || !cleanUsername) {
                setError('All fields are required');
                return;
            }
            if (users.find(u => u.email.toLowerCase() === cleanEmail)) {
                setError('User already exists');
                return;
            }
            const newUser: User = {
                id: Date.now().toString(),
                email: cleanEmail,
                password: cleanPassword,
                username: cleanUsername,
                avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${cleanUsername}`,
                memory: ''
            };
            localStorage.setItem('zenai_users', JSON.stringify([...users, newUser]));
            onLogin(newUser);
        }
    };

    return (
        <div className="min-h-screen w-full bg-[#050505] flex items-center justify-center p-4 overflow-hidden relative">
            {/* Animated Background Elements */}
            <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-purple-600/20 blur-[120px] rounded-full animate-pulse" />
            <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-blue-600/20 blur-[120px] rounded-full animate-pulse" style={{ animationDelay: '2s' }} />
            
            <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="w-full max-w-md glass-panel md:rounded-[2.5rem] shadow-2xl overflow-hidden relative z-10 h-full md:h-auto flex flex-col justify-center"
            >
                <div className="p-6 md:p-10">
                    <div className="flex flex-col items-center mb-6 md:mb-10">
                        <motion.div 
                            whileHover={{ scale: 1.05 }}
                            className="w-16 h-16 md:w-20 md:h-20 rounded-2xl md:rounded-3xl bg-white flex items-center justify-center mb-4 md:mb-6 shadow-2xl"
                        >
                            <div className="w-8 h-8 md:w-10 md:h-10 rounded-full bg-black"></div>
                        </motion.div>
                        <h1 className="text-2xl md:text-3xl font-black text-white mb-2 tracking-tight text-center">{t('welcomeToZenAI')}</h1>
                        <p className="text-gray-400 text-xs md:text-sm font-medium">
                            {isLogin ? t('loginToContinue') : t('signupToStart')}
                        </p>
                    </div>

                    <div className="space-y-3 md:space-y-4">
                        <button 
                            onClick={handleGoogleLogin}
                            disabled={isAuthenticating}
                            className="w-full bg-white text-black font-black rounded-xl md:rounded-2xl py-3.5 md:py-4 flex items-center justify-center gap-3 hover:bg-gray-100 transition-all shadow-xl active:scale-[0.98] disabled:opacity-50 text-sm md:text-base"
                        >
                            <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" className="w-5 h-5" alt="Google" />
                            Continue with Google
                        </button>

                        <div className="flex items-center gap-4 py-2">
                            <div className="h-px flex-1 bg-white/10"></div>
                            <span className="text-[10px] font-bold text-gray-500 uppercase tracking-widest">or</span>
                            <div className="h-px flex-1 bg-white/10"></div>
                        </div>

                        <form onSubmit={handleSubmit} className="space-y-4">
                            {!isLogin && (
                                <div>
                                    <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-2 ml-1">{t('username')}</label>
                                    <input 
                                        type="text" 
                                        value={username}
                                        onChange={(e) => setUsername(e.target.value)}
                                        className="w-full bg-white/5 border border-white/10 rounded-2xl px-5 py-4 text-white focus:outline-none focus:border-white/20 transition-all font-medium"
                                        placeholder="ZenMaster"
                                    />
                                </div>
                            )}
                            <div>
                                <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-2 ml-1">{t('email')}</label>
                                <input 
                                    type="email" 
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    className="w-full bg-white/5 border border-white/10 rounded-2xl px-5 py-4 text-white focus:outline-none focus:border-white/20 transition-all font-medium"
                                    placeholder="name@example.com"
                                />
                            </div>
                            <div>
                                <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-2 ml-1">{t('password')}</label>
                                <div className="relative">
                                    <input 
                                        type={showPassword ? 'text' : 'password'} 
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                        className="w-full bg-white/5 border border-white/10 rounded-2xl px-5 py-4 text-white focus:outline-none focus:border-white/20 transition-all font-medium"
                                        placeholder="••••••••"
                                    />
                                    <button 
                                        type="button"
                                        onClick={() => setShowPassword(!showPassword)}
                                        className="absolute right-4 top-4.5 text-gray-500 hover:text-white"
                                    >
                                        {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                                    </button>
                                </div>
                            </div>

                            {error && <div className="text-red-400 text-xs text-center font-medium bg-red-400/10 py-2 rounded-lg">{error}</div>}

                            <button 
                                type="submit"
                                className="w-full bg-white/10 text-white font-black rounded-2xl py-4 mt-2 hover:bg-white/20 transition-all flex items-center justify-center gap-2 border border-white/10"
                            >
                                {isLogin ? t('login') : t('signup')}
                                <ArrowRight size={20} />
                            </button>
                        </form>
                    </div>
 
                    <div className="mt-8 text-center">
                        <button 
                            onClick={() => { setIsLogin(!isLogin); setError(''); }}
                            className="text-xs font-bold text-gray-500 hover:text-white uppercase tracking-widest transition-colors"
                        >
                            {isLogin ? t('dontHaveAccount') : t('alreadyHaveAccount')}
                        </button>
                    </div>
                </div>
            </motion.div>
        </div>
    );
};

export default AuthScreen;
