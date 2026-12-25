import { useState } from 'react';
// Link is used for navigation between pages. (/login, /register)
// useNavigate is used when you want to navigate programmatically using JavaScript. (/student-dashboard)
import { Link, useNavigate } from 'react-router-dom';
import API from '../api';

const Login = () => {
    const [formData, setFormData] = useState({ email: '', password: '' });
    const [error, setError] = useState('');
    const navigate = useNavigate();  // This creates the navigate function.

    // e means event object. When the user types into an input, the browser generates an event.
    const handleChange = (e) => {
        // ...fromData is a spread operator that copies the existing values first.
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        try {
            const res = await API.post('/auth/login', formData);
            
            // Save state to localStorage
            localStorage.setItem('token', res.data.token);
            localStorage.setItem('role', res.data.user.role);
            localStorage.setItem('name', res.data.user.name);

            // Redirect dynamically based on User Role
            if (res.data.user.role === 'Admin') navigate('/admin-dashboard');
            else if (res.data.user.role === 'Company') navigate('/company-dashboard');
            else navigate('/student-dashboard');
            
        } catch (err) {
            if (err.response) {
                setError(err.response.data?.message || `Login failed (HTTP ${err.response.status}).`);
            } else {
                setError('Unable to reach the server. Make sure the backend is running and this local frontend origin is allowed by CORS.');
            }
        }
    };

    return (
        <div className="min-h-screen grid grid-cols-1 md:grid-cols-12 bg-white antialiased font-sans">
            
            {/* Left Decorative/Branding Panel (Hidden on small mobile viewports) */}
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
                        Your portal to career milestones starts right here.
                    </h1>
                    <p className="text-dark-teal-100 text-lg font-medium leading-relaxed">
                        Connect with top-tier corporate recruitment windows, monitor real-time application process, and lock down your next professional milestone.
                    </p>
                    <div className="hidden grid-cols-3 gap-3 pt-4 lg:grid">
                        {[
                            ['01', 'Explore roles'],
                            ['02', 'Track progress'],
                            ['03', 'Meet employers'],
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
                <div className="relative z-10 w-full max-w-md space-y-8 rounded-3xl border border-white/80 bg-white/80 p-6 shadow-panel backdrop-blur-xl sm:p-9">
                    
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
                            Career portal
                        </p>
                        <h2 className="pt-2 text-3xl font-black text-thistle-950 tracking-tight sm:text-4xl">
                            Welcome Back
                        </h2>
                        <p className="text-lilac-ash-600 font-medium text-sm">
                            Sign in to access your account
                        </p>
                    </div>

                    {/* Dynamic Error Messaging Alert */}
                    {error && (
                        <div className="bg-thistle-50 border border-thistle-200 text-thistle-900 p-4 rounded-2xl flex items-start gap-3 transition-all duration-300 shadow-sm animate-fade-in">
                            <span className="text-lg mt-0.5">⚠️</span>
                            <div className="text-xs font-semibold leading-relaxed">{error}</div>
                        </div>
                    )}

                    {/* Authentication Form Box */}
                    <form onSubmit={handleSubmit} className="space-y-5">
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
                                    className="w-full pl-10 pr-4 py-3 bg-white border border-lilac-ash-200 rounded-xl focus:bg-white text-thistle-950 text-sm font-medium placeholder:text-lilac-ash-500 focus:outline-none focus:ring-4 focus:ring-deep-space-blue-600/15 focus:border-deep-space-blue-500 transition-all duration-200"
                                    placeholder="you@college.edu" 
                                    value={formData.email} 
                                    onChange={handleChange}
                                />
                            </div>
                        </div>

                        <div className="space-y-1.5">
                            <div className="flex justify-between items-center">
                                <label className="block text-xs font-bold uppercase tracking-wider text-thistle-700">
                                    Password
                                </label>
                            </div>
                            <div className="relative">
                                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-lilac-ash-500 text-sm">🔒</span>
                                <input 
                                    type="password" 
                                    name="password" 
                                    required
                                    className="w-full pl-10 pr-4 py-3 bg-white border border-lilac-ash-200 rounded-xl focus:bg-white text-thistle-950 text-sm font-medium placeholder:text-lilac-ash-500 focus:outline-none focus:ring-4 focus:ring-deep-space-blue-600/15 focus:border-deep-space-blue-500 transition-all duration-200"
                                    placeholder="••••••••" 
                                    value={formData.password} 
                                    onChange={handleChange}
                                />
                            </div>
                        </div>

                        <button 
                            type="submit" 
                            className="w-full mt-2 bg-linear-to-r from-deep-space-blue-600 to-dark-teal-600 hover:from-deep-space-blue-700 hover:to-dark-teal-700 text-white font-bold py-3.5 px-4 rounded-xl shadow-lg shadow-deep-space-blue-600/25 hover:shadow-deep-space-blue-600/35 transition-all duration-200 transform active:scale-[0.99] tracking-wide text-sm"
                        >
                            Sign In to Dashboard
                        </button>
                    </form>
                    
                    {/* Alternate Access Routing */}
                    <div className="pt-5 border-t border-lilac-ash-100 text-center">
                        <p className="text-sm text-lilac-ash-600 font-medium">
                            Don't have an account?{" "}
                            <Link to="/register" className="text-deep-space-blue-700 hover:text-dark-teal-700 font-bold transition-colors underline underline-offset-4 decoration-2 decoration-deep-space-blue-600/20 hover:decoration-deep-space-blue-600">
                                Register here
                            </Link>
                        </p>
                    </div>

                </div>
            </div>
        </div>
    );
};

export default Login;