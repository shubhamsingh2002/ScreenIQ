"use client";

import { useAuth } from "@/context/AuthContext";

export default function Navbar() {
  const { token, logout } = useAuth();

  return (
    <nav className="sticky top-0 z-50 glass-panel border-b border-white/40 shadow-sm px-6 py-4 mb-8">
      <div className="max-w-7xl mx-auto flex justify-between items-center">
        <div className="text-2xl font-extrabold tracking-tight">
          <span className="text-gradient">Screen</span>
          <span className="text-slate-800">IQ</span>
        </div>
        <div className="flex items-center space-x-6 text-sm font-medium text-slate-600">
          {token && (
            <button 
              onClick={logout} 
              className="bg-red-50 text-red-600 px-4 py-1.5 rounded-full hover:bg-red-100 transition-colors font-semibold"
            >
              Logout
            </button>
          )}
        </div>
      </div>
    </nav>
  );
}
