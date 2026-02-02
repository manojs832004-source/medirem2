
import React from 'react';
import { Volume2, Loader2, Send, Bot } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';
import { translations } from '@/lib/translations';
import { callGeminiAPI } from '@/lib/api';

const SymptomChecker = ({ currentLang }) => {
  const t = translations[currentLang];
  const [messages, setMessages] = React.useState([{ role: 'ai', text: t.welcomeChat }]);
  const [input, setInput] = React.useState('');
  const [loading, setLoading] = React.useState(false);
  const scrollRef = React.useRef(null);
  const { toast } = useToast();

  React.useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, loading]);

  const handleSend = async () => {
    if (!input.trim()) return;
    
    const userMsg = { role: 'user', text: input };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const prompt = `You are a helpful AI medical assistant. A user speaking ${translations[currentLang].langName} has the following symptoms: "${userMsg.text}".
      Your response MUST be in ${translations[currentLang].langName}.
      Structure your response using simple HTML tags (<b>, <ul>, <li>) for formatting.
      1.  **Possible Causes:** Write a brief, one-line summary of possible causes.
      2.  **OTC Suggestions:** Recommend 1-2 common, safe Over-the-Counter (OTC) medicines. Clearly label them as OTC. For example, Paracetamol for fever.
      3.  **Home Remedies:** Suggest 1-2 practical home remedies or first-aid steps.
      4.  **When to See a Doctor:** List 1-2 critical warning signs that indicate a doctor's visit is necessary.
      5.  **Disclaimer:** End with the exact phrase: "I am an AI, not a doctor. Please consult a professional for serious conditions."`;
      const result = await callGeminiAPI(prompt);
      setMessages(prev => [...prev, { role: 'ai', text: result }]);
    } catch (err) {
      const errorMessage = err.message || "An unknown error occurred.";
      if (errorMessage.includes("API_KEY_SERVICE_BLOCKED") || errorMessage.includes("permission is denied")) {
          const detailedMessage = `${t.aiApiBlocked} (Details: ${errorMessage})`;
          toast({ variant: "destructive", title: "AI Service Error", description: detailedMessage });
          setMessages(prev => [...prev, { role: 'ai', text: detailedMessage }]);
      } else {
          toast({ variant: "destructive", title: "AI Assistant Error", description: errorMessage });
          setMessages(prev => [...prev, { role: 'ai', text: `Sorry, I couldn't connect. Please try again. Error: ${errorMessage}` }]);
      }
    }
    setLoading(false);
  };

  const handleSpeak = async (text) => {
    const cleanText = text.replace(/<[^>]*>/g, '');
     try {
      if (!('speechSynthesis' in window)) {
        toast({ title: "Audio playback failed", description: "Your browser may not support speech synthesis." });
        return;
      }
      const utterance = new SpeechSynthesisUtterance(cleanText);
      utterance.lang = currentLang === 'hi' ? 'hi-IN' : currentLang === 'ta' ? 'ta-IN' : 'en-US';
      window.speechSynthesis.speak(utterance);
    } catch (e) {
      console.error("TTS failed:", e);
      toast({ title: "Audio playback failed", description: "Could not play audio." });
    }
  };

  return (
    <div className="flex-1 bg-gray-50 h-full flex flex-col">
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((msg, idx) => (
          <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[85%] md:max-w-[70%] p-4 rounded-2xl shadow-sm ${msg.role === 'user' ? 'bg-teal-600 text-white rounded-tr-none' : 'bg-white text-gray-800 border border-gray-100 rounded-tl-none'}`}>
              {msg.role === 'ai' && (
                <div className="flex items-center gap-2 mb-2 border-b border-gray-100 pb-2">
                  <Bot size={16} className="text-teal-600" />
                  <span className="text-xs font-bold text-teal-600">{t.aiAssistant}</span>
                  <button onClick={() => handleSpeak(msg.text)} className="ml-auto text-gray-400 hover:text-teal-600">
                    <Volume2 size={14} />
                  </button>
                </div>
              )}
              <div className="prose prose-sm max-w-none" dangerouslySetInnerHTML={{ __html: msg.text.replace(/```html/g, '').replace(/```/g, '') }} />
            </div>
          </div>
        ))}
        {loading && (
          <div className="flex justify-start">
            <div className="bg-white p-4 rounded-2xl rounded-tl-none shadow-sm border border-gray-100 flex items-center gap-2">
              <Loader2 className="animate-spin text-teal-600" size={16} />
              <span className="text-sm text-gray-500">{t.speaking}</span>
            </div>
          </div>
        )}
        <div ref={scrollRef} />
      </div>

      <div className="p-4 bg-white border-t border-gray-200">
        <div className="max-w-3xl mx-auto flex gap-2">
          <input 
            type="text" 
            value={input} 
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSend()}
            placeholder={t.typeMessage}
            className="flex-1 bg-gray-50 border border-gray-200 rounded-full px-6 py-3 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent"
          />
          <button 
            onClick={handleSend}
            disabled={loading || !input.trim()}
            className="bg-teal-600 text-white p-3 rounded-full hover:bg-teal-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            <Send size={20} />
          </button>
        </div>
      </div>
    </div>
  );
};

export default SymptomChecker;
