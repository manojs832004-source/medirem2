
'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { 
  Activity, 
  Camera, 
  Home, 
  User,
  Bell,
  LogOut,
  Plus
} from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';
import { translations } from '@/lib/translations';
import Dashboard from '@/components/app/Dashboard';
import SymptomChecker from '@/components/app/SymptomChecker';
import PrescriptionScanner from '@/components/app/PrescriptionScanner';
import LanguageSelector from '@/components/app/LanguageSelector';
import { useUser, useFirestore, useMemoFirebase, useStorage, FirestorePermissionError, errorEmitter } from '@/firebase';
import { useRouter } from 'next/navigation';
import { collection, doc, setDoc, updateDoc, writeBatch, query } from 'firebase/firestore';
import { useCollection, WithId } from '@/firebase/firestore/use-collection';
import { useDoc } from '@/firebase/firestore/use-doc';
import { signOut } from 'firebase/auth';
import { useAuth } from '@/firebase/provider';
import { v4 as uuidv4 } from 'uuid';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import Link from 'next/link';
import ManualEntryModal, { MedicationData } from '@/components/app/ManualEntryModal';
import { getDownloadURL, ref, uploadString } from 'firebase/storage';

// Define the shape of a medication object
export interface Medication {
  id: string;
  userId: string;
  name: string;
  dosage: string;
  instruction: string;
  time: string;
  type: string;
  alarmMessage: string;
  taken: boolean;
  medImage: string | null;
  alarmAudioUrl?: string | null;
  createdAt: string;
}

export interface UserProfile {
  id: string;
  username: string;
  email: string;
  preferredLanguage: string;
}

export interface GroupedAlarm {
  time: string;
  meds: WithId<Medication>[];
  allTaken: boolean;
}

const AlarmDialog = ({ alarm, onTake, onSnooze, language }) => {
  const t = translations[language];
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const { toast } = useToast();
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);

  useEffect(() => {
    const playSound = () => {
      const primaryMed = alarm.meds[0];
      if (!primaryMed) return;

      if (primaryMed.alarmAudioUrl) {
        if (!audioRef.current) {
          audioRef.current = new Audio(primaryMed.alarmAudioUrl);
        } else {
          audioRef.current.src = primaryMed.alarmAudioUrl;
        }
        audioRef.current.loop = true;
        audioRef.current.play().catch(e => console.error("Audio play failed:", e));
      } else {
        if (!('speechSynthesis' in window)) {
          console.warn("Speech synthesis not supported.");
          return;
        }

        const speak = () => {
          window.speechSynthesis.cancel();
          const textToSpeak = primaryMed.alarmMessage || `${t.alarmSubtitle} ${primaryMed.name}`;
          
          if (!utteranceRef.current) {
             utteranceRef.current = new SpeechSynthesisUtterance(textToSpeak);
             utteranceRef.current.lang = language === 'hi' ? 'hi-IN' : language === 'ta' ? 'ta-IN' : 'en-US';
             utteranceRef.current.onend = () => {
                // Check if component is still mounted and alarm is active before repeating
                if (utteranceRef.current) {
                     window.speechSynthesis.speak(utteranceRef.current);
                }
             };
             utteranceRef.current.onerror = (event) => {
                toast({
                  variant: "destructive",
                  title: "Speech Error",
                  description: `Could not speak. Error: ${event.error}`,
                });
              };
          }
          
          window.speechSynthesis.speak(utteranceRef.current);
        };
        
        const voices = window.speechSynthesis.getVoices();
        if (voices.length > 0) {
          speak();
        } else {
          window.speechSynthesis.onvoiceschanged = speak;
        }
      }
    };

    playSound();

    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.src = '';
      }
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
        window.speechSynthesis.onvoiceschanged = null;
        utteranceRef.current = null;
      }
    };
  }, [alarm, language, t.alarmSubtitle, t.alarmTitle, toast]);

  const handleTake = () => {
    if (onTake) onTake(alarm.meds.map(m => m.id));
  };

  const handleSnooze = () => {
    if (onSnooze) onSnooze();
  };

  return (
    <div className="fixed inset-0 z-[999] bg-black/80 flex items-center justify-center p-6 backdrop-blur-sm animate-in fade-in duration-300">
      <div className="bg-card w-full max-w-sm rounded-3xl p-8 text-center shadow-2xl border-4 border-primary relative overflow-hidden">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64 bg-primary/20 rounded-full opacity-50 animate-pulse"></div>
        <div className="relative z-10">
          <div className="mx-auto bg-primary w-20 h-20 rounded-full flex items-center justify-center mb-4 shadow-lg animate-bounce">
            <Bell size={40} className="text-primary-foreground" />
          </div>
          <h2 className="text-2xl font-bold text-foreground mb-1">{t.alarmTitle}</h2>
          <p className="text-muted-foreground mb-6">{t.alarmSubtitle} at {alarm.time}</p>
          
          <div className="bg-background/50 p-4 rounded-2xl border border-border mb-6 space-y-3 max-h-60 overflow-y-auto">
            {alarm.meds.map(med => (
              <div key={med.id} className="flex items-center gap-3 text-left p-2 bg-card rounded-lg">
                {med.medImage && <img src={med.medImage} alt={med.name} className="w-12 h-12 rounded-md object-cover border-2 border-primary/20" />}
                <div>
                  <p className="text-md font-bold text-primary-foreground">{med.name}</p>
                  <p className="text-xs text-muted-foreground">{med.dosage} • {med.instruction}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="space-y-3">
            <button onClick={handleTake} className="w-full py-3 bg-accent text-accent-foreground font-bold rounded-xl shadow-lg hover:bg-accent/90 transition-all">{t.takeNow} ({alarm.meds.length})</button>
            <button onClick={handleSnooze} className="w-full py-3 text-muted-foreground font-medium hover:text-foreground">{t.snooze}</button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default function App() {
  const [activeTab, setActiveTab] = useState('home');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [activeAlarm, setActiveAlarm] = useState<GroupedAlarm | null>(null);
  const [language, setLanguage] = useState('en');
  
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const { toast } = useToast();
  const router = useRouter();
  const { user, isUserLoading } = useUser();
  const firestore = useFirestore();
  const storage = useStorage();
  const auth = useAuth();
  
  // Redirect to login if not authenticated
  useEffect(() => {
    if (!isUserLoading && !user) {
      router.push('/login');
    }
  }, [user, isUserLoading, router]);
  
  const userProfileRef = useMemoFirebase(() => {
    if (firestore && user) {
      return doc(firestore, 'users', user.uid);
    }
    return null;
  }, [firestore, user]);
  
  const { data: userProfile } = useDoc<UserProfile>(userProfileRef);

  useEffect(() => {
    if (userProfile?.preferredLanguage) {
      setLanguage(userProfile.preferredLanguage);
    }
  }, [userProfile]);

  const handleSetLanguage = async (lang: string) => {
    setLanguage(lang);
    if (userProfileRef) {
      try {
        await setDoc(userProfileRef, { preferredLanguage: lang }, { merge: true });
      } catch (error) {
        const contextualError = new FirestorePermissionError({
            operation: 'update',
            path: userProfileRef.path,
            requestResourceData: { preferredLanguage: lang }
        });
        errorEmitter.emit('permission-error', contextualError);

        console.error("Failed to save language preference:", error);
        toast({
            variant: "destructive",
            title: "Could not save language",
            description: "Your language preference could not be saved to your profile.",
        });
      }
    }
  };

  // Firestore collection reference for the user's medications
  const medsCollectionRef = useMemoFirebase(() => {
    if (firestore && user) {
      return collection(firestore, 'users', user.uid, 'medications');
    }
    return null;
  }, [firestore, user]);
  
  const medsQuery = useMemoFirebase(() => {
    if (medsCollectionRef) {
      return query(medsCollectionRef);
    }
    return null;
  }, [medsCollectionRef]);


  const { data: meds, isLoading: medsLoading } = useCollection<Medication>(medsQuery);
  
  const handleAddMedication = async (medData: MedicationData, audioDataUri: string | null): Promise<void> => {
    if (!user || !firestore || !storage) {
        toast({ variant: "destructive", title: "Error", description: "User not logged in or services unavailable." });
        throw new Error("User, Firestore, or Storage not available.");
    }

    const medId = uuidv4();
    const docRef = doc(firestore, 'users', user.uid, 'medications', medId);

    const newMedDoc: Medication = {
        id: medId,
        userId: user.uid,
        name: medData.name,
        dosage: medData.dosage,
        instruction: medData.instruction,
        time: medData.time,
        type: medData.type,
        alarmMessage: medData.alarmMessage || `Time to take your ${medData.name}`,
        taken: false,
        medImage: null,
        alarmAudioUrl: null,
        createdAt: new Date().toISOString(),
    };
    
    // Set the document immediately for a fast UI response
    await setDoc(docRef, newMedDoc);
    toast({ title: "Alarm Saved!", description: `${medData.name} has been scheduled.` });

    // Handle audio upload in the background, without blocking the UI
    if (audioDataUri) {
      const storageRef = ref(storage, `users/${user.uid}/alarms/${medId}.wav`);
      uploadString(storageRef, audioDataUri, 'data_url').then(snapshot => {
        return getDownloadURL(snapshot.ref);
      }).then(downloadURL => {
        // Update the document with the audio URL
        return updateDoc(docRef, { alarmAudioUrl: downloadURL });
      }).catch(error => {
        console.error("Audio upload failed:", error);
        toast({
            variant: "destructive",
            title: "Audio Upload Failed",
            description: "The alarm was saved, but the custom audio could not be uploaded.",
        });
      });
    }
  };
  
  const handleSaveScannedAlarms = async (scannedMeds: any[]) => {
    if (!scannedMeds || !user || !firestore) return;
    
    const batch = writeBatch(firestore);
    for (const med of scannedMeds) {
      for (const time of med.times) {
        const medId = uuidv4();
        const medRef = doc(firestore, 'users', user.uid, 'medications', medId);
        
        const newMed: Medication = {
          id: medId,
          userId: user.uid,
          name: med.name, 
          dosage: med.dosage, 
          instruction: med.instruction || '', 
          time: time, 
          taken: false, 
          type: med.type || 'Tablet',
          medImage: null,
          alarmMessage: `Time to take your ${med.name}`,
          createdAt: new Date().toISOString(),
          alarmAudioUrl: null,
        };
        batch.set(medRef, newMed);
      }
    }

    try {
        await batch.commit();
        toast({ title: "Alarms saved from prescription!" });
    } catch(e) {
        console.error("Error saving scanned alarms:", e);
        toast({
            variant: "destructive",
            title: "Could Not Save Alarms",
            description: "There was a problem saving the alarms from the prescription.",
        });
    }
  };

  const stopAlarmSound = () => {
    if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.src = '';
    }
    if (window.speechSynthesis && window.speechSynthesis.speaking) {
        window.speechSynthesis.cancel();
    }
  };

  const markGroupTaken = async (medIds: string[]) => {
      if (!user || !firestore) return;
      stopAlarmSound();
      
      const batch = writeBatch(firestore);
      medIds.forEach(medId => {
          const medRef = doc(firestore, 'users', user.uid, 'medications', medId);
          batch.update(medRef, { taken: true });
      });
      
      try {
        await batch.commit();
      } catch (e) {
        console.error("Failed to mark group as taken", e);
        toast({
            variant: "destructive",
            title: "Update Failed",
            description: "Could not update medication status.",
        });
      }
      
      setActiveAlarm(null);
  };


  const snoozeAlarm = () => {
    stopAlarmSound();
    setActiveAlarm(null);
  };

  const groupedMeds = useMemo(() => {
    if (!meds) return [];
    const groups: { [time: string]: WithId<Medication>[] } = {};
    
    const validMeds = meds.filter(med => med && med.time);

    for (const med of validMeds) {
      if (!groups[med.time]) {
        groups[med.time] = [];
      }
      groups[med.time].push(med);
    }
    
    const sortedGroups: GroupedAlarm[] = Object.entries(groups)
      .map(([time, medList]) => ({
        time,
        meds: medList,
        allTaken: medList.every(m => m.taken),
      }))
      .sort((a, b) => a.time.localeCompare(b.time));
      
    return sortedGroups;
  }, [meds]);
  
  const activeAlarmRef = useRef(activeAlarm);
  useEffect(() => {
    activeAlarmRef.current = activeAlarm;
  }, [activeAlarm]);

  const groupedMedsRef = useRef(groupedMeds);
  useEffect(() => {
    groupedMedsRef.current = groupedMeds;
  }, [groupedMeds]);

  useEffect(() => {
    const checkAlarms = () => {
      if (activeAlarmRef.current) return;

      const now = new Date();
      const currentTime = now.toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit' });
      
      const dueGroup = groupedMedsRef.current.find(group => group.time === currentTime && !group.allTaken);

      if (dueGroup) {
        setActiveAlarm(dueGroup);
      }
    };
    
    const interval = setInterval(checkAlarms, 5000);
    return () => clearInterval(interval);
  }, []); 


  if (isUserLoading || !user) {
    return (
      <div className="h-screen w-full flex items-center justify-center bg-background">
        <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-primary"></div>
      </div>
    );
  }

  const t = translations[language];

  return (
    <div className="h-screen w-full bg-background flex flex-col font-body overflow-hidden">
      {activeAlarm && (
        <AlarmDialog 
            alarm={activeAlarm}
            onTake={markGroupTaken}
            onSnooze={snoozeAlarm}
            language={language}
        />
      )}

      <ManualEntryModal 
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSave={handleAddMedication}
        onSaveComplete={() => setActiveTab('home')}
        currentLang={language}
      />


      <header className="bg-card border-b border-border px-8 py-4 hidden md:flex justify-between items-center shadow-sm z-50">
        <div className="flex items-center gap-3">
          <div className="bg-primary p-2 rounded-lg">
            <Activity className="text-primary-foreground" size={24} />
          </div>
          <h1 className="text-xl font-headline font-bold text-foreground tracking-tight">{t.appTitle}</h1>
        </div>
        <nav className="flex gap-2 bg-background p-1.5 rounded-xl">
          <button onClick={() => setActiveTab('home')} className={`px-6 py-2 rounded-lg text-sm font-semibold transition-all ${activeTab === 'home' ? 'bg-card text-accent-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'}`}>{t.home}</button>
          <button onClick={() => setActiveTab('scan')} className={`px-6 py-2 rounded-lg text-sm font-semibold transition-all ${activeTab === 'scan' ? 'bg-card text-accent-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'}`}>{t.scan}</button>
          <button onClick={() => setActiveTab('symptoms')} className={`px-6 py-2 rounded-lg text-sm font-semibold transition-all ${activeTab === 'symptoms' ? 'bg-card text-accent-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'}`}>{t.symptoms}</button>
        </nav>
        <div className="flex items-center gap-4">
          <button
              onClick={() => setIsModalOpen(true)}
              className="bg-accent text-accent-foreground font-semibold px-4 py-2 rounded-lg hover:bg-accent/90 transition-colors flex items-center gap-2"
          >
              <Plus size={18} /> {t.addNew}
          </button>
          <LanguageSelector currentLang={language} setLanguage={handleSetLanguage} isDark={false} />
          <div className="h-8 w-px bg-border"></div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button className="bg-primary/50 p-2 rounded-full text-primary-foreground"><User size={20} /></button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="w-56 mr-4">
              <DropdownMenuLabel>{user.email}</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <Link href="/profile">
                <DropdownMenuItem>
                    <User className="mr-2 h-4 w-4" />
                    <span>Profile</span>
                </DropdownMenuItem>
              </Link>
              <DropdownMenuItem onClick={() => signOut(auth)}>
                <LogOut className="mr-2 h-4 w-4" />
                <span>Log out</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </header>

      <main className="flex-1 overflow-hidden relative flex flex-col">
        {activeTab === 'home' && (
           <Dashboard 
             groupedMeds={groupedMeds.filter(g => !g.allTaken)} 
             markGroupTaken={markGroupTaken}
             loading={medsLoading} 
             currentLang={language}
             onAddNew={() => setIsModalOpen(true)}
           />
        )}
        {activeTab === 'symptoms' && <SymptomChecker currentLang={language} />}
        {activeTab === 'scan' && <PrescriptionScanner setActiveTab={setActiveTab} currentLang={language} onSaveAlarms={handleSaveScannedAlarms} />}
      </main>

      <div className="md:hidden bg-card border-t border-border px-4 py-3 flex justify-around items-center safe-area-bottom z-50">
        <button onClick={() => setActiveTab('home')} className={`flex flex-col items-center space-y-1 ${activeTab === 'home' ? 'text-accent' : 'text-muted-foreground'}`}>
          <Home size={24} fill={activeTab === 'home' ? "currentColor" : "none"} />
          <span className="text-[10px] font-medium">{t.home}</span>
        </button>
        <button onClick={() => setActiveTab('scan')} className="mb-8 bg-gradient-to-r from-accent to-blue-500 text-white p-4 rounded-full shadow-xl shadow-blue-200 transform transition-transform active:scale-95 border-4 border-background">
          <Camera size={28} />
        </button>
        <button onClick={() => setActiveTab('symptoms')} className={`flex flex-col items-center space-y-1 ${activeTab === 'symptoms' ? 'text-accent' : 'text-muted-foreground'}`}>
          <Activity size={24} fill={activeTab === 'symptoms' ? "currentColor" : "none"} />
          <span className="text-[10px] font-medium">{t.symptoms}</span>
        </button>
        <div className="flex flex-col items-center space-y-1 text-muted-foreground">
          <LanguageSelector currentLang={language} setLanguage={handleSetLanguage} isDark={false} />
           <span className="text-[10px] font-medium">Language</span>
        </div>
      </div>
    </div>
  );
}

    