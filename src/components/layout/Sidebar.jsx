import React from 'react';
import { User, Stethoscope, Activity, FlaskConical, TrendingUp, LogOut, Save, Trash2, FileUp, Loader2, Upload, Home } from 'lucide-react'; // Added 'Home' icon
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

const Sidebar = ({ activeModule, setActiveModule, onSave, onDelete, isSaving }) => { 
  const navigate = useNavigate();
  const { logout } = useAuth();

  const modules = [
    { id: 'profile', label: 'Patient Profile', icon: User },
    { id: 'clinical', label: 'Clinical History', icon: Stethoscope },
    { id: 'fracture', label: 'Fracture Event', icon: Activity },
    { id: 'investigations', label: 'Investigations', icon: FlaskConical },
    { id: 'outcomes', label: 'Outcomes', icon: TrendingUp },
    { id: 'files', label: 'Radiology & Files', icon: FileUp },
  ];

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <aside className="w-full lg:w-72 bg-white/80 backdrop-blur-md border-r border-slate-200/50 shadow-lg h-full lg:h-screen lg:sticky lg:top-0 flex flex-col">
      
      {/* MODIFIED: Top logo section is now clickable to return home */}
      <div 
        className="p-6 border-b border-slate-200/50 hidden lg:block cursor-pointer hover:bg-slate-50 transition-colors"
        onClick={() => !isSaving && navigate('/home')}
      >
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-gradient-to-br from-teal-500 to-teal-600 rounded-xl flex items-center justify-center shadow-md">
            <Activity className="w-5 h-5 text-white" />
          </div>
          <div>
            <h2 className="font-bold text-slate-800 text-lg">Patient Data Upload</h2>
            <p className="text-xs text-teal-600 font-medium">← Return to Dashboard</p>
          </div>
        </div>
      </div>

      <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
        {modules.map((module) => {
          const Icon = module.icon;
          const isActive = activeModule === module.id;
          return (
            <button
              key={module.id}
              onClick={() => setActiveModule(module.id)}
              className={`w-full flex items-center gap-3 px-4 py-3.5 rounded-xl transition-all duration-300 ${
                isActive
                  ? 'bg-gradient-to-r from-teal-500 to-teal-600 text-white shadow-lg shadow-teal-200'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-teal-600'
              }`}
            >
              <Icon className={`w-5 h-5 ${isActive ? 'text-white' : 'text-slate-500'}`} />
              <span className="font-medium text-sm">{module.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="p-4 border-t border-slate-200/50 space-y-2">
        
        {/* NEW: Dedicated Return to Dashboard Button */}
        <button
          onClick={() => navigate('/home')}
          disabled={isSaving}
          className={`w-full flex items-center gap-3 px-4 py-3.5 rounded-xl transition-all duration-300 mb-4 ${
            isSaving 
              ? 'text-slate-400 cursor-not-allowed opacity-70' 
              : 'text-teal-700 bg-teal-50 hover:bg-teal-100 border border-teal-100 shadow-sm'
          }`}
        >
          <Home className="w-5 h-5" />
          <span className="font-medium text-sm">Return to Dashboard</span>
        </button>

        {/* 1. SAVE AS DRAFT BUTTON */}
        <button
          onClick={() => onSave('draft')}
          disabled={isSaving}
          className={`w-full flex items-center gap-3 px-4 py-3.5 rounded-xl transition-all duration-300 ${
            isSaving 
              ? 'bg-slate-50 text-slate-400 cursor-not-allowed opacity-70' 
              : 'text-slate-600 hover:bg-slate-100 hover:text-slate-800 border border-slate-200'
          }`}
        >
          {isSaving ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}
          <span className="font-medium text-sm">Save as Draft</span>
        </button>

        {/* 2. FINAL SUBMIT BUTTON */}
        <button
          onClick={() => onSave('submit')}
          disabled={isSaving}
          className={`w-full flex items-center gap-3 px-4 py-3.5 rounded-xl transition-all duration-300 ${
            isSaving 
              ? 'bg-teal-50 text-teal-400 cursor-not-allowed opacity-70' 
              : 'bg-teal-500 hover:bg-teal-600 text-white shadow-md'
          }`}
        >
          {isSaving ? <Loader2 className="w-5 h-5 animate-spin" /> : <Upload className="w-5 h-5" />}
          <span className="font-medium text-sm">Final Submit</span>
        </button>
        
        {/* CLEAR FORM BUTTON */}
        <button
          onClick={onDelete}
          disabled={isSaving}
          className={`w-full flex items-center gap-3 px-4 py-3.5 rounded-xl transition-all duration-300 mt-4 ${
            isSaving 
              ? 'text-slate-400 cursor-not-allowed' 
              : 'text-slate-600 hover:bg-red-50 hover:text-red-600'
          }`}
        >
          <Trash2 className="w-5 h-5" />
          <span className="font-medium text-sm">Clear Form Data</span>
        </button>
        
        {/* LOGOUT BUTTON */}
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-4 py-3.5 rounded-xl text-slate-600 hover:bg-slate-100 hover:text-slate-800 transition-all duration-300"
        >
          <LogOut className="w-5 h-5" />
          <span className="font-medium text-sm">Logout</span>
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;