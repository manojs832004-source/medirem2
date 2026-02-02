
import React from 'react';
import { Plus, Clock, ShieldCheck, Sparkles, X, Pill, CheckCircle2, Utensils, Loader2 } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';
import { translations, translateTerm } from '@/lib/translations';
import { callGeminiAPI } from '@/lib/api';
import LoadingSpinner from './LoadingSpinner';
import type { GroupedAlarm } from '@/app/page';

const Dashboard = ({ setActiveTab, groupedMeds, markGroupTaken, loading, currentLang, onAddNew }) => {
  const t = translations[currentLang];
  const [checkingSafety, setCheckingSafety] = React.useState(false);
  const [safetyReport, setSafetyReport] = React.useState(null);
  const { toast } = useToast();

  const allMeds = React.useMemo(() => groupedMeds.flatMap(g => g.meds), [groupedMeds]);

  const checkInteractions = async () => {
    if (allMeds.length < 2) {
      toast({ variant: 'destructive', title: t.interactionAlert });
      return;
    }
    setCheckingSafety(true);
    setSafetyReport(null);
    
    try {
      const medList = allMeds.map(m => m.name).join(', ');
      const prompt = `You are a helpful medical AI. Check for potential drug-drug interactions between the following medications: ${medList}. Respond in simple, clear language in ${translations[currentLang].langName}. If there are no major issues, state that clearly. If there are, summarize the most important one or two in under 50 words. Start with a clear warning if needed. Always end with a disclaimer to consult a doctor.`;
      const result = await callGeminiAPI(prompt);
      setSafetyReport(result);
    } catch (e) { 
        if (e.message === "API_KEY_SERVICE_BLOCKED") {
          toast({ variant: "destructive", title: "AI Service Error", description: t.aiApiBlocked });
        } else {
          toast({ variant: "destructive", title: "Safety Check Failed", description: e.message });
        }
    }
    setCheckingSafety(false);
  };

  const today = new Date().toLocaleDateString(currentLang === 'en' ? 'en-US' : currentLang === 'hi' ? 'hi-IN' : 'ta-IN', { weekday: 'long', month: 'long', day: 'numeric' });
  
  const upcomingGroups = groupedMeds.filter(g => !g.allTaken);
  const upcomingCount = upcomingGroups.length;
  const completedCount = groupedMeds.filter(g => g.allTaken).length;

  return (
    <div className="flex-1 overflow-y-auto bg-gray-50 p-4 lg:p-8 relative">
      <div className="max-w-6xl mx-auto">
        <div className="bg-white p-6 lg:p-8 rounded-3xl shadow-sm border border-gray-100 mb-8 flex flex-col md:flex-row justify-between items-center gap-4">
          <div>
            <h2 className="text-3xl font-bold text-gray-800">{t.hello}</h2>
            <p className="text-gray-500 mt-1">{today}</p>
          </div>
          
          <div className="flex gap-4 w-full md:w-auto">
            <div className="flex-1 md:w-32 bg-teal-600 text-white p-4 rounded-2xl shadow-lg shadow-teal-100 text-center">
              <p className="text-teal-100 text-xs uppercase font-bold mb-1">{t.upcoming}</p>
              <p className="text-3xl font-bold">{upcomingCount}</p>
            </div>
            <div className="flex-1 md:w-32 bg-white border border-gray-200 p-4 rounded-2xl shadow-sm text-center">
              <p className="text-gray-400 text-xs uppercase font-bold mb-1">{t.completed}</p>
              <p className="text-3xl font-bold text-gray-800">{completedCount}</p>
            </div>
          </div>
        </div>

        <div className="flex justify-between items-center mb-6">
          <h3 className="font-bold text-gray-800 text-xl flex items-center gap-2">
            <Clock className="text-teal-600" size={24} />
            {t.todaySchedule}
          </h3>
          {allMeds.length > 1 && (
             <button 
               onClick={checkInteractions}
               className="text-sm font-medium flex items-center gap-2 text-indigo-600 bg-indigo-50 px-4 py-2 rounded-full hover:bg-indigo-100 transition-colors"
             >
               <ShieldCheck size={18} />
               {t.safetyCheck}
             </button>
          )}
        </div>

        {checkingSafety && (
          <div className="mb-6 p-4 bg-indigo-50 rounded-2xl flex items-center gap-3 text-indigo-700 animate-pulse border border-indigo-100">
            <Loader2 className="animate-spin" size={20} />
            <span className="font-medium">{t.interactionPrompt}</span>
          </div>
        )}
        {safetyReport && !checkingSafety && (
           <div className="mb-6 p-6 bg-white border border-indigo-100 rounded-2xl shadow-sm relative animate-in fade-in slide-in-from-top-2 flex gap-4">
             <div className="bg-indigo-100 p-3 rounded-full h-fit">
                <Sparkles className="text-indigo-600" size={24} />
             </div>
             <div className="flex-1">
               <h4 className="font-bold text-gray-800 text-lg mb-1">{t.safetyReport}</h4>
               <p className="text-gray-600 leading-relaxed">{safetyReport}</p>
             </div>
             <button onClick={() => setSafetyReport(null)} className="text-gray-400 hover:text-gray-600 h-fit">
               <X size={20} /> 
             </button>
           </div>
        )}

        {loading ? <LoadingSpinner /> : (
          <div className="space-y-6 pb-24">
            {groupedMeds.length === 0 ? (
              <div className="col-span-full text-center p-12 bg-white rounded-3xl border-2 border-dashed border-gray-200">
                <div className="bg-gray-50 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Pill className="text-gray-300" size={32} />
                </div>
                <p className="text-gray-500 text-lg mb-4">{t.noMeds}</p>
                <div className="flex justify-center gap-4">
                  <button 
                    onClick={() => setActiveTab('scan')} 
                    className="bg-teal-600 text-white px-6 py-3 rounded-xl font-semibold hover:bg-teal-700 transition-colors"
                  >
                    {t.scanPrompt}
                  </button>
                  <button 
                    onClick={onAddNew} 
                    className="bg-white text-teal-600 border border-teal-200 px-6 py-3 rounded-xl font-semibold hover:bg-teal-50 transition-colors"
                  >
                    <Plus className="inline -ml-1 mr-2 h-5 w-5" />
                    {t.addNew}
                  </button>
                </div>
              </div>
            ) : (
              upcomingGroups.map((group) => (
                <div key={group.time} className={`p-5 rounded-2xl transition-all border ${group.allTaken ? 'bg-gray-50 border-gray-100 opacity-70' : 'bg-white border-gray-100 shadow-sm hover:shadow-md'}`}>
                  <div className="flex items-start justify-between mb-4">
                     <div className="flex items-center gap-2 text-gray-600 bg-gray-50 px-3 py-1 rounded-lg">
                      <Clock size={16} />
                      <span className="font-mono font-bold text-lg">{group.time}</span>
                    </div>
                    <button 
                      onClick={() => !group.allTaken && markGroupTaken(group.meds.map(m => m.id))}
                      disabled={group.allTaken}
                      className={`p-2 rounded-full transition-colors ${group.allTaken ? 'text-green-500 bg-green-50' : 'text-gray-300 hover:text-teal-500 hover:bg-teal-50'}`}
                    >
                      <CheckCircle2 size={28} fill={group.allTaken ? "currentColor" : "none"} />
                    </button>
                  </div>
                  
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 mt-4">
                    {group.meds.map(med => (
                      <div key={med.id} className="bg-gray-50/50 p-3 rounded-lg border border-gray-100 flex items-center gap-3">
                          <div className={`w-12 h-12 rounded-xl flex items-center justify-center overflow-hidden shrink-0 ${med.taken ? 'bg-gray-200' : 'bg-teal-50'}`}>
                            {med.medImage ? (
                                <img src={med.medImage} alt="Med" className="w-full h-full object-cover" />
                            ) : (
                                <Pill className={med.taken ? 'text-gray-400' : 'text-teal-600'} size={24} />
                            )}
                          </div>
                          <div>
                            <p className="font-bold text-gray-800 text-md leading-tight">{med.name}</p>
                            <p className="text-sm text-gray-500">{med.dosage}</p>
                             {med.instruction && (
                              <div className="flex items-center gap-1 text-orange-600 text-xs font-medium mt-1">
                                <Utensils size={12} />
                                {translateTerm(med.instruction, currentLang)}
                              </div>
                            )}
                          </div>
                      </div>
                    ))}
                  </div>

                </div>
              ))
            )}
            {upcomingGroups.length === 0 && groupedMeds.length > 0 && (
                 <div className="col-span-full text-center p-12 bg-white rounded-3xl border-2 border-dashed border-gray-200">
                    <div className="bg-green-50 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                        <CheckCircle2 className="text-green-500" size={32} />
                    </div>
                    <p className="text-gray-600 text-lg font-semibold mb-2">All Done for Today!</p>
                    <p className="text-gray-500 text-sm">You've taken all your medications for today. Great job!</p>
                </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default Dashboard;
