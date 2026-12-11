import { services } from './services.js';

export const roles = { customer: 'Khách hàng', staff: 'Chuyên viên / Chủ cơ sở', admin: 'Quản trị viên' };
export const accountStorageKey = 'edenspa_accounts_v1';
export const favoriteStorageKey = 'edenspa_favorites_v1';
export const readReviewsStorageKey = 'edenspa_read_reviews_v1';
export const serviceCatalogStorageKey = 'edenspa_service_catalog_v1';
export const supportStorageKey = 'edenspa_support_tickets_v1';
export const loyaltyStorageKey = 'edenspa_loyalty_v1';
export const staffServicesStorageKey = 'edenspa_staff_services_v1';
export const branchOptions = ['EdenSpa · An Nhiên Beauty House', 'EdenSpa · Quận 3', 'EdenSpa · Quận 12'];
export const money = (value) => new Intl.NumberFormat('vi-VN').format(value) + '₫';
export const readServiceCatalog = () => {
  try { const stored = JSON.parse(localStorage.getItem(serviceCatalogStorageKey) || 'null'); return Array.isArray(stored) ? stored : services; }
  catch { return services; }
};
export const dateOffset = (offset) => { const date = new Date(); date.setDate(date.getDate() + offset); return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`; };
export const enumerateScheduleDates = (start, end) => {
  if (!start || !end || end < start) return [];
  const dates = [];
  const cursor = new Date(`${start}T00:00:00`);
  const last = new Date(`${end}T00:00:00`);
  while (cursor <= last && dates.length < 366) {
    dates.push(`${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, '0')}-${String(cursor.getDate()).padStart(2, '0')}`);
    cursor.setDate(cursor.getDate() + 1);
  }
  return dates;
};
export const normalizeStaffSchedule = (saved = {}) => {
  const schedule = { workingDays: [1, 2, 3, 4, 5, 6], start: '09:00', end: '20:00', startDate: dateOffset(0), endDate: '', ...saved };
  if (schedule.endDate && !Array.isArray(schedule.workingDates)) schedule.workingDates = enumerateScheduleDates(schedule.startDate, schedule.endDate).filter((date) => schedule.workingDays.includes(new Date(`${date}T00:00:00`).getDay()));
  return schedule;
};
export const seedAppointments = [
  { id: 1, service: 'Chăm sóc da chuyên sâu', staff: 'Mai Anh', date: dateOffset(1), time: '10:30', status: 'confirmed', price: 650000 },
  { id: 2, service: 'Massage thư giãn Aroma', staff: 'Thảo Vy', date: dateOffset(3), time: '14:30', status: 'pending', price: 490000 },
];
export const readAppointments = () => {
  try {
    const stored = localStorage.getItem('edenspa_appointments');
    if (!stored) return seedAppointments;
    const appointments = JSON.parse(stored);
    if (!Array.isArray(appointments)) return seedAppointments;
    const accounts = JSON.parse(localStorage.getItem(accountStorageKey) || '[]');
    const legacyOwner = accounts.find((account) => account.role === 'customer');
    if (!legacyOwner) return appointments;
    let changed = false;
    const migrated = appointments.map((appointment) => {
      if (appointment.customerId || [1, 2].includes(appointment.id)) return appointment;
      changed = true;
      return { ...appointment, customerId: legacyOwner.id, customerName: legacyOwner.name };
    });
    if (changed) localStorage.setItem('edenspa_appointments', JSON.stringify(migrated));
    return migrated;
  }
  catch { return seedAppointments; }
};
export const readFavoriteServiceIds = (userId) => {
  if (!userId) return [];
  try { const records = JSON.parse(localStorage.getItem(favoriteStorageKey) || '{}'); return Array.isArray(records[userId]) ? records[userId] : []; }
  catch { return []; }
};
export const readReviews = () => {
  try { return JSON.parse(localStorage.getItem('edenspa_reviews_v1') || '[]'); }
  catch { return []; }
};
export const readStaffSchedules = () => {
  try { const value = JSON.parse(localStorage.getItem('edenspa_staff_schedules_v1') || '{}'); return value && typeof value === 'object' ? value : {}; }
  catch { return {}; }
};
export const readSupportTickets = () => {
  try { return JSON.parse(localStorage.getItem(supportStorageKey) || '[]'); }
  catch { return []; }
};
export const readStaffServiceMap = () => {
  try { return JSON.parse(localStorage.getItem(staffServicesStorageKey) || '{}'); }
  catch { return {}; }
};
export const defaultLoyalty = (role = 'customer') => ({ balance: role === 'customer' ? 320 : 0, vouchers: 0, history: [] });
export const readLoyalty = (user) => {
  if (!user?.id) return defaultLoyalty(user?.role);
  try {
    const ledger = JSON.parse(localStorage.getItem(loyaltyStorageKey) || '{}');
    return ledger[user.id] || defaultLoyalty(user.role);
  } catch { return defaultLoyalty(user.role); }
};
export const writeLoyalty = (userId, record) => {
  const ledger = JSON.parse(localStorage.getItem(loyaltyStorageKey) || '{}');
  ledger[userId] = record;
  localStorage.setItem(loyaltyStorageKey, JSON.stringify(ledger));
};

export const roleCards = [
  { id: 'customer', icon: '♡', title: 'Khách hàng', description: 'Khám phá dịch vụ, đặt lịch và theo dõi liệu trình.', badge: 'ĐẶT LỊCH LÀM ĐẸP' },
  { id: 'staff', icon: '✦', title: 'Chuyên viên', description: 'Quản lý lịch làm việc và chăm sóc khách hàng.', badge: 'KHÔNG GIAN CHUYÊN VIÊN' },
  { id: 'admin', icon: '⌘', title: 'Quản trị viên', description: 'Theo dõi vận hành và quản lý toàn hệ thống.', badge: 'TRUNG TÂM QUẢN TRỊ' },
];

export const normalizeText = (value) => String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
