import React, { useState } from 'react';
import { X, CheckCircle2 } from 'lucide-react';

export default function InquiryModal({ isOpen, car, onClose, onSubmitInquiry, currentUser }) {
  const [name, setName] = useState(currentUser?.name || '');
  const [email, setEmail] = useState(currentUser?.email || '');
  const [phone, setPhone] = useState(currentUser?.phone || '');
  const [type, setType] = useState('Book Test Drive');
  const [preferredTime, setPreferredTime] = useState('This Saturday at 2:00 PM');
  const [message, setMessage] = useState('Would like to inspect the vehicle in person at the showroom.');
  const [submitted, setSubmitted] = useState(false);

  if (!isOpen || !car) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmitInquiry({
      carId: car.id,
      customerName: name,
      customerEmail: email,
      customerPhone: phone,
      type,
      preferredTime,
      message
    });
    setSubmitted(true);
    setTimeout(() => {
      setSubmitted(false);
      onClose();
    }, 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-900/60 backdrop-blur-xs">
      <div className="w-full max-w-md bg-white border border-slate-200 rounded-t-3xl sm:rounded-3xl p-6 shadow-2xl space-y-5">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div>
            <h3 className="text-base font-bold text-slate-900 font-cinzel">Book VIP Consultation</h3>
            <p className="text-xs text-amber-700 font-bold">{car.year} {car.make} {car.model}</p>
          </div>
          <button onClick={onClose} className="p-1.5 text-slate-400 hover:text-slate-700 font-bold">
            <X className="w-5 h-5" />
          </button>
        </div>

        {submitted ? (
          <div className="text-center py-8 space-y-3">
            <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
            <h4 className="text-base font-bold text-slate-900 font-cinzel">Request Submitted</h4>
            <p className="text-xs text-slate-600 font-medium">
              Our concierge director has received your request and will contact you directly.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                Consultation Type
              </label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:bg-white focus:border-amber-500 font-bold"
              >
                <option value="Book Test Drive">Book Showroom Test Drive</option>
                <option value="Scheduled Video Walkaround">Scheduled 1-on-1 Video Walkaround</option>
                <option value="Purchase Offer & Trade-In">Purchase Offer & Trade-in Appraisal</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                Preferred Date & Time
              </label>
              <input
                type="text"
                required
                value={preferredTime}
                onChange={(e) => setPreferredTime(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:bg-white focus:border-amber-500 font-medium"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                Specific Requests or Questions
              </label>
              <textarea
                rows="2"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-900 focus:outline-none focus:bg-white focus:border-amber-500 font-medium"
              />
            </div>

            <button
              type="submit"
              className="w-full bg-amber-500 hover:bg-amber-600 text-white py-3 rounded-xl text-xs font-bold uppercase tracking-wider transition-all shadow-md shadow-amber-500/20 cursor-pointer"
            >
              Confirm VIP Booking
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
