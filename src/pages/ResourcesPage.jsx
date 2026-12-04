import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { supabase } from '../utils/supabaseClient';
import {
  RESOURCE_TYPES,
  fetchResources,
  createResource,
  updateResource,
  deleteResource,
} from '../utils/resourceService';
import Sidebar from '../components/Sidebar';
import MobileNav from '../components/MobileNav';

const TYPE_META = {
  Ambulance: { icon: 'fa-truck-medical', bg: 'bg-red-50 text-red-600 border-red-100' },
  'Fire Engine': { icon: 'fa-fire-extinguisher', bg: 'bg-orange-50 text-orange-600 border-orange-100' },
  'Police Unit': { icon: 'fa-shield-halved', bg: 'bg-blue-50 text-blue-600 border-blue-100' },
  'Rescue Team': { icon: 'fa-life-ring', bg: 'bg-emerald-50 text-emerald-600 border-emerald-100' },
  'Medical Supplies': { icon: 'fa-kit-medical', bg: 'bg-purple-50 text-purple-600 border-purple-100' },
};

const STATUS_BADGE = {
  available: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  deployed: 'bg-amber-50 text-amber-700 border-amber-200',
  unavailable: 'bg-gray-100 text-gray-600 border-gray-200',
};

export default function ResourcesPage() {
  const [resources, setResources] = useState([]);
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [usingLocalFallback, setUsingLocalFallback] = useState(false);

  const [typeFilter, setTypeFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('all');

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [newUnit, setNewUnit] = useState({
    name: '',
    type: 'Ambulance',
    callsign: '',
    station: '',
    capacity: '',
  });
  const [submitting, setSubmitting] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [resResult, ticketResult] = await Promise.all([
        fetchResources(),
        supabase
          .from('tickets')
          .select('id, title, location, level, status')
          .order('created_at', { ascending: false }),
      ]);

      setResources(resResult.resources);
      setUsingLocalFallback(resResult.usingLocalFallback);
      if (!ticketResult.error && ticketResult.data) {
        setTickets(ticketResult.data);
      }
    } catch (err) {
      console.error('Error loading resources:', err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();

    const channel = supabase
      .channel('resources-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'resources' }, () => {
        loadData();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [loadData]);

  const activeTickets = useMemo(
    () => tickets.filter((t) => t.status !== 'resolved'),
    [tickets]
  );

  const ticketMap = useMemo(() => {
    const map = {};
    tickets.forEach((t) => {
      map[t.id] = t;
    });
    return map;
  }, [tickets]);

  const stats = useMemo(() => {
    const total = resources.length;
    const available = resources.filter((r) => r.status === 'available').length;
    const deployed = resources.filter((r) => r.status === 'deployed').length;
    const unavailable = resources.filter((r) => r.status === 'unavailable').length;
    const operational = total - unavailable;
    const utilization = operational > 0 ? Math.round((deployed / operational) * 100) : 0;
    return { total, available, deployed, unavailable, utilization };
  }, [resources]);

  const filteredResources = useMemo(() => {
    return resources.filter((r) => {
      const matchesType = typeFilter === 'All' || r.type === typeFilter;
      const matchesStatus = statusFilter === 'all' || r.status === statusFilter;
      return matchesType && matchesStatus;
    });
  }, [resources, typeFilter, statusFilter]);

  const handleCreateUnit = async (e) => {
    e.preventDefault();
    if (!newUnit.name.trim()) return;
    setSubmitting(true);
    try {
      await createResource(newUnit);
      setNewUnit({ name: '', type: 'Ambulance', callsign: '', station: '', capacity: '' });
      setIsAddModalOpen(false);
      await loadData();
    } catch (err) {
      console.error('Failed to add resource:', err.message);
      alert('Could not create resource.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAssignToTicket = async (resourceId, ticketId) => {
    if (!ticketId) return;
    try {
      await updateResource(resourceId, {
        status: 'deployed',
        assigned_ticket_id: ticketId,
      });
      await loadData();
    } catch (err) {
      console.error('Failed to assign resource:', err.message);
    }
  };

  const handleStatusChange = async (resourceId, nextStatus) => {
    try {
      await updateResource(resourceId, {
        status: nextStatus,
        assigned_ticket_id: nextStatus === 'deployed' ? undefined : null,
      });
      await loadData();
    } catch (err) {
      console.error('Failed to update status:', err.message);
    }
  };

  const handleDelete = async (resourceId) => {
    if (!window.confirm('Remove this unit from the EOC registry?')) return;
    try {
      await deleteResource(resourceId);
      await loadData();
    } catch (err) {
      console.error('Failed to delete resource:', err.message);
    }
  };

  return (
    <div className="h-screen w-full flex flex-col md:flex-row overflow-hidden text-gray-900 antialiased p-2 md:p-4 gap-4 bg-[#F6F7F5]">
      <Sidebar />
      <MobileNav />

      <main className="flex-1 flex flex-col overflow-y-auto scrollbar-hide pb-20 md:pb-4 pr-1 gap-4">
        {/* Header */}
        <header className="bg-white rounded-[2rem] p-5 md:p-6 shadow-sm border border-gray-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shrink-0">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="w-2 h-2 rounded-full bg-[#A3E635] animate-pulse"></span>
              <span className="text-[10px] font-mono uppercase tracking-widest text-gray-400 font-bold">
                EOC Logistics &amp; Fleet {usingLocalFallback ? '· Demo Store' : '· Live Sync'}
              </span>
            </div>
            <h1 className="text-xl md:text-2xl font-bold text-gray-900 tracking-tight">
              Emergency Resource Management
            </h1>
          </div>

          <button
            onClick={() => setIsAddModalOpen(true)}
            className="bg-[#0F1C23] text-[#A3E635] hover:bg-slate-800 px-5 py-3 rounded-full text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 shadow-md transition-transform hover:-translate-y-0.5 shrink-0"
          >
            <i className="fa-solid fa-plus"></i> Add Resource Unit
          </button>
        </header>

        {/* KPI Cards */}
        <section className="grid grid-cols-2 lg:grid-cols-5 gap-3 md:gap-4 shrink-0">
          <div className="bg-white rounded-[1.5rem] p-4 md:p-5 border border-gray-100 shadow-sm">
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">Total Fleet</p>
            <p className="text-2xl md:text-3xl font-bold text-gray-900">{stats.total}</p>
          </div>
          <div className="bg-white rounded-[1.5rem] p-4 md:p-5 border border-emerald-100 shadow-sm">
            <p className="text-[10px] font-bold text-emerald-600 uppercase tracking-widest mb-1">Available</p>
            <p className="text-2xl md:text-3xl font-bold text-emerald-600">{stats.available}</p>
          </div>
          <div className="bg-white rounded-[1.5rem] p-4 md:p-5 border border-amber-100 shadow-sm">
            <p className="text-[10px] font-bold text-amber-600 uppercase tracking-widest mb-1">Deployed</p>
            <p className="text-2xl md:text-3xl font-bold text-amber-600">{stats.deployed}</p>
          </div>
          <div className="bg-white rounded-[1.5rem] p-4 md:p-5 border border-gray-100 shadow-sm">
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">Unavailable</p>
            <p className="text-2xl md:text-3xl font-bold text-gray-500">{stats.unavailable}</p>
          </div>
          <div className="col-span-2 lg:col-span-1 bg-[#0F1C23] text-white rounded-[1.5rem] p-4 md:p-5 shadow-sm flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Utilization</p>
              <span className="text-xs font-bold text-[#A3E635]">{stats.utilization}%</span>
            </div>
            <div className="w-full h-2 bg-white/10 rounded-full overflow-hidden mt-3">
              <div
                className="h-full bg-[#A3E635] rounded-full transition-all duration-500"
                style={{ width: `${stats.utilization}%` }}
              ></div>
            </div>
          </div>
        </section>

        {/* Filters */}
        <section className="bg-white rounded-[1.5rem] p-4 border border-gray-100 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-3 shrink-0">
          <div className="flex flex-wrap gap-2">
            {['All', ...RESOURCE_TYPES].map((type) => (
              <button
                key={type}
                onClick={() => setTypeFilter(type)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-colors ${
                  typeFilter === type
                    ? 'bg-[#0F1C23] text-[#A3E635]'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              >
                {type}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            {['all', 'available', 'deployed', 'unavailable'].map((st) => (
              <button
                key={st}
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1.5 rounded-full text-[11px] font-bold uppercase tracking-wider transition-colors ${
                  statusFilter === st
                    ? 'bg-[#A3E635] text-[#0F1C23]'
                    : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </section>

        {/* Resource Cards */}
        {loading ? (
          <div className="flex-1 flex items-center justify-center py-12 text-gray-400 text-sm font-mono">
            <i className="fa-solid fa-circle-notch fa-spin mr-2"></i> Loading EOC resources...
          </div>
        ) : filteredResources.length === 0 ? (
          <div className="bg-white rounded-[2rem] p-12 text-center border border-gray-100">
            <i className="fa-solid fa-truck-medical text-3xl text-gray-300 mb-3"></i>
            <p className="text-sm font-bold text-gray-600">No resources match the selected filters.</p>
          </div>
        ) : (
          <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filteredResources.map((res) => {
              const meta = TYPE_META[res.type] || TYPE_META.Ambulance;
              const badgeClass = STATUS_BADGE[res.status] || STATUS_BADGE.available;
              const assignedTicket = res.assigned_ticket_id ? ticketMap[res.assigned_ticket_id] : null;

              return (
                <div
                  key={res.id}
                  className="bg-white rounded-[1.75rem] p-5 border border-gray-100 shadow-sm flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3 mb-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className={`w-10 h-10 rounded-2xl border flex items-center justify-center shrink-0 ${meta.bg}`}>
                          <i className={`fa-solid ${meta.icon}`}></i>
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            {res.callsign && (
                              <span className="text-[10px] font-mono font-bold bg-gray-100 text-gray-700 px-2 py-0.5 rounded">
                                {res.callsign}
                              </span>
                            )}
                            <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider truncate">
                              {res.type}
                            </span>
                          </div>
                          <h3 className="text-sm md:text-base font-bold text-gray-900 truncate mt-0.5">
                            {res.name}
                          </h3>
                        </div>
                      </div>

                      <span className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full border shrink-0 ${badgeClass}`}>
                        {res.status}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-xs bg-gray-50 p-3 rounded-xl border border-gray-100">
                      <div>
                        <p className="text-[9px] font-bold text-gray-400 uppercase tracking-widest">Station</p>
                        <p className="font-semibold text-gray-700 truncate">{res.station || 'Central EOC'}</p>
                      </div>
                      <div>
                        <p className="text-[9px] font-bold text-gray-400 uppercase tracking-widest">Capacity</p>
                        <p className="font-semibold text-gray-700 truncate">{res.capacity || 'Standard'}</p>
                      </div>
                    </div>

                    {res.status === 'deployed' && (
                      <div className="mt-3 bg-amber-50/70 border border-amber-200/70 rounded-xl p-2.5 text-xs">
                        <p className="text-[9px] font-bold text-amber-700 uppercase tracking-widest mb-0.5">
                          Assigned Incident
                        </p>
                        <p className="font-bold text-gray-900 truncate">
                          {assignedTicket
                            ? `L${assignedTicket.level} · ${assignedTicket.title || assignedTicket.location}`
                            : 'Active Field Deployment'}
                        </p>
                      </div>
                    )}
                  </div>

                  <div className="pt-3 border-t border-gray-100 flex flex-col gap-2">
                    {res.status === 'available' && activeTickets.length > 0 && (
                      <select
                        defaultValue=""
                        onChange={(e) => handleAssignToTicket(res.id, e.target.value)}
                        className="w-full text-xs font-semibold bg-gray-50 hover:bg-gray-100 text-gray-800 border border-gray-200 rounded-xl px-3.5 py-2.5 cursor-pointer focus:outline-none focus:border-[#0F1C23] transition-colors"
                      >
                        <option value="" disabled className="text-gray-400 bg-white">
                          Assign to active incident...
                        </option>
                        {activeTickets.map((t) => (
                          <option key={t.id} value={t.id} className="text-gray-900 bg-white">
                            L{t.level} — {t.title || t.location}
                          </option>
                        ))}
                      </select>
                    )}

                    <div className="flex items-center justify-between gap-2">
                      {res.status !== 'available' ? (
                        <button
                          onClick={() => handleStatusChange(res.id, 'available')}
                          className="flex-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 py-1.5 px-3 rounded-xl text-[11px] font-bold transition-colors"
                        >
                          <i className="fa-solid fa-rotate-left mr-1"></i> Release / Available
                        </button>
                      ) : (
                        <button
                          onClick={() => handleStatusChange(res.id, 'unavailable')}
                          className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-600 py-1.5 px-3 rounded-xl text-[11px] font-bold transition-colors"
                        >
                          Mark Unavailable
                        </button>
                      )}

                      <button
                        onClick={() => handleDelete(res.id)}
                        title="Delete unit"
                        className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-xl transition-colors"
                      >
                        <i className="fa-solid fa-trash-can text-xs"></i>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </section>
        )}
      </main>

      {/* Add Resource Modal */}
      {isAddModalOpen && (
        <div
          onClick={() => setIsAddModalOpen(false)}
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[9999] flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-[2rem] w-full max-w-md p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-lg font-bold text-gray-900">Register EOC Resource</h2>
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="text-gray-400 hover:text-gray-700 text-lg"
              >
                <i className="fa-solid fa-xmark"></i>
              </button>
            </div>

            <form onSubmit={handleCreateUnit} className="space-y-4">
              <div>
                <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-1">
                  Unit Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. ALS Ambulance Unit 3"
                  value={newUnit.name}
                  onChange={(e) => setNewUnit({ ...newUnit, name: e.target.value })}
                  className="w-full border border-gray-200 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#0F1C23]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-1">
                    Resource Type
                  </label>
                  <select
                    value={newUnit.type}
                    onChange={(e) => setNewUnit({ ...newUnit, type: e.target.value })}
                    className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-[#0F1C23]"
                  >
                    {RESOURCE_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-1">
                    Callsign
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. MED-105"
                    value={newUnit.callsign}
                    onChange={(e) => setNewUnit({ ...newUnit, callsign: e.target.value })}
                    className="w-full border border-gray-200 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#0F1C23]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-1">
                    Station / Base
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Midtown Hub"
                    value={newUnit.station}
                    onChange={(e) => setNewUnit({ ...newUnit, station: e.target.value })}
                    className="w-full border border-gray-200 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#0F1C23]"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-1">
                    Capacity / Gear
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. 4 Crew / Trauma"
                    value={newUnit.capacity}
                    onChange={(e) => setNewUnit({ ...newUnit, capacity: e.target.value })}
                    className="w-full border border-gray-200 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#0F1C23]"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full bg-[#0F1C23] text-[#A3E635] py-3 rounded-full text-sm font-bold hover:bg-slate-800 transition-colors disabled:opacity-60"
              >
                {submitting ? 'Registering...' : 'Add Resource to Fleet'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
