import React from 'react';
import { Bookmark, ShieldCheck, Video, Share2 } from 'lucide-react';
import { formatINR, getCarTitle } from '../utils/format';

export default function SavedScreen({ savedCars = [], onSelectCar, onShareCar, onToggleSave, settings }) {
  const showScore = settings?.enableInspectionReport !== false;
  return (
    <div className="max-w-7xl mx-auto w-full pb-24 md:pb-12 px-2.5 sm:px-5 pt-2.5 sm:pt-3 space-y-4 bg-white">
      {savedCars.length === 0 ? (
        <div className="text-center py-20 bg-white rounded-3xl border border-slate-200 p-6 space-y-3 shadow-2xs">
          <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto border border-amber-200">
            <Bookmark className="w-6 h-6" />
          </div>
          <h3 className="text-sm font-bold text-slate-900 font-cinzel">Your Garage is Empty</h3>
          <p className="text-xs text-slate-500 max-w-xs mx-auto font-medium">
            Tap the bookmark icon on any showcase car to save it for quick review and 1-on-1 walkaround comparison.
          </p>
        </div>
      ) : (
        /* 2 IN A ROW GRID */
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
          {savedCars.map((car) => (
            <div
              key={car.id}
              onClick={() => onSelectCar(car)}
              className="rounded-2xl overflow-hidden bg-white border border-slate-200 hover:border-amber-400 transition-all shadow-2xs hover:shadow-md cursor-pointer group flex flex-col justify-between"
            >
              {/* Image Box */}
              <div className="relative aspect-[4/3] overflow-hidden bg-slate-900">
                <img
                  src={car.images?.[0] || 'https://images.unsplash.com/photo-1614162692292-7ac56d7f7f1e?auto=format&fit=crop&w=800&q=80'}
                  alt={car.model}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />

                {/* Score & Video Badges */}
                <div className="absolute top-2 left-2 flex items-center space-x-1">
                  {showScore && (
                    <span className="px-1.5 py-0.5 rounded-md bg-white/95 backdrop-blur-md text-[10px] font-bold text-emerald-800 border border-emerald-200 flex items-center space-x-0.5 shadow-2xs">
                      <ShieldCheck className="w-3 h-3 text-emerald-600" />
                      <span>{car.inspectionScore || 99}</span>
                    </span>
                  )}

                  {car.enableVideoCalling && (
                    <span className="px-1.5 py-0.5 rounded-md bg-amber-500 text-white text-[10px] font-bold flex items-center space-x-0.5 shadow-2xs">
                      <Video className="w-2.5 h-2.5" />
                      <span>Live</span>
                    </span>
                  )}
                </div>

                {/* Share & Bookmark Buttons */}
                <div className="absolute top-2 right-2 flex items-center space-x-1">
                  {onShareCar && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onShareCar(car);
                      }}
                      className="p-1.5 rounded-full bg-white/95 backdrop-blur-md text-slate-700 hover:text-amber-700 border border-slate-200 shadow-2xs cursor-pointer hover:scale-105 transition-transform"
                      title="Share Listing"
                      aria-label={`Share ${getCarTitle(car)}`}
                    >
                      <Share2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleSave(car.id);
                    }}
                    className="p-1.5 rounded-full bg-white/95 backdrop-blur-md text-amber-600 border border-slate-200 shadow-2xs cursor-pointer hover:scale-105 transition-transform"
                    title="Remove from Saved"
                  >
                    <Bookmark className="w-3.5 h-3.5 fill-amber-600" />
                  </button>
                </div>

                {/* Spec / Mileage Overlay */}
                <div className="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 rounded bg-black/60 backdrop-blur-xs text-[9.5px] font-mono text-white font-medium">
                  {car.mileage ? `${car.mileage.toLocaleString()} ${car.mileageUnit || 'km'}` : (car.year || '2023')}
                </div>
              </div>

              {/* Card Details - Full Title */}
              <div className="p-2.5 flex-1 flex flex-col justify-between space-y-1.5">
                <div>
                  <p className="text-[11px] text-amber-700 font-extrabold uppercase tracking-wide">
                    {car.year} • {car.make}
                  </p>
                  <h3 className="text-xs sm:text-sm font-extrabold text-slate-900 font-cinzel leading-tight mt-0.5">
                    {car.model}
                  </h3>
                </div>

                <div className="pt-1.5 border-t border-slate-100 flex items-center justify-between gap-2">
                  <p className="text-sm font-black text-amber-700 whitespace-nowrap">
                    {formatINR(car.price)}
                  </p>
                  {car.horsepower && (
                    <span className="text-[11px] text-slate-400 font-semibold">
                      {car.horsepower} HP
                    </span>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
