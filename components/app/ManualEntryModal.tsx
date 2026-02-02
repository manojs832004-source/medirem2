
'use client';

import React, { useState } from 'react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogClose } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { translations } from '@/lib/translations';
import { Loader2 } from 'lucide-react';
import { generateSpeech } from '@/ai/flows/tts-flow';

export interface MedicationData {
  name: string;
  dosage: string;
  type: string;
  time: string;
  instruction: string;
  alarmMessage: string;
}

interface ManualEntryModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: MedicationData, audioDataUri: string | null) => Promise<void>;
  onSaveComplete: () => void;
  currentLang: string;
}

const ManualEntryModal: React.FC<ManualEntryModalProps> = ({ isOpen, onClose, onSave, onSaveComplete, currentLang }) => {
  const [name, setName] = useState('');
  const [dosage, setDosage] = useState('');
  const [type, setType] = useState('Tablet');
  const [time, setTime] = useState('');
  const [instruction, setInstruction] = useState('After Food');
  const [alarmMessage, setAlarmMessage] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');

  const t = translations[currentLang];

  const canSave = name.trim() !== '' && time.trim() !== '';

  const handleSave = async () => {
    if (!canSave) return;

    setIsSaving(true);
    setError('');

    let audioDataUri: string | null = null;
    try {
      // Step 1: Generate audio if there's a custom message
      if (alarmMessage.trim()) {
        // This is now the only async operation before calling onSave
        const ttsResponse = await generateSpeech({ text: alarmMessage });
        audioDataUri = ttsResponse.audioDataUri;
      }

      // Step 2: Call the onSave prop. This function now handles uploads in the background.
      await onSave(
        { name, dosage, type, time, instruction, alarmMessage },
        audioDataUri
      );

      // Step 3: Reset and close immediately.
      resetForm();
      onClose();
      onSaveComplete();

    } catch (err: any) {
      console.error("Failed to save alarm:", err);
      setError(err.message || "An unknown error occurred.");
    } finally {
      setIsSaving(false);
    }
  };

  const resetForm = () => {
    setName('');
    setDosage('');
    setTime('');
    setAlarmMessage('');
    setError('');
    setIsSaving(false);
  };

  const handleModalClose = () => {
    if (!isSaving) {
        resetForm();
        onClose();
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={handleModalClose}>
      <DialogContent className="max-w-md w-full bg-white rounded-3xl shadow-2xl border-gray-100">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold text-center text-gray-800">{t.addNew}</DialogTitle>
        </DialogHeader>

        <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
          <div className="space-y-2">
            <Label htmlFor="med-name">{t.medName} <span className="text-red-500">*</span></Label>
            <Input id="med-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g., Paracetamol" />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
                <Label htmlFor="dosage">{t.dosage}</Label>
                <Input id="dosage" value={dosage} onChange={(e) => setDosage(e.target.value)} placeholder="e.g., 500mg" />
            </div>
             <div className="space-y-2">
                <Label htmlFor="type">{t.medType}</Label>
                <Select value={type} onValueChange={setType}>
                    <SelectTrigger id="type"><SelectValue /></SelectTrigger>
                    <SelectContent>
                        <SelectItem value="Tablet">{t.tablet}</SelectItem>
                        <SelectItem value="Capsule">{t.capsule}</SelectItem>
                        <SelectItem value="Syrup">{t.syrup}</SelectItem>
                        <SelectItem value="Injection">{t.injection}</SelectItem>
                        <SelectItem value="Cream/Gel">{t.cream}</SelectItem>
                        <SelectItem value="Drops">{t.drops}</SelectItem>
                    </SelectContent>
                </Select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="time">{t.time} <span className="text-red-500">*</span></Label>
              <Input id="time" type="time" value={time} onChange={(e) => setTime(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="instruction">{t.instruction}</Label>
              <Select value={instruction} onValueChange={setInstruction}>
                <SelectTrigger id="instruction"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="After Food">{t.after_food}</SelectItem>
                  <SelectItem value="Before Food">{t.before_food}</SelectItem>
                  <SelectItem value="Empty Stomach">{t.empty_stomach}</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="alarm-message">{t.alarmMessage}</Label>
            <Textarea 
              id="alarm-message" 
              value={alarmMessage} 
              onChange={(e) => setAlarmMessage(e.target.value)} 
              placeholder={t.alarmMessagePlaceholder}
              rows={2}
            />
          </div>

          {error && <p className="text-red-500 text-sm text-center">Failed to save alarm: {error}</p>}
        </div>

        <DialogFooter className="pt-6 border-t border-gray-100 flex-col-reverse sm:flex-row sm:justify-end gap-2">
          <DialogClose asChild>
            <Button variant="ghost" disabled={isSaving}>{t.cancel}</Button>
          </DialogClose>
          <Button onClick={handleSave} disabled={!canSave || isSaving} className="w-full sm:w-auto bg-teal-600 hover:bg-teal-700">
            {isSaving ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> {t.speaking}...</> : t.save}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default ManualEntryModal;
