import { supabase } from './supabaseClient';

const LOCAL_RESOURCES_KEY = 'crisis_grid_demo_resources';

export const RESOURCE_TYPES = [
  'Ambulance',
  'Fire Engine',
  'Police Unit',
  'Rescue Team',
  'Medical Supplies',
];

const SEED_RESOURCES = [
  {
    id: 'res-001',
    name: 'ALS Ambulance Unit 1',
    type: 'Ambulance',
    callsign: 'MED-101',
    status: 'available',
    assigned_ticket_id: null,
    station: 'Central Trauma Hub',
    capacity: '2 Critical / 4 Seated',
  },
  {
    id: 'res-002',
    name: 'ALS Ambulance Unit 2',
    type: 'Ambulance',
    callsign: 'MED-104',
    status: 'available',
    assigned_ticket_id: null,
    station: 'Northside Station',
    capacity: '2 Critical / 4 Seated',
  },
  {
    id: 'res-003',
    name: 'Heavy Rescue Engine 4',
    type: 'Fire Engine',
    callsign: 'ENG-04',
    status: 'available',
    assigned_ticket_id: null,
    station: 'Downtown Firehouse',
    capacity: '1500 GPM Pump + Jaws',
  },
  {
    id: 'res-004',
    name: 'HAZMAT Containment Rig',
    type: 'Fire Engine',
    callsign: 'HAZ-02',
    status: 'available',
    assigned_ticket_id: null,
    station: 'Industrial Sector 4',
    capacity: 'Level-A Suits & Foam',
  },
  {
    id: 'res-005',
    name: 'Rapid Response Squad A',
    type: 'Police Unit',
    callsign: 'PD-21',
    status: 'available',
    assigned_ticket_id: null,
    station: 'Metro Precinct 1',
    capacity: '2 Officers / Perimeter',
  },
  {
    id: 'res-006',
    name: 'Urban Search & Rescue',
    type: 'Rescue Team',
    callsign: 'USAR-7',
    status: 'available',
    assigned_ticket_id: null,
    station: 'Riverfront Depot',
    capacity: '6 Techs + Thermal',
  },
  {
    id: 'res-007',
    name: 'Mobile Trauma Kit Alpha',
    type: 'Medical Supplies',
    callsign: 'SUP-09',
    status: 'available',
    assigned_ticket_id: null,
    station: 'Central Warehouse',
    capacity: '50 Triage Packs',
  },
  {
    id: 'res-008',
    name: 'Marine Rescue Boat 2',
    type: 'Rescue Team',
    callsign: 'MAR-02',
    status: 'unavailable',
    assigned_ticket_id: null,
    station: 'Pier 12 Dock',
    capacity: 'Maintenance Check',
  },
];

function isMissingTableError(error) {
  if (!error) return false;
  const msg = (error.message || '').toLowerCase();
  return (
    error.code === '42P01' ||
    error.code === 'PGRST205' ||
    msg.includes('could not find the table') ||
    msg.includes('does not exist')
  );
}

function getLocalResources() {
  try {
    const raw = localStorage.getItem(LOCAL_RESOURCES_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // ignore storage errors
  }
  localStorage.setItem(LOCAL_RESOURCES_KEY, JSON.stringify(SEED_RESOURCES));
  return SEED_RESOURCES;
}

function saveLocalResources(items) {
  try {
    localStorage.setItem(LOCAL_RESOURCES_KEY, JSON.stringify(items));
  } catch {
    // ignore storage errors
  }
}

export async function fetchResources() {
  const { data, error } = await supabase
    .from('resources')
    .select('*')
    .order('created_at', { ascending: false });

  if (!error) {
    return { resources: data || [], usingLocalFallback: false };
  }

  if (isMissingTableError(error)) {
    return { resources: getLocalResources(), usingLocalFallback: true };
  }

  throw error;
}

export async function createResource(payload) {
  const record = {
    name: payload.name.trim(),
    type: payload.type,
    callsign: payload.callsign?.trim() || '',
    station: payload.station?.trim() || '',
    capacity: payload.capacity?.trim() || '',
    status: payload.status || 'available',
    assigned_ticket_id: null,
  };

  const { data, error } = await supabase
    .from('resources')
    .insert([record])
    .select()
    .single();

  if (!error) {
    return { resource: data, usingLocalFallback: false };
  }

  if (isMissingTableError(error)) {
    const current = getLocalResources();
    const localRecord = {
      ...record,
      id: `res-${Date.now()}`,
      created_at: new Date().toISOString(),
    };
    const updated = [localRecord, ...current];
    saveLocalResources(updated);
    return { resource: localRecord, usingLocalFallback: true };
  }

  throw error;
}

export async function updateResource(id, patch) {
  const { data, error } = await supabase
    .from('resources')
    .update(patch)
    .eq('id', id)
    .select()
    .single();

  if (!error) {
    return { resource: data, usingLocalFallback: false };
  }

  if (isMissingTableError(error)) {
    const current = getLocalResources();
    let updatedItem = null;
    const updated = current.map((item) => {
      if (item.id === id) {
        updatedItem = { ...item, ...patch };
        return updatedItem;
      }
      return item;
    });
    saveLocalResources(updated);
    return { resource: updatedItem, usingLocalFallback: true };
  }

  throw error;
}

export async function deleteResource(id) {
  const { error } = await supabase.from('resources').delete().eq('id', id);

  if (!error) {
    return { usingLocalFallback: false };
  }

  if (isMissingTableError(error)) {
    const current = getLocalResources();
    saveLocalResources(current.filter((item) => item.id !== id));
    return { usingLocalFallback: true };
  }

  throw error;
}

export async function releaseResourcesForTicket(ticketId) {
  const { error } = await supabase
    .from('resources')
    .update({ status: 'available', assigned_ticket_id: null })
    .eq('assigned_ticket_id', ticketId);

  if (!error) {
    return { usingLocalFallback: false };
  }

  if (isMissingTableError(error)) {
    const current = getLocalResources();
    const updated = current.map((item) =>
      item.assigned_ticket_id === ticketId
        ? { ...item, status: 'available', assigned_ticket_id: null }
        : item
    );
    saveLocalResources(updated);
    return { usingLocalFallback: true };
  }

  throw error;
}
