import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import API from '../api';

const Register = () => {
    const [formData, setFormData] = useState({ name: '', email: '', password: '', role: 'Student' });
    const [message, setMessage] = useState('');
    const [error, setError] = useState('');
    const navigate = useNavigate();

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setMessage('');
        try {
            await API.post('/auth/register', formData);
            setMessage('Registration successful! Redirecting to login...');
            setTimeout(() => navigate('/login'), 2000);  // setTimeout delays execution.
        } catch (err) {
            setError(err.response?.data?.message || 'Registration failed. Try again.');
        }
    };

    return (
        <div className="min-h-screen grid grid-cols-1 md:grid-cols-12 bg-white antialiased font-sans">
            
            {/* Left Decorative/Branding Panel - Identical to Login to preserve flow theme */}
            <div className="hidden md:flex md:col-span-5 lg:col-span-7 bg-linear-to-br from-deep-space-blue-950 via-dark-teal-900 to-thistle-950 p-10 lg:p-12 flex-col justify-between relative overflow-hidden">
                <div className="absolute top-0 left-0 w-full h-full opacity-10 pointer-events-none">
                    <div className="absolute top-[-20%] left-[-10%] w-150 h-150 rounded-full bg-deep-space-blue-300 blur-3xl"></div>
                    <div className="absolute bottom-[-10%] right-[-10%] w-100 h-100 rounded-full bg-thistle-400 blur-3xl"></div>
                </div>
                
                <div className="relative z-10">
                    <span className="inline-flex items-center gap-2 text-white font-extrabold text-xl tracking-wider uppercase bg-white/10 backdrop-blur-sm px-4 py-2.5 rounded-2xl border border-white/15 shadow-lg shadow-black/10">
                        <span className="grid h-8 w-8 place-items-center rounded-xl bg-white/15 text-base">P</span>
                        PlacementHub
                    </span>
                </div>

                <div className="relative z-10 max-w-xl space-y-4">
                    <h1 className="text-4xl lg:text-5xl font-black text-white leading-tight">
                        Forge your pathway to industry leaders.
                    </h1>
                    <p className="text-dark-teal-100 text-lg font-medium leading-relaxed">
                        Create your system profile to instantly map out your skills against active institutional job listings, manage ongoing recruitment stages, and deploy directly to leading ecosystems.
                    </p>
                    <div className="hidden grid-cols-3 gap-3 pt-4 lg:grid">
                        {[
                            ['01', 'Build your profile'],
                            ['02', 'Find opportunities'],
                            ['03', 'Land your next role'],
                        ].map(([step, label]) => (
                            <div key={step} className="rounded-2xl border border-white/15 bg-white/5 p-3 backdrop-blur-sm">
                                <span className="grid h-7 w-7 place-items-center rounded-lg bg-white/10 text-xs font-black text-dark-teal-100">{step}</span>
                                <p className="mt-3 text-xs font-bold text-white">{label}</p>
                            </div>
                        ))}
                    </div>
                </div>

                <div className="relative z-10 text-xs font-medium text-dark-teal-200/70 tracking-wide">
                    &copy; 2026 PlacementHub Eco-system. All Rights Reserved.
                </div>
            </div>

            {/* Right Authentication Form Panel */}
            <div className="relative isolate col-span-1 md:col-span-7 lg:col-span-5 flex items-center justify-center overflow-hidden bg-white p-5 sm:p-10 lg:p-14">
                <div className="relative z-10 w-full max-w-md space-y-6 rounded-3xl border border-white/80 bg-white/80 p-6 shadow-panel backdrop-blur-xl sm:p-9">
                    
                    {/* Header Block */}
                    <div className="space-y-2">
                        <div className="md:hidden block">
                            <span className="mb-5 inline-flex items-center gap-2 text-deep-space-blue-700 font-extrabold text-lg tracking-wider uppercase">
                                <span className="grid h-8 w-8 place-items-center rounded-xl bg-deep-space-blue-600 text-white">P</span>
                                PlacementHub
                            </span>
                        </div>
                        <p className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-deep-space-blue-700">
                            <span className="h-1.5 w-1.5 rounded-full bg-dark-teal-500"></span>
                            Start your journey
                        </p>
                        <h2 className="pt-2 text-3xl font-black text-thistle-950 tracking-tight sm:text-4xl">
                            Create Account
                        </h2>
                        <p className="text-lilac-ash-600 font-medium text-sm">
                            Join the secure placement ecosystem portal today.
                        </p>
                    </div>

                    {/* Dynamic Status Alerts */}
                    {message && (
                        <div className="bg-dark-teal-50 border border-dark-teal-200 text-dark-teal-900 p-4 rounded-2xl flex items-start gap-3 transition-all duration-300 shadow-sm animate-fade-in">
                            <span className="text-lg mt-0.5">✅</span>
                            <div className="text-xs font-semibold leading-relaxed">{message}</div>
                        </div>
                    )}
                    
                    {error && (
                        <div className="bg-thistle-50 border border-thistle-200 text-thistle-900 p-4 rounded-2xl flex items-start gap-3 transition-all duration-300 shadow-sm animate-fade-in">
                            <span className="text-lg mt-0.5">⚠️</span>
                            <div className="text-xs font-semibold leading-relaxed">{error}</div>
                        </div>
                    )}

                    {/* Registration Form Box */}
                    <form onSubmit={handleSubmit} className="space-y-4">
                        
                        {/* Name Input */}
                        <div className="space-y-1.5">
                            <label className="block text-xs font-bold uppercase tracking-wider text-thistle-700">
                                Full Name / Company Name
                            </label>
                            <div className="relative">
                                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-lilac-ash-500 text-sm">👤</span>
                                <input 
                                    type="text" 
                                    name="name" 
                                    required
                                    className="w-full pl-10 pr-4 py-2.5 bg-white border border-lilac-ash-200 rounded-xl focus:bg-white text-thistle-950 text-sm font-medium placeholder:text-lilac-ash-500 focus:outline-none focus:ring-4 focus:ring-deep-space-blue-600/15 focus:border-deep-space-blue-500 transition-all duration-200"
                                    placeholder="Mayuri Patil or Google LLC" 
                                    value={formData.name} 
                                    onChange={handleChange}
                                />
                            </div>
                        </div>

                        {/* Email Input */}
                        <div className="space-y-1.5">
                            <label className="block text-xs font-bold uppercase tracking-wider text-thistle-700">
                                Email Address
                            </label>
                            <div className="relative">
                                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-lilac-ash-500 text-sm">✉️</span>
                                <input 
                                    type="email" 
                                    name="email" 
                                    required
                                    className="w-full pl-10 pr-4 py-2.5 bg-white border border-lilac-ash-200 rounded-xl focus:bg-white text-thistle-950 text-sm font-medium placeholder:text-lilac-ash-500 focus:outline-none focus:ring-4 focus:ring-deep-space-blue-600/15 focus:border-deep-space-blue-500 transition-all duration-200"
                                    placeholder="abc@gmail.com" 
                                    value={formData.email} 
                                    onChange={handleChange}
                                />
                            </div>
                        </div>

                        {/* Password Input */}
                        <div className="space-y-1.5">
                            <label className="block text-xs font-bold uppercase tracking-wider text-thistle-700">
                                Password
                            </label>
                            <div className="relative">
                                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-lilac-ash-500 text-sm">🔒</span>
                                <input 
                                    type="password" 
                                    name="password" 
                                    required
                                    className="w-full pl-10 pr-4 py-2.5 bg-white border border-lilac-ash-200 rounded-xl focus:bg-white text-thistle-950 text-sm font-medium placeholder:text-lilac-ash-500 focus:outline-none focus:ring-4 focus:ring-deep-space-blue-600/15 focus:border-deep-space-blue-500 transition-all duration-200"
                                    placeholder="Minimum 6 characters" 
                                    value={formData.password} 
                                    onChange={handleChange}
                                />
                            </div>
                        </div>

                        {/* Dropdown Selection Input */}
                        <div className="space-y-1.5">
                            <label className="block text-xs font-bold uppercase tracking-wider text-thistle-700">
                                Register As
                            </label>
                            <div className="relative">
                                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-sm">💼</span>
                                <select 
                                    name="role" 
                                    value={formData.role} 
                                    onChange={handleChange}
                                    className="w-full pl-10 pr-10 py-2.5 bg-white border border-lilac-ash-200 rounded-xl focus:bg-white text-thistle-950 text-sm font-medium focus:outline-none focus:ring-4 focus:ring-deep-space-blue-600/15 focus:border-deep-space-blue-500 appearance-none transition-all duration-200"
                                >
                                    <option value="Student">Student</option>
                                    <option value="Company">Company Recruiter</option>
                                </select>
                                <span className="absolute right-4 top-1/2 -translate-y-1/2 text-xs text-lilac-ash-500 pointer-events-none">▼</span>
                            </div>
                        </div>

                        {/* Action Call Button */}
                        <button 
                            type="submit" 
                            className="w-full mt-3 bg-linear-to-r from-deep-space-blue-600 to-dark-teal-600 hover:from-deep-space-blue-700 hover:to-dark-teal-700 text-white font-bold py-3 px-4 rounded-xl shadow-lg shadow-deep-space-blue-600/25 hover:shadow-deep-space-blue-600/35 transition-all duration-200 transform active:scale-[0.99] tracking-wide text-sm"
                        >
                            Sign Up
                        </button>
                    </form>
                    
                    {/* Alternate Access Routing */}
                    <div className="pt-5 border-t border-lilac-ash-100 text-center">
                        <p className="text-sm text-lilac-ash-600 font-medium">
                            Already registered?{" "}
                            <Link to="/login" className="text-deep-space-blue-700 hover:text-dark-teal-700 font-bold transition-colors underline underline-offset-4 decoration-2 decoration-deep-space-blue-600/20 hover:decoration-deep-space-blue-600">
                                Login here
                            </Link>
                        </p>
                    </div>

                </div>
            </div>
        </div>
    );
};

export default Register;