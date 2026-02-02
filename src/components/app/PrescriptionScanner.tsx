
import React from 'react';
import { ScanLine, FileText, CheckCircle2, Check, X, Loader2, Clock, Upload, Camera } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';
import { translations } from '@/lib/translations';
import { processPrescriptionImage } from '@/ai/flows/diagnose-symptoms-flow';

const PrescriptionScanner = ({ setActiveTab, currentLang, onSaveAlarms }) => {
  const t = translations[currentLang];
  const [image, setImage] = React.useState(null);
  const [analyzing, setAnalyzing] = React.useState(false);
  const [scannedMeds, setScannedMeds] = React.useState(null);
  const fileInputRef = React.useRef(null);
  const medImageInputRef = React.useRef(null);
  const [medToUpdate, setMedToUpdate] = React.useState(null);
  const { toast } = useToast();

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => setImage(reader.result);
      reader.readAsDataURL(file);
    }
  };

  const handleMedImageChange = (e) => {
    const file = e.target.files[0];
    if (file && medToUpdate !== null) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const newScannedMeds = scannedMeds.map((med, index) => {
          if (index === medToUpdate) {
            return { ...med, medImage: reader.result };
          }
          return med;
        });
        setScannedMeds(newScannedMeds);
        setMedToUpdate(null);
      };
      reader.readAsDataURL(file);
    }
  };


  const triggerMedImageUpload = (index) => {
    setMedToUpdate(index);
    medImageInputRef.current.click();
  };

  const processPrescription = async () => {
    if (!image) return;
    setAnalyzing(true);
    setScannedMeds(null);
    try {
      const base64Data = image.split(',')[1];
      const prompt = `You are an expert at reading doctor's prescriptions, including difficult handwriting. Your primary goal is to extract medication details with the highest possible accuracy.
      Analyze the provided image of a prescription.
      Extract all medications listed. For each medication, determine the following:
      1.  **name**: The full name of the medication. Do your best to decipher any handwriting. If it is absolutely illegible, and only as a last resort, return "Unclear".
      2.  **dosage**: The strength (e.g., "500 mg", "10 ml"). If not specified or illegible, use "Unclear".
      3.  **instruction**: When to take it relative to meals (e.g., "After Food", "Before Food", "Empty Stomach"). If not clear, default to "Not specified".
      4.  **times**: Convert the prescribed frequency into an array of specific 24-hour format times (HH:MM). This is critical.
          - Morning (OD, 1-0-0) = ["09:00"]
          - Afternoon (1) = ["14:00"]
          - Evening/Night (HS, 0-0-1) = ["21:00"]
          - Twice a day (BD, 1-0-1) = ["09:00", "21:00"]
          - Thrice a day (TDS, 1-1-1) = ["09:00", "14:00", "21:00"]
          - Every 8 hours = ["08:00", "16:00", "24:00"]
          - If no frequency is given, assume once a day and default to ["09:00"].
          - For "SOS" or "as needed", return an empty array [].
      
      Return the data ONLY as a valid JSON array of objects. Do not include any other text, markdown, explanations, or apologies. Your entire output should be the JSON array itself. For example:
      [
        {"name": "Paracetamol", "dosage": "500mg", "instruction": "After Food", "times": ["09:00", "21:00"]},
        {"name": "Amoxicillin", "dosage": "250mg", "instruction": "After Food", "times": ["08:00", "16:00", "24:00"]}
      ]`;
      
      const resultText = await processPrescriptionImage({ prompt, imageBase64: base64Data });
      
      const cleanedText = resultText.replace(/```json/g, '').replace(/```/g, '').trim();
      const medications = JSON.parse(cleanedText);

      if (medications && Array.isArray(medications)) {
        setScannedMeds(medications.map(med => ({...med, medImage: null})));
      } else {
        throw new Error("AI response did not contain valid medication data.");
      }
    } catch (error) {
      console.error("Scan failed", error);
      if (error.message?.includes("API_KEY_SERVICE_BLOCKED")) {
          toast({ variant: "destructive", title: "AI Service Error", description: t.aiApiBlocked });
      } else {
          toast({ variant: 'destructive', title: t.scanFail, description: error.message });
      }
    } finally {
        setAnalyzing(false);
    }
  };

  const confirmAlarms = async () => {
    if (!scannedMeds) return;
    setAnalyzing(true);
    try {
      await onSaveAlarms(scannedMeds);
      toast({ title: t.scanSuccess });
      setScannedMeds(null); 
      setImage(null); 
      setAnalyzing(false); 
      setActiveTab('home');
    } catch (e) { 
        toast({ variant: 'destructive', title: "Failed to save alarms", description: e.message });
        setAnalyzing(false); 
    }
  };
  
  if (scannedMeds) {
    return (
      <div className="flex-1 bg-gray-50 h-full overflow-y-auto p-4 lg:p-8">
        <input type="file" accept="image/*" className="hidden" ref={medImageInputRef} onChange={handleMedImageChange} />
        <div className="max-w-7xl mx-auto h-full flex flex-col lg:flex-row gap-8 pb-32">
          <div className="lg:w-1/3 bg-white rounded-3xl shadow-sm border border-gray-200 p-4 h-fit sticky top-8">
            <h3 className="font-bold text-gray-700 mb-4 flex items-center gap-2"><FileText size={20} /> Original Prescription</h3>
            <img src={image} alt="Original" className="w-full rounded-xl border border-gray-100" />
            <button onClick={() => { setScannedMeds(null); setImage(null); }} className="w-full mt-4 py-3 text-gray-500 font-semibold hover:text-gray-800 transition-colors flex items-center justify-center gap-2"><X size={20} /> {t.retry}</button>
          </div>
          <div className="lg:w-2/3">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-2"><CheckCircle2 className="text-teal-600" /> {t.verifyTitle}</h2>
              <button onClick={confirmAlarms} disabled={analyzing} className="bg-teal-600 hover:bg-teal-700 text-white px-6 py-3 rounded-xl font-bold shadow-lg transition-all flex items-center gap-2">{analyzing ? <Loader2 className="animate-spin" /> : <Check size={20} />} {t.confirmSet}</button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-32">
              {scannedMeds.map((med, idx) => (
                <div key={idx} className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 hover:shadow-md transition-shadow">
                  <div className="flex gap-4">
                    {med.medImage ? (
                      <img src={med.medImage} alt={med.name} className="w-20 h-20 rounded-lg object-cover border-2 border-gray-100" />
                    ) : (
                      <div className="w-20 h-20 rounded-lg bg-gray-50 flex items-center justify-center border border-dashed border-gray-200">
                          <Camera size={24} className="text-gray-300" />
                      </div>
                    )}
                    <div className="flex-1">
                      <h3 className="font-bold text-lg text-gray-800">{med.name}</h3>
                      <p className="text-sm text-gray-500 font-medium">{med.dosage}</p>
                      <p className="text-sm text-gray-400 font-medium">{med.instruction}</p>
                      <button 
                        onClick={() => triggerMedImageUpload(idx)}
                        className="mt-2 text-xs font-bold text-teal-600 bg-teal-50 px-2 py-1 rounded-md hover:bg-teal-100 flex items-center gap-1"
                      >
                        <Upload size={12} />
                        {med.medImage ? 'Change Image' : 'Upload Image'}
                      </button>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2 mt-4">
                    {(med.times || ["09:00"]).map((time, tIdx) => (
                        <div key={tIdx} className="flex items-center gap-1 bg-gray-100 px-3 py-1 rounded-lg text-xs font-mono text-gray-600 font-bold">
                            <Clock size={12} /> {time}
                        </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 bg-gray-50 p-4 lg:p-8 h-full overflow-y-auto flex flex-col">
      <div className="max-w-4xl mx-auto w-full min-h-full flex flex-col">
        <h2 className="text-3xl font-bold text-gray-800 mb-6">{t.scan}</h2>
        <div className="flex-1 bg-white rounded-3xl border-2 border-dashed border-gray-300 hover:border-teal-500 hover:bg-teal-50/30 transition-all cursor-pointer flex flex-col items-center justify-center p-8 relative group min-h-[400px]"
             onClick={() => fileInputRef.current.click()}
             onDragOver={(e) => e.preventDefault()}
             onDrop={(e) => { e.preventDefault(); const file = e.dataTransfer.files[0]; if(file) { const reader = new FileReader(); reader.onloadend = () => setImage(reader.result); reader.readAsDataURL(file); } }}
        >
          {!image ? (
            <div className="text-center space-y-4">
              <div className="w-24 h-24 bg-teal-100 rounded-full flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform"><ScanLine size={48} className="text-teal-600" /></div>
              <div><p className="text-xl font-bold text-gray-700">{t.tapToScan}</p><p className="text-gray-500 mt-2">{t.scanSubtext}</p></div>
            </div>
          ) : (
            <div className="relative w-full h-full flex items-center justify-center"><img src={image} alt="Prescription" className="max-w-full max-h-full object-contain rounded-xl shadow-xl" /></div>
          )}
          <input type="file" accept="image/*" capture="environment" className="hidden" ref={fileInputRef} onChange={handleFileChange} />
        </div>
        <div className="mt-8 mb-24">
          <button onClick={processPrescription} disabled={!image || analyzing} className={`w-full py-5 rounded-2xl font-bold text-xl shadow-xl flex items-center justify-center gap-3 transition-all ${!image ? 'bg-gray-200 text-gray-400 cursor-not-allowed' : 'bg-teal-600 text-white hover:bg-teal-700'}`}>
            {analyzing ? <><div className="animate-spin h-6 w-6 border-3 border-white border-t-transparent rounded-full" /> {t.reading}</> : <><FileText size={24} /> {t.process}</>}
          </button>
        </div>
      </div>
    </div>
  );
};

export default PrescriptionScanner;
