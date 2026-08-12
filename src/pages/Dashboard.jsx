import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import axios from 'axios';
import localforage from 'localforage';
import { useAuth } from '../context/AuthContext';
import { toast } from '../hooks/use-toast';
import { FileUp, Upload, Loader2, CheckCircle2, Menu } from 'lucide-react'; 

// Layout Components
import Sidebar from '../components/layout/Sidebar';
import Header from '../components/layout/Header';

// Medical Modules
import PatientProfile from '../components/modules/PatientProfile';
import ClinicalHistory from '../components/modules/ClinicalHistory';
import FractureEvent from '../components/modules/FractureEvent';
import Investigations from '../components/modules/Investigations';
import Outcomes from '../components/modules/Outcomes';

// UI Components
import { Progress } from '../components/ui/progress';
import { Alert, AlertDescription, AlertTitle } from '../components/ui/alert';
import { Button } from '../components/ui/button';
import { Sheet, SheetContent, SheetTrigger } from '../components/ui/sheet';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '../components/ui/alert-dialog';

// --- Production Configuration ---
const API_BASE_URL = process.env.REACT_APP_API_URL || "http://127.0.0.1:8000/api";

// Initialize Offline Storage
localforage.config({
  name: "AstraMedicalPipeline",
  storeName: "offline_patients"
});

const Dashboard = () => {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const { id } = useParams(); 
  
  // UI States
  const [activeModule, setActiveModule] = useState('profile');
  const [maskPII, setMaskPII] = useState(false);
  
  // File Upload & Network States
  const [selectedFile, setSelectedFile] = useState(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isSaving, setIsSaving] = useState(false); 
  const [saveMode, setSaveMode] = useState(null); // 'draft' or 'submit'
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isNetworkDown, setIsNetworkDown] = useState(false);
  const [offlineQueueCount, setOfflineQueueCount] = useState(0);

  // Draft & Success Dialog States
  const [currentDraftId, setCurrentDraftId] = useState(null);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [savedPatientInfo, setSavedPatientInfo] = useState({ id: '', pin: '' });

  const initialPatientState = {
    id: "Pending Save", 
    profile: {
      dateOfVisit: "", visitTimepoint: "", 
      name: "", age: "", sex: "", maritalStatus: "", handedness: "",
      address: "", mobile: "", whatsapp: "", landline: "", email: "", 
      profession: "", education: "", familyType: "" 
    },
    clinicalHistory: { 
      comorbidities: {
        cad: false,
        diabetes: { has: false, duration: "", drugs: "" },
        hypertension: false,
        renalStone: { has: false, surgery: false },
        celiac: false,
        pancreaticDisease: false
      }, 
      habits: {
        smoker: "", alcohol: "", diet: "", dietFrequency: "",
        walkingPace: "", 
        hoursOnActivities: { 
          physicalExercise: "",
          cycling: "",
          walking: "",
          houseworkChildcare: "",
          gardeningDIY: ""
        }
      },
      sunExposure: {
        bodyPart: "", skinColor: "", timeOfDay: ""
      }
    },
    fractureEvent: { 
      classification: "", date: "", location: "", cause: "", fraxScore: "",
      fallDetails: {
        height: "", obstruction: "", lighting: "", floorSurface: ""
      }
    },
    investigations: { 
      biochemistry: {
        calcium: { baseline: '', month3: '', month6: '', month12: '', refRange: '8.5-10.5' },
        vitD: { baseline: '', month3: '', month6: '', month12: '', refRange: '30-100' },
        phosphorus: { baseline: '', month3: '', month6: '', month12: '', refRange: '2.5-4.5' }
      },
      hrpqct: {
        ttvBMD: { baseline: '', month3: '', month6: '', month12: '', refRange: '?' },
        tbN: { baseline: '', month3: '', month6: '', month12: '', refRange: '?' }
      }
    },
    outcomes: { 
      whenStartedWalking: "", 
      walkingStatus: "", 
      followUpOfSurgery: "", 
      secondaryFracture: false, 
      secondaryFractureManagement: "", 
      complicationOfSurgery: "", 
      daysConfinedToBed: "", 
      routineActivityResumed: "", 
      dvtProphylaxisDuration: "", 
      mortality: { 
        occurred: false, date: "", cause: ""
      }
    }
  };

  const [patientData, setPatientData] = useState(initialPatientState);

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    
    checkOfflineQueue();

    if (id && id !== 'new') {
      fetchExistingPatient(id);
    } else {
      setPatientData(initialPatientState);
      setCurrentDraftId(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated, navigate, id, user?.apiKey]);

  const fetchExistingPatient = async (patientId) => {
    try {
      const response = await axios.get(`${API_BASE_URL}/patients/${patientId}`, {
        headers: { "x-api-key": user?.apiKey }
      });
      
      const data = response.data;
      
      setPatientData({
        id: data.patient_id,
        profile: { ...initialPatientState.profile, ...data.patient_profile },
        clinicalHistory: { ...initialPatientState.clinicalHistory, ...data.clinical_history },
        fractureEvent: { ...initialPatientState.fractureEvent, ...data.fracture_event },
        investigations: { ...initialPatientState.investigations, ...data.investigations },
        outcomes: { ...initialPatientState.outcomes, ...data.outcomes }
      });
      
      if (data.status === 'draft') {
        setCurrentDraftId(data.patient_id);
      }
      
    } catch (error) {
      console.error("Failed to load patient", error);
      toast({ title: "Error", description: "Failed to load patient data. They may not exist or you lack permission.", variant: "destructive" });
      navigate('/home');
    }
  };

  const checkOfflineQueue = async () => {
    const keys = await localforage.keys();
    setOfflineQueueCount(keys.length);
  };

  const handleSave = async (type = 'draft') => {
    if (isSaving) return; 

    if (!patientData.profile.name) {
      toast({ title: "Validation Error", description: "Patient Name is required.", variant: "destructive" });
      return;
    }

    setIsSaving(true); 
    setSaveMode(type);

    if (type === 'submit') {
      setIsUploading(true);
      setUploadProgress(0);
    }
    
    setIsNetworkDown(false);

    const centerApiKey = user?.apiKey; 

    if (!centerApiKey) {
      toast({ title: "Authentication Error", description: "Missing Center API Key. Please log in again.", variant: "destructive" });
      setIsSaving(false); 
      setSaveMode(null);
      return;
    }
    
    try {
      const endpoint = type === 'draft' ? '/patients/draft' : '/patients/submit';
      
      // FIX 1: Map the 'submit' action to the 'submitted' status expected by FastAPI's Enum
      const payloadStatus = type === 'submit' ? 'submitted' : 'draft';
      
      const textResponse = await axios.post(`${API_BASE_URL}${endpoint}`, {
        draft_id: currentDraftId,
        status: payloadStatus,
        patient_profile: patientData.profile,
        clinical_history: patientData.clinicalHistory,
        fracture_event: patientData.fractureEvent,
        investigations: patientData.investigations,
        outcomes: patientData.outcomes
      }, {
        headers: { "x-api-key": centerApiKey }
      });

      const { patient_id, education_pin } = textResponse.data;

      if (type === 'submit' && selectedFile) {
        const formData = new FormData();
        formData.append("file", selectedFile);

        await axios.post(`${API_BASE_URL}/patients/${patient_id}/files`, formData, {
          headers: { 
            "x-api-key": centerApiKey,
            "Content-Type": "multipart/form-data" 
          },
          onUploadProgress: (progressEvent) => {
            const percentCompleted = Math.round((progressEvent.loaded * 100) / progressEvent.total);
            setUploadProgress(percentCompleted);
          }
        });
      }

      if (type === 'draft') {
        toast({
          title: "Draft Saved",
          description: "Draft saved successfully. Form cleared for the next patient.",
        });
        
        setPatientData(initialPatientState);
        setSelectedFile(null);
        setCurrentDraftId(null);
        setActiveModule('profile');
        navigate('/patient/new'); 
        window.scrollTo({ top: 0, behavior: 'smooth' }); 
        
      } else {
        setSavedPatientInfo({ id: patient_id, pin: education_pin });
        setShowSuccessModal(true);
      }

    } catch (error) {
      console.error("Upload Failed:", error);
      if (!error.response) {
        setIsNetworkDown(true);
        const queueId = `queued_${Date.now()}`;
        await localforage.setItem(queueId, { payload: patientData, timestamp: new Date().toISOString() });
        checkOfflineQueue();
        toast({ title: "Network Offline - Data Queued", description: "Your text data has been saved to this device.", variant: "destructive" });
      } else {
        // FIX 2: Safely parse FastAPI validation error arrays to prevent React crashes
        let errorMessage = "An error occurred.";
        const detail = error.response.data?.detail;
        
        if (typeof detail === 'string') {
          errorMessage = detail;
        } else if (Array.isArray(detail)) {
          errorMessage = detail.map(err => err.msg).join(", ");
        }
        
        toast({ title: "Server Error", description: errorMessage, variant: "destructive" });
      }
    } finally {
      setIsUploading(false);
      setIsSaving(false); 
      setSaveMode(null);
    }
  };

  const handleStartNextPatient = () => {
    setShowSuccessModal(false);
    setPatientData(initialPatientState);
    setSelectedFile(null);
    setCurrentDraftId(null); 
    setActiveModule('profile');
    navigate('/patient/new');
    window.scrollTo({ top: 0, behavior: 'smooth' }); 
  };

  const handleDelete = () => {
    if (window.confirm('Are you sure you want to clear the current form?')) {
      setPatientData(initialPatientState);
      setSelectedFile(null);
      setCurrentDraftId(null);
      navigate('/patient/new');
    }
  };

  const renderModule = () => {
    const props = { patientData, setPatientData, maskPII };
    switch (activeModule) {
      case 'profile': return <PatientProfile {...props} />;
      case 'clinical': return <ClinicalHistory {...props} />;
      case 'fracture': return <FractureEvent {...props} />;
      case 'investigations': return <Investigations {...props} />;
      case 'outcomes': return <Outcomes {...props} />;
      case 'files': 
        return (
          <div className="bg-white rounded-xl shadow-sm border p-4 md:p-8 space-y-6">
            <div>
              <h2 className="text-xl md:text-2xl font-bold text-slate-800 flex items-center gap-2 mb-2">
                <FileUp className="w-5 h-5 md:w-6 md:h-6 text-teal-600" />
                Radiology & File Upload
              </h2>
              <p className="text-sm md:text-base text-slate-600">Attach DICOM, PDF, or DEXA scans for this patient. The file will be securely transmitted when you click 'Final Submit' on the sidebar.</p>
            </div>
            
            <div className="border-2 border-dashed border-slate-300 rounded-xl p-6 md:p-8 text-center hover:border-teal-500 hover:bg-teal-50 transition-all duration-300">
               <input 
                type="file" 
                id="file-upload"
                onChange={(e) => setSelectedFile(e.target.files[0])} 
                className="hidden"
              />
              <label htmlFor="file-upload" className="cursor-pointer flex flex-col items-center">
                <Upload className="w-10 h-10 md:w-12 md:h-12 text-slate-400 mb-4" />
                <span className="text-sm font-semibold text-teal-700 bg-teal-100 px-4 md:px-6 py-2 md:py-3 rounded-full hover:bg-teal-200 transition-colors shadow-sm break-all">
                  {selectedFile ? selectedFile.name : "Click to Browse for Files"}
                </span>
                <span className="text-xs text-slate-500 mt-4">PDF, DICOM, or Images (Max 500MB)</span>
              </label>
            </div>

            {isUploading && selectedFile && (
              <div className="mt-8 space-y-2 p-4 bg-slate-50 rounded-xl border border-slate-100">
                <div className="flex justify-between text-sm font-medium text-teal-700">
                  <span>Uploading File: {selectedFile.name}...</span>
                  <span>{uploadProgress}%</span>
                </div>
                <Progress value={uploadProgress} className="h-2 bg-slate-200" />
              </div>
            )}
          </div>
        );
      default: return <PatientProfile {...props} />;
    }
  };

  const headerPatient = {
    profile: { name: patientData.profile.name || "New Patient" },
    id: currentDraftId || "Pending Save",
    centreId: user?.id || "Unknown"
  };

  return (
    <div className="flex min-h-screen bg-gradient-to-br from-slate-50 via-white to-teal-50 relative">
      
      {/* 1. FULL SCREEN LOADING OVERLAY - ONLY SHOWS ON FINAL SUBMIT */}
      {isSaving && saveMode === 'submit' && (
        <div className="fixed inset-0 z-50 bg-white/70 backdrop-blur-sm flex flex-col items-center justify-center p-4">
          <div className="bg-white p-6 md:p-8 rounded-2xl shadow-xl flex flex-col items-center max-w-sm w-full text-center border border-slate-100">
            <Loader2 className="w-10 h-10 md:w-12 md:h-12 text-teal-600 animate-spin mb-4" />
            <h3 className="text-lg md:text-xl font-bold text-slate-800">Transmitting Data...</h3>
            <p className="text-xs md:text-sm text-slate-500 mt-2">Please do not close or refresh this window while the record is being saved.</p>
            
            {/* Show progress bar in the overlay if a file is attached */}
            {selectedFile && (
              <div className="w-full mt-6 space-y-2">
                <div className="flex justify-between text-xs font-semibold text-teal-700">
                  <span>Uploading File</span>
                  <span>{uploadProgress}%</span>
                </div>
                <Progress value={uploadProgress} className="h-2 bg-slate-200" />
              </div>
            )}
          </div>
        </div>
      )}

      {/* 2. SUCCESS MODAL */}
      <AlertDialog open={showSuccessModal} onOpenChange={setShowSuccessModal}>
        <AlertDialogContent className="max-w-md w-[95vw] p-4 md:p-6 rounded-2xl">
          <AlertDialogHeader className="flex flex-col items-center text-center space-y-4">
            <div className="w-14 h-14 md:w-16 md:h-16 bg-green-100 rounded-full flex items-center justify-center mt-2">
              <CheckCircle2 className="w-7 h-7 md:w-8 md:h-8 text-green-600" />
            </div>
            <AlertDialogTitle className="text-xl md:text-2xl font-bold">Patient Saved Successfully!</AlertDialogTitle>
            <AlertDialogDescription className="text-sm md:text-base text-slate-600">
              The record and all associated files have been securely transmitted to the database.
              
              <div className="mt-6 bg-slate-50 border border-slate-200 rounded-xl p-4 text-left space-y-3">
                <div>
                  <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Database ID</p>
                  <p className="text-base md:text-lg font-mono font-bold text-slate-800">{savedPatientInfo.id}</p>
                </div>
                <div className="h-px bg-slate-200 w-full" />
                <div>
                  <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Education App PIN</p>
                  <p className="text-base md:text-lg font-mono font-bold text-teal-600">{savedPatientInfo.pin}</p>
                </div>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="mt-4 md:mt-6 sm:justify-center">
            <AlertDialogAction 
              onClick={handleStartNextPatient}
              className="w-full bg-teal-600 hover:bg-teal-700 text-white py-5 md:py-6 text-base md:text-lg rounded-xl"
            >
              Start Next Patient
            </AlertDialogAction>
            <Button 
              variant="outline" 
              onClick={() => navigate('/home')}
              className="w-full mt-2 md:mt-0"
            >
              Return to Dashboard
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* MAIN LAYOUT */}
      
      {/* DESKTOP SIDEBAR (Hidden on mobile/tablet) */}
      <div className="hidden lg:block">
        <Sidebar 
          activeModule={activeModule} 
          setActiveModule={setActiveModule}
          onSave={handleSave}
          onDelete={handleDelete}
          isSaving={isSaving}
        />
      </div>
      
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        
        {/* MOBILE HEADER & HAMBURGER MENU (Hidden on desktop) */}
        <div className="lg:hidden flex items-center justify-between p-4 bg-white border-b border-slate-200 z-10">
          <div className="flex items-center gap-3">
            <Sheet>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="lg:hidden">
                  <Menu className="w-6 h-6 text-slate-700" />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="p-0 w-[280px] sm:w-72 bg-white/95 border-r-0">
                <Sidebar 
                  activeModule={activeModule} 
                  setActiveModule={setActiveModule}
                  onSave={handleSave}
                  onDelete={handleDelete}
                  isSaving={isSaving}
                />
              </SheetContent>
            </Sheet>
            <h1 className="font-bold text-slate-800 text-lg">Astra Medical</h1>
          </div>
        </div>

        {/* Existing Header */}
        <div className="hidden lg:block">
          <Header patient={headerPatient} maskPII={maskPII} setMaskPII={setMaskPII} />
        </div>
        
        {isNetworkDown && (
          <Alert variant="destructive" className="m-4 bg-red-50 border-red-500 max-w-7xl mx-auto">
            <AlertTitle>Server Disconnected</AlertTitle>
            <AlertDescription>
              We cannot reach the secure server. You have {offlineQueueCount} patient(s) safely queued on this device.
            </AlertDescription>
          </Alert>
        )}

        <main className="flex-1 overflow-y-auto">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8">
            {renderModule()}
          </div>
        </main>
      </div>
    </div>
  );
};

export default Dashboard;