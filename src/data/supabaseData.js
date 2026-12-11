import { supabase } from './supabaseClient.js';

function unwrap(result) {
  if (result.error) throw result.error;
  return result.data;
}

const mapService = (row) => ({
  id: row.id,
  name: row.name,
  category: row.category,
  duration: row.duration_minutes,
  price: row.price,
  rating: String(row.rating),
  type: row.type,
  emoji: row.emoji,
  staff: [],
});

const mapAppointment = (row) => ({
  id: row.id,
  customerId: row.customer_id,
  customerName: row.customer_name,
  staffId: row.staff_id,
  staff: row.staff_name,
  serviceId: row.service_id,
  service: row.service_name,
  date: row.appointment_date,
  time: String(row.start_time).slice(0, 5),
  duration: row.duration_minutes,
  price: row.price,
  note: row.note,
  status: row.status,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

const mapReview = (row) => ({
  id: row.id,
  appointmentId: row.appointment_id,
  userId: row.user_id,
  userName: row.user_name,
  staffId: row.staff_id,
  staff: row.staff_name,
  serviceId: row.service_id,
  service: row.service_name,
  rating: row.rating,
  comment: row.comment,
  createdAt: row.created_at,
});

export async function loadSupabaseWorkspace(user) {
  const results = await Promise.all([
    supabase.from('services').select('*').eq('active', true).order('name'),
    supabase.from('appointments').select('*').order('appointment_date', { ascending: true }),
    supabase.from('reviews').select('*').order('created_at', { ascending: false }),
    supabase.from('favorites').select('service_id').eq('user_id', user.id),
    supabase.from('staff_schedules').select('*'),
    supabase.from('staff_services').select('*').eq('active', true),
    supabase.from('support_tickets').select('*').order('created_at', { ascending: false }),
    supabase.from('loyalty_transactions').select('*').eq('user_id', user.id).order('created_at'),
    supabase.from('notification_reads').select('notification_key').eq('user_id', user.id),
    supabase.rpc('list_available_staff'),
  ]);
  const [services, appointments, reviews, favorites, schedules, staffServices, tickets, ledger, reads, availableStaff] = results.map(unwrap);
  const scheduleMap = Object.fromEntries(schedules.map((row) => [row.staff_id, {
    startDate: row.start_date,
    endDate: row.end_date || '',
    workingDays: row.working_days || [],
    workingDates: row.working_dates || [],
    start: String(row.start_time).slice(0, 5),
    end: String(row.end_time).slice(0, 5),
  }]));
  const staffServiceMap = Object.groupBy
    ? Object.groupBy(staffServices, (row) => row.staff_id)
    : staffServices.reduce((map, row) => ({ ...map, [row.staff_id]: [...(map[row.staff_id] || []), row] }), {});
  const loyalty = {
    balance: ledger.reduce((sum, row) => sum + Number(row.points || 0), 0),
    vouchers: ledger.reduce((sum, row) => sum + Number(row.vouchers_delta || 0), 0),
    history: ledger.map((row) => ({ type: row.kind, points: row.points, label: row.label, appointmentId: row.appointment_id, createdAt: row.created_at })),
  };
  return {
    services: services.map(mapService),
    appointments: appointments.map(mapAppointment),
    reviews: reviews.map(mapReview),
    favorites: favorites.map((row) => row.service_id),
    schedules: scheduleMap,
    staffServices: Object.fromEntries(Object.entries(staffServiceMap).map(([staffId, rows]) => [staffId, rows.map((row) => row.service_id)])),
    supportTickets: tickets.map((row) => ({ id: row.id, code: `ED-${row.id.slice(0, 8).toUpperCase()}`, userId: row.user_id, userName: row.user_name, role: row.role, category: row.category, contactValue: row.contact_value, message: row.message, status: row.status, createdAt: row.created_at })),
    loyalty,
    readNotificationIds: reads.map((row) => row.notification_key),
    availableStaff: availableStaff.map((row) => ({ id: row.id, role: 'staff', status: 'active', name: row.name, branch: row.branch })),
  };
}

export async function setFavorite(userId, serviceId, shouldSave) {
  if (shouldSave) return unwrap(await supabase.from('favorites').upsert({ user_id: userId, service_id: serviceId }));
  return unwrap(await supabase.from('favorites').delete().eq('user_id', userId).eq('service_id', serviceId));
}

export async function insertAppointment(appointment, user, service) {
  const row = {
    customer_id: user.id,
    customer_name: user.name,
    staff_id: appointment.staffId || null,
    staff_name: appointment.staff,
    service_id: service?.id || appointment.serviceId || 'custom',
    service_name: appointment.service,
    appointment_date: appointment.date,
    start_time: appointment.time,
    duration_minutes: appointment.duration,
    price: appointment.price,
    note: appointment.note || '',
    status: 'pending',
  };
  return mapAppointment(unwrap(await supabase.from('appointments').insert(row).select('*').single()));
}

export async function changeAppointmentStatus(id, status) {
  return mapAppointment(unwrap(await supabase.from('appointments').update({ status, updated_at: new Date().toISOString() }).eq('id', id).select('*').single()));
}

export async function saveProfileCloud(userId, profile) {
  const row = { name: profile.name, email: profile.email || '', phone: profile.phone, branch: profile.branch || '', avatar_url: profile.avatar || '', updated_at: new Date().toISOString() };
  return unwrap(await supabase.from('profiles').update(row).eq('id', userId).select('*').single());
}

export async function saveServiceCatalogCloud(next, previous) {
  const rows = next.map((service) => ({ id: service.id, name: service.name, category: service.category, duration_minutes: service.duration, price: service.price, rating: Number(service.rating) || 5, type: service.type || 'skin', emoji: service.emoji || '', active: true }));
  if (rows.length) unwrap(await supabase.from('services').upsert(rows));
  const retained = new Set(next.map((service) => service.id));
  const removed = previous.filter((service) => !retained.has(service.id)).map((service) => service.id);
  if (removed.length) unwrap(await supabase.from('services').delete().in('id', removed));
}

export async function insertReviewCloud(review) {
  const row = {
    appointment_id: review.appointmentId,
    user_id: review.userId,
    user_name: review.userName,
    staff_id: review.staffId || null,
    staff_name: review.staff,
    service_id: review.serviceId || 'custom',
    service_name: review.service,
    rating: review.rating,
    comment: review.comment || '',
  };
  return mapReview(unwrap(await supabase.from('reviews').insert(row).select('*').single()));
}

export async function insertSupportTicketCloud(ticket) {
  const row = { user_id: ticket.userId, user_name: ticket.userName, role: ticket.role, category: ticket.category, contact_value: ticket.contactValue, message: ticket.message };
  const saved = unwrap(await supabase.from('support_tickets').insert(row).select('*').single());
  return { id: saved.id, code: `ED-${saved.id.slice(0, 8).toUpperCase()}`, userId: saved.user_id, userName: saved.user_name, role: saved.role, category: saved.category, contactValue: saved.contact_value, message: saved.message, status: saved.status, createdAt: saved.created_at };
}

export async function resolveSupportTicketCloud(id) {
  return unwrap(await supabase.from('support_tickets').update({ status: 'resolved', resolved_at: new Date().toISOString() }).eq('id', id));
}

export async function saveStaffScheduleCloud(staffId, schedule) {
  const row = { staff_id: staffId, start_date: schedule.startDate, end_date: schedule.endDate || null, working_days: schedule.workingDays, working_dates: schedule.workingDates || [], start_time: schedule.start, end_time: schedule.end, updated_at: new Date().toISOString() };
  return unwrap(await supabase.from('staff_schedules').upsert(row));
}

export async function listStaffSchedulesCloud() {
  const rows = unwrap(await supabase.from('staff_schedules').select('*'));
  return Object.fromEntries(rows.map((row) => [row.staff_id, {
    startDate: row.start_date,
    endDate: row.end_date || '',
    workingDays: row.working_days || [],
    workingDates: row.working_dates || [],
    start: String(row.start_time).slice(0, 5),
    end: String(row.end_time).slice(0, 5),
  }]));
}

export async function listProfilesCloud() {
  return unwrap(await supabase.from('profiles').select('*').order('created_at', { ascending: false })).map((row) => ({ id: row.id, role: row.role, status: row.status, name: row.name, email: row.email, phone: row.phone, branch: row.branch, avatar: row.avatar_url, createdAt: row.created_at }));
}

export async function decideStaffApplicationCloud(userId, status) {
  return unwrap(await supabase.rpc('review_staff_signup', { target_user: userId, decision: status }));
}

export async function saveStaffServicesCloud(staffId, serviceIds) {
  unwrap(await supabase.from('staff_services').delete().eq('staff_id', staffId));
  if (serviceIds.length) unwrap(await supabase.from('staff_services').insert(serviceIds.map((serviceId) => ({ staff_id: staffId, service_id: serviceId, active: true }))));
}

export async function saveLoyaltyTransactionCloud({ userId, appointmentId, kind = 'earned', points, vouchersDelta = 0, label }) {
  const row = { user_id: userId, appointment_id: appointmentId || null, kind, points, vouchers_delta: vouchersDelta, label };
  return unwrap(await supabase.from('loyalty_transactions').insert(row));
}

export async function markNotificationsReadCloud(userId, notificationIds) {
  if (!notificationIds.length) return;
  unwrap(await supabase.from('notification_reads').upsert(notificationIds.map((notification_key) => ({ user_id: userId, notification_key })), { onConflict: 'user_id,notification_key' }));
}

export async function redeemVoucherCloud() {
  return unwrap(await supabase.rpc('redeem_edenspa_voucher'));
}
