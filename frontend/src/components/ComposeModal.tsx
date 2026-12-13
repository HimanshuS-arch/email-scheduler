import Papa from 'papaparse';
import { useState } from 'react';
import { api } from '../api/client';
import toast from 'react-hot-toast';

export default function ComposeModal({ onClose, onDone }: any) {
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [startTime, setStartTime] = useState('');
  const [delay, setDelay] = useState(30);
  const [recipients, setRecipients] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const onFile = (e: any) => {
    Papa.parse(e.target.files[0], {
      complete: (r) => setRecipients(r.data.map((row: any) => row[0]).filter(Boolean)),
    });
  };

  const submit = async () => {
    if (recipients.length === 0) return toast.error("Please upload a CSV file with emails.");
    if (!startTime) return toast.error("Please select a start time.");

    setIsSubmitting(true);
    try {
      await api.post('/api/emails/schedule', {
        senderEmail: 'sender@demo.com',
        recipients: recipients.map((email) => ({ email })),
        subject, body, startTime,
        delaySeconds: delay,
      });
      toast.success(`Scheduled ${recipients.length} emails!`);
      onDone(); onClose();
    } catch (err) {
      toast.error("Failed to schedule emails");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
      <div className="bg-white p-6 rounded-2xl w-full max-w-lg space-y-4 shadow-2xl">
        <h2 className="text-xl font-bold text-gray-800">Compose New Email</h2>
        
        <div className="space-y-3">
          <input value={subject} onChange={e => setSubject(e.target.value)} placeholder="Subject"
            className="w-full border p-3 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none transition-all" />
          
          <textarea value={body} onChange={e => setBody(e.target.value)} placeholder="Write your email body here..."
            className="w-full border p-3 rounded-lg h-32 focus:ring-2 focus:ring-blue-500 outline-none transition-all resize-none" />
          
          <div className="bg-gray-50 p-4 rounded-lg border border-dashed border-gray-300 text-center relative">
             <input type="file" accept=".csv,.txt" onChange={onFile} className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" />
             <div className="text-gray-600 text-sm">
               {recipients.length > 0 ? <span className="text-green-600 font-semibold">{recipients.length} emails detected ✅</span> : "Click to upload CSV file (one email per line)"}
             </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-xs text-gray-500 mb-1 block">Start Time</label>
              <input type="datetime-local" value={startTime} onChange={e => setStartTime(e.target.value)}
                className="w-full border p-3 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" />
            </div>
            <div>
              <label className="text-xs text-gray-500 mb-1 block">Delay between emails (Sec)</label>
              <input type="number" value={delay} onChange={e => setDelay(+e.target.value)}
                className="w-full border p-3 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" />
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-3 mt-6 pt-4 border-t">
          <button onClick={onClose} className="px-5 py-2.5 text-gray-600 font-medium hover:bg-gray-100 rounded-lg transition-colors">Cancel</button>
          <button onClick={submit} disabled={isSubmitting} className="px-5 py-2.5 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50">
            {isSubmitting ? 'Scheduling...' : 'Schedule Emails'}
          </button>
        </div>
      </div>
    </div>
  );
}