import React from 'react';
import { 
  CarFront, 
  IndianRupee, 
  Video, 
  ArrowUpRight,
  Sparkles,
  PhoneCall,
  ShieldCheck,
  Building2,
  Calendar
} from 'lucide-react';
import { formatINR } from '../utils/format';

export default function DashboardOverview({ 
  stats, 
  cars = [], 
  inquiries = [], 
  showrooms = [], 
  onOpenUploadModal, 
  onOpenCallDesk, 
  setCurrentTab 
}) {
  const totalValuation = cars.reduce((acc, c) => acc + (Number(c.price) || 0), 0);
  const availableCars = cars.filter(c => c.status === 'Available').length;
  const videoInquiries = inquiries.filter(i => i.type?.toLowerCase().includes('video'));
  const testDriveInquiries = inquiries.filter(i => !i.type?.toLowerCase().includes('video'));
  const activeHubsCount = showrooms.length > 0 ? showrooms.length : 4;
  const hubCities = showrooms.length > 0 
    ? showrooms.map(s => s.city).filter(Boolean).join(' • ') 
    : 'Mumbai • Delhi NCR • Bengaluru • Hyderabad';

  const statCards = [
    {
      title: 'Active Vehicle Portfolio',
      value: cars.length,
      subValue: `${availableCars} Available for Immediate Delivery`,
      icon: CarFront,
      change: `${availableCars} Available`,
      iconColor: 'text-amber-600',
      iconBg: 'bg-amber-50 border border-amber-200/80',
    },
    {
      title: 'Total Inventory Valuation',
      value: formatINR(totalValuation),
      subValue: 'INR (₹) Certified Showroom Value',
      icon: IndianRupee,
      change: cars.length > 0 ? `Avg ${formatINR(Math.round(totalValuation / cars.length))}` : 'Verified Fleet',
      iconColor: 'text-emerald-600',
      iconBg: 'bg-emerald-50 border border-emerald-200/80',
    },
    {
      title: '1-on-1 Video Walkarounds',
      value: videoInquiries.length,
      subValue: `${videoInquiries.filter(i => i.status === 'Confirmed').length} Confirmed Consultations`,
      icon: Video,
      change: `${videoInquiries.length} Scheduled`,
      iconColor: 'text-blue-600',
      iconBg: 'bg-blue-50 border border-blue-200/80',
    },
    {
      title: 'Showroom Hubs in India',
      value: activeHubsCount,
      subValue: hubCities,
      icon: Building2,
      change: `${activeHubsCount} Active Hubs`,
      iconColor: 'text-purple-600',
      iconBg: 'bg-purple-50 border border-purple-200/80',
    }
  ];

  return (
    <div className="space-y-5 sm:space-y-8 p-2 sm:p-6 lg:p-8 max-w-7xl mx-auto w-full">
      {/* Editorial Luxury Welcome Banner */}
      <div className="relative overflow-hidden rounded-2xl sm:rounded-3xl bg-gradient-to-br from-white via-amber-50/50 to-orange-50/30 border border-amber-200/80 p-4 sm:p-8 lg:p-10 shadow-[0_4px_25px_rgba(180,130,32,0.06)]">
        <div className="relative z-10 max-w-2xl">
          <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-amber-100/80 border border-amber-300 text-amber-800 text-xs font-bold mb-4">
            <Sparkles className="w-3.5 h-3.5 text-amber-600" />
            <span className="tracking-wider">AUTOVAULT EXECUTIVE COMMAND</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 font-cinzel tracking-tight mb-3">
            Curated Luxury Fleet & Live Video Concierge
          </h2>
          <p className="text-slate-600 text-sm leading-relaxed mb-6 font-medium">
            Upload new high-line vehicles with comprehensive 150-point inspection telemetry, manage real-time 1-on-1 customer video walkthroughs, and dispatch push announcements across the customer mobile ecosystem.
          </p>
          <div className="flex flex-wrap gap-3">
            <button
              onClick={onOpenUploadModal}
              className="bg-amber-600 hover:bg-amber-700 text-white px-5 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-all shadow-md shadow-amber-600/20 flex items-center space-x-2 cursor-pointer"
            >
              <CarFront className="w-4 h-4" />
              <span>Add Vehicle to Showroom</span>
            </button>
            <button
              onClick={onOpenCallDesk}
              className="bg-white hover:bg-slate-50 text-slate-800 border border-slate-200 px-5 py-2.5 rounded-xl text-xs font-bold tracking-wider transition-all flex items-center space-x-2 shadow-xs cursor-pointer"
            >
              <Video className="w-4 h-4 text-amber-600" />
              <span>Manage Video Desks</span>
            </button>
          </div>
        </div>

        {/* Decorative Watermark */}
        <div className="absolute right-0 bottom-0 opacity-5 pointer-events-none translate-x-12 translate-y-12">
          <CarFront className="w-96 h-96 text-amber-900" />
        </div>
      </div>

      {/* Metric Cards (Real Computed Data) */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {statCards.map((card, idx) => {
          const Icon = card.icon;
          return (
            <div
              key={idx}
              className="p-6 rounded-2xl bg-white border border-slate-200/90 transition-all hover:translate-y-[-2px] hover:shadow-md shadow-xs"
            >
              <div className="flex items-center justify-between mb-4">
                <div className={`p-3 rounded-xl ${card.iconBg} ${card.iconColor}`}>
                  <Icon className="w-5 h-5" />
                </div>
                <span className="text-[11px] font-bold text-slate-600 bg-slate-100 px-2.5 py-1 rounded-full">
                  {card.change}
                </span>
              </div>
              <h3 className="text-slate-500 text-xs font-bold uppercase tracking-wider mb-1">
                {card.title}
              </h3>
              <p className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight mb-1">
                {card.value}
              </p>
              <p className="text-xs text-slate-500 font-medium truncate" title={card.subValue}>
                {card.subValue}
              </p>
            </div>
          );
        })}
      </div>

      {/* Two Column Grid: Recent Uploads & Live Inquiries */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Recent Inventory Column */}
        <div className="lg:col-span-2 bg-white rounded-2xl p-6 sm:p-7 border border-slate-200 shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100">
            <div>
              <h3 className="text-lg font-bold text-slate-900 font-cinzel">Current Showroom Showcase</h3>
              <p className="text-xs text-slate-500">Latest luxury additions available for client inspection</p>
            </div>
            <button
              onClick={() => setCurrentTab('inventory')}
              className="text-xs text-amber-700 hover:text-amber-800 font-bold flex items-center space-x-1 cursor-pointer"
            >
              <span>View All Fleet</span>
              <ArrowUpRight className="w-4 h-4" />
            </button>
          </div>

          <div className="divide-y divide-slate-100">
            {cars.slice(0, 4).map((car) => (
              <div key={car.id} className="py-3.5 flex items-center justify-between hover:bg-slate-50/80 px-2 rounded-xl transition-colors">
                <div className="flex items-center space-x-4">
                  <img
                    src={car.images?.[0] || 'https://images.unsplash.com/photo-1617814076367-b759c7d7e738?auto=format&fit=crop&w=600&q=80'}
                    alt={car.model}
                    className="w-16 h-12 object-cover rounded-lg border border-slate-200 shadow-xs flex-shrink-0"
                  />
                  <div>
                    <h4 className="text-sm font-bold text-slate-900">
                      {car.year} {car.make} {car.model}
                    </h4>
                    <p className="text-xs text-slate-500 font-medium">
                      {car.variant} • {car.exteriorColor}
                    </p>
                    <div className="flex items-center space-x-2 mt-1">
                      <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                        Score: {car.inspectionScore}/100
                      </span>
                      <span className="text-[10px] text-slate-500 font-semibold">
                        {car.mileage?.toLocaleString()} {car.mileageUnit}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="text-right">
                  <p className="text-base font-extrabold text-amber-600">
                    {formatINR(car.price)}
                  </p>
                  <span className={`inline-block text-[10px] uppercase font-bold px-2 py-0.5 rounded-full ${
                    car.status === 'Available' ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-700'
                  }`}>
                    {car.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Scheduled Appointments Column */}
        <div className="bg-white rounded-2xl p-6 sm:p-7 border border-slate-200 shadow-xs space-y-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div>
                <h3 className="text-lg font-bold text-slate-900 font-cinzel">VIP Client Appointments</h3>
                <p className="text-xs text-slate-500">Live video walkthroughs & test drives</p>
              </div>
              <button
                onClick={() => setCurrentTab('test-drives')}
                className="text-xs text-amber-700 hover:text-amber-800 font-bold cursor-pointer"
              >
                Manage
              </button>
            </div>

            <div className="mt-4 space-y-3">
              {inquiries.slice(0, 3).map((inq) => {
                const isVideo = inq.type?.toLowerCase().includes('video');
                return (
                  <div
                    key={inq.id}
                    className="p-3.5 rounded-xl bg-slate-50/80 border border-slate-200 hover:border-amber-300 transition-all space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-900">{inq.customerName}</span>
                      <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-md border whitespace-nowrap ${
                        isVideo ? 'bg-amber-100 text-amber-900 border-amber-300 font-extrabold' : 'bg-blue-100 text-blue-800 border-blue-200'
                      }`}>
                        {isVideo ? '1-1 Video' : (inq.type || 'Test Drive')}
                      </span>
                    </div>
                    <p className="text-xs text-amber-700 font-bold">{inq.carTitle}</p>
                    {inq.assignedDeskName && (
                      <p className="text-[10px] text-emerald-700 font-bold">
                        Desk: {inq.assignedDeskName} ({inq.assignedDeskId?.toUpperCase()})
                      </p>
                    )}
                    <div className="pt-2 flex items-center justify-between text-[11px] text-slate-500 border-t border-slate-200">
                      <span className="font-semibold flex items-center space-x-1">
                        <Calendar className="w-3 h-3 text-amber-600" />
                        <span>{inq.preferredTime}</span>
                      </span>
                      {isVideo ? (
                        <button
                          onClick={onOpenCallDesk}
                          className="text-amber-600 hover:text-amber-800 font-bold flex items-center space-x-1 cursor-pointer"
                        >
                          <Video className="w-3 h-3" />
                          <span>Studio</span>
                        </button>
                      ) : (
                        <button
                          onClick={() => setCurrentTab('test-drives')}
                          className="text-amber-600 hover:text-amber-800 font-bold flex items-center space-x-1 cursor-pointer"
                        >
                          <CarFront className="w-3 h-3" />
                          <span>View</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
