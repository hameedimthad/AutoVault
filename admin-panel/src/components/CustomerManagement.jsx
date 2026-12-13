import React, { useState, useEffect, useMemo } from 'react';
import { 
  Users, 
  UserPlus, 
  Search, 
  Trash2, 
  Edit3, 
  Phone, 
  Mail, 
  MessageSquare, 
  X, 
  AlertCircle
} from 'lucide-react';
import { API_BASE_URL } from '../utils/format';

export default function CustomerManagement({ socket, onOpenChatDesk }) {
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  
  // Modal states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  // Form fields
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    email: '',
    notes: ''
  });

  const fetchCustomers = async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/customers`);
      const data = await res.json();
      if (data.success && Array.isArray(data.data)) {
        setCustomers(data.data);
      }
    } catch (err) {
      console.error('Failed to fetch customers:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCustomers();
  }, []);

  // Real-time socket sync
  useEffect(() => {
    if (!socket) return;

    const handleCreated = (newCust) => {
      setCustomers(prev => {
        if (prev.some(c => c.id === newCust.id || c.phone === newCust.phone)) {
          return prev.map(c => c.id === newCust.id || c.phone === newCust.phone ? newCust : c);
        }
        return [newCust, ...prev];
      });
    };

    const handleUpdated = (updated) => {
      setCustomers(prev => prev.map(c => c.id === updated.id ? updated : c));
    };

    const handleDeleted = ({ id }) => {
      setCustomers(prev => prev.filter(c => c.id !== id));
    };

    socket.on('customer-created', handleCreated);
    socket.on('customer-updated', handleUpdated);
    socket.on('customer-deleted', handleDeleted);

    return () => {
      socket.off('customer-created', handleCreated);
      socket.off('customer-updated', handleUpdated);
      socket.off('customer-deleted', handleDeleted);
    };
  }, [socket]);

  // Open modal for capture (new)
  const handleOpenCapture = () => {
    setEditingCustomer(null);
    setFormError('');
    setFormData({
      name: '',
      phone: '',
      email: '',
      notes: ''
    });
    setIsModalOpen(true);
  };

  // Open modal for edit
  const handleOpenEdit = (customer) => {
    setEditingCustomer(customer);
    setFormError('');
    setFormData({
      name: customer.name || '',
      phone: customer.phone || '',
      email: customer.email || '',
      notes: customer.notes || ''
    });
    setIsModalOpen(true);
  };

  // Submit capture / update
  const handleSubmitForm = async (e) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      setFormError('Customer full name is required');
      return;
    }
    if (!formData.phone.trim()) {
      setFormError('Customer contact phone number is required');
      return;
    }

    setIsSubmitting(true);
    setFormError('');

    try {
      const url = editingCustomer
        ? `${API_BASE_URL}/api/customers/${editingCustomer.id}`
        : `${API_BASE_URL}/api/customers`;
      const method = editingCustomer ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });
      const data = await res.json();

      if (data.success) {
        setIsModalOpen(false);
        fetchCustomers();
      } else {
        setFormError(data.message || 'Operation failed');
      }
    } catch (err) {
      console.error('Save customer error:', err);
      setFormError('Network error saving customer record');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Delete customer
  const handleDeleteCustomer = async (id) => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/customers/${id}`, {
        method: 'DELETE'
      });
      const data = await res.json();
      if (data.success) {
        setCustomers(prev => prev.filter(c => c.id !== id));
        setDeleteConfirmId(null);
      }
    } catch (err) {
      console.error('Delete customer error:', err);
    }
  };

  // Filtered customer list
  const filteredCustomers = useMemo(() => {
    return customers.filter(c => {
      const q = searchQuery.toLowerCase().trim();
      return !q || 
        (c.name && c.name.toLowerCase().includes(q)) ||
        (c.phone && c.phone.toLowerCase().includes(q)) ||
        (c.email && c.email.toLowerCase().includes(q)) ||
        (c.notes && c.notes.toLowerCase().includes(q));
    });
  }, [customers, searchQuery]);

  return (
    <div className="p-2 sm:p-6 lg:p-8 space-y-5 sm:space-y-6 w-full">
      {/* Top Banner & Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <div className="flex items-center space-x-3">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 font-cinzel tracking-wider">
              Customer Directory
            </h1>
            <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-amber-50 text-amber-700 border border-amber-200">
              {customers.length} Customers
            </span>
          </div>
          <p className="text-sm text-slate-500 mt-1">
            Capture, maintain, and manage client profiles and direct communication history.
          </p>
        </div>

        <button
          onClick={handleOpenCapture}
          className="inline-flex items-center justify-center space-x-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-600 to-amber-700 text-white font-semibold text-sm shadow-md shadow-amber-600/20 hover:from-amber-700 hover:to-amber-800 transition-all cursor-pointer"
        >
          <UserPlus className="w-4 h-4" />
          <span>Capture Customer</span>
        </button>
      </div>

      {/* Search Bar */}
      <div className="relative w-full">
        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search by customer name, mobile phone, email, or notes..."
          className="w-full pl-10 pr-4 py-2.5 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 shadow-sm text-slate-800"
        />
        {searchQuery && (
          <button
            onClick={() => setSearchQuery('')}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Customers Table */}
      <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-slate-400">
            <div className="w-8 h-8 border-2 border-amber-600 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
            <p className="text-sm">Loading customer records...</p>
          </div>
        ) : filteredCustomers.length === 0 ? (
          <div className="p-12 text-center text-slate-400">
            <Users className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <h3 className="text-base font-semibold text-slate-700">No Customers Found</h3>
            <p className="text-xs text-slate-400 max-w-sm mx-auto mt-1">
              {searchQuery ? 'No customer records match your search query.' : 'Capture your first customer to start managing concierge outreach.'}
            </p>
            <button
              onClick={handleOpenCapture}
              className="mt-4 px-4 py-2 rounded-xl bg-amber-600 text-white text-xs font-medium hover:bg-amber-700 transition"
            >
              + Capture Customer
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  <th className="py-3 px-4">Customer</th>
                  <th className="py-3 px-4">Contact Phone & Email</th>
                  <th className="py-3 px-4">Notes / Preferences</th>
                  <th className="py-3 px-4">Captured Date</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredCustomers.map((cust) => {
                  const initials = cust.name
                    ? cust.name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()
                    : 'CU';
                  const isDeleting = deleteConfirmId === cust.id;

                  return (
                    <tr key={cust.id} className="hover:bg-amber-50/20 transition-colors">
                      {/* Name & Avatar */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="flex items-center space-x-3">
                          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-500 to-amber-700 text-white font-bold text-xs flex items-center justify-center shadow-sm">
                            {initials}
                          </div>
                          <div>
                            <div className="font-bold text-slate-900">{cust.name}</div>
                          </div>
                        </div>
                      </td>

                      {/* Phone & Email */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="space-y-0.5">
                          <div className="flex items-center space-x-1.5 text-xs font-semibold text-slate-800">
                            <Phone className="w-3.5 h-3.5 text-amber-600" />
                            <span>{cust.phone}</span>
                          </div>
                          {cust.email && (
                            <div className="flex items-center space-x-1.5 text-[11px] text-slate-500">
                              <Mail className="w-3 h-3 text-slate-400" />
                              <span>{cust.email}</span>
                            </div>
                          )}
                        </div>
                      </td>

                      {/* Notes */}
                      <td className="py-3.5 px-4 max-w-sm">
                        <p className="text-xs text-slate-600 truncate" title={cust.notes}>
                          {cust.notes || <span className="text-slate-300 italic">No notes recorded</span>}
                        </p>
                      </td>

                      {/* Captured Date */}
                      <td className="py-3.5 px-4 whitespace-nowrap text-xs text-slate-500">
                        {cust.createdAt ? new Date(cust.createdAt).toLocaleDateString() : 'Active'}
                      </td>

                      {/* Actions */}
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        {isDeleting ? (
                          <div className="flex items-center justify-end space-x-1.5 bg-red-50 p-1.5 rounded-lg border border-red-200">
                            <span className="text-xs text-red-700 font-semibold mr-1">Confirm Delete?</span>
                            <button
                              onClick={() => handleDeleteCustomer(cust.id)}
                              className="px-2 py-1 text-xs font-semibold rounded bg-red-600 text-white hover:bg-red-700 transition cursor-pointer"
                            >
                              Yes, Delete
                            </button>
                            <button
                              onClick={() => setDeleteConfirmId(null)}
                              className="px-2 py-1 text-xs font-semibold rounded bg-slate-200 text-slate-700 hover:bg-slate-300 transition cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center justify-end space-x-1.5">
                            {/* Chat button */}
                            {onOpenChatDesk && (
                              <button
                                onClick={() => onOpenChatDesk(cust.phone)}
                                title="Open Live Concierge Chat"
                                className="p-1.5 rounded-lg text-amber-600 hover:text-amber-700 hover:bg-amber-50 transition border border-transparent hover:border-amber-200 cursor-pointer"
                              >
                                <MessageSquare className="w-4 h-4" />
                              </button>
                            )}

                            {/* Edit button */}
                            <button
                              onClick={() => handleOpenEdit(cust)}
                              title="Edit Customer Details"
                              className="p-1.5 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition border border-transparent hover:border-slate-200 cursor-pointer"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>

                            {/* Delete button */}
                            <button
                              onClick={() => setDeleteConfirmId(cust.id)}
                              title="Delete Customer Record"
                              className="p-1.5 rounded-lg text-red-500 hover:text-red-700 hover:bg-red-50 transition border border-transparent hover:border-red-200 cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Capture / Edit Customer Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-lg overflow-hidden">
            {/* Modal Header */}
            <div className="flex items-center justify-between p-5 bg-gradient-to-r from-slate-900 to-slate-800 text-white">
              <div className="flex items-center space-x-2.5">
                <div className="w-8 h-8 rounded-lg bg-amber-500 flex items-center justify-center shadow-md">
                  <UserPlus className="w-4 h-4 text-white" />
                </div>
                <div>
                  <h3 className="font-bold text-base font-cinzel">
                    {editingCustomer ? 'Edit Customer Details' : 'Capture Customer Details'}
                  </h3>
                  <p className="text-[11px] text-slate-300">
                    {editingCustomer ? 'Update customer contact information and notes' : 'Register a customer to the AutoVault database'}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:text-white transition p-1 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleSubmitForm} className="p-6 space-y-4">
              {formError && (
                <div className="flex items-center space-x-2 p-3 bg-red-50 text-red-700 text-xs rounded-xl border border-red-200">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              {/* Full Name */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                  placeholder="e.g. Vikramaditya Singhania"
                  className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 text-slate-900"
                />
              </div>

              {/* Phone & Email in 2 columns */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Mobile Phone *
                  </label>
                  <input
                    type="tel"
                    required
                    value={formData.phone}
                    onChange={(e) => setFormData(prev => ({ ...prev, phone: e.target.value }))}
                    placeholder="e.g. +91 98201 44820"
                    className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 text-slate-900"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Email Address
                  </label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
                    placeholder="e.g. singhania@holdings.com"
                    className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 text-slate-900"
                  />
                </div>
              </div>

              {/* Special Notes */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Notes & Preferences
                </label>
                <textarea
                  rows={3}
                  value={formData.notes}
                  onChange={(e) => setFormData(prev => ({ ...prev, notes: e.target.value }))}
                  placeholder="e.g. Prefers Porsche GT models, weekend contact only, interested in private track days."
                  className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 text-slate-900"
                />
              </div>

              {/* Buttons */}
              <div className="flex items-center justify-end space-x-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2.5 text-xs font-semibold text-slate-600 hover:text-slate-800 hover:bg-slate-100 rounded-xl transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-600 to-amber-700 text-white font-semibold text-xs shadow-md shadow-amber-600/20 hover:from-amber-700 hover:to-amber-800 transition disabled:opacity-50 cursor-pointer"
                >
                  {isSubmitting ? 'Saving...' : editingCustomer ? 'Update Customer' : 'Save Customer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
