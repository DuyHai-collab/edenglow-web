import { useEffect, useMemo, useState } from 'react';
import BookingModal from './components/BookingModal.jsx';
import { navItems } from './data/services.js';
import { restoreSupabaseAccount, signOutSupabaseAccount } from './data/supabaseAuth.js';
import { isSupabaseConfigured } from './data/supabaseClient.js';
import { changeAppointmentStatus, insertAppointment, insertReviewCloud, insertSupportTicketCloud, listProfilesCloud, loadSupabaseWorkspace, markNotificationsReadCloud, resolveSupportTicketCloud, saveProfileCloud, saveServiceCatalogCloud, setFavorite } from './data/supabaseData.js';
import { roles, accountStorageKey, favoriteStorageKey, readReviewsStorageKey, serviceCatalogStorageKey, supportStorageKey, loyaltyStorageKey, staffServicesStorageKey, branchOptions, money, readServiceCatalog, dateOffset, enumerateScheduleDates, normalizeStaffSchedule, seedAppointments, readAppointments, readFavoriteServiceIds, readReviews, readStaffSchedules, readSupportTickets, readStaffServiceMap, defaultLoyalty, readLoyalty, writeLoyalty, roleCards } from './data/appData.js';
import { PasswordField, ProfilePage, ServiceCatalog, FavoriteServicesPage, ReviewCenter, ReviewManagement, SupportModal, SupportCenter, StaffServicesPage, StaffCustomersPage, AdminAccountsPage, PendingBranchesPage, CategoryPicker, AdminServiceCatalogPage, AuthPortal, AppointmentRow, CustomerDashboard, StaffWorkSchedulePage, StaffDashboard, RevenueReport, StaffScheduleAdminPage, AdminDashboard } from './components/AppPages.jsx';
export default function App() {
  const [currentUser, setCurrentUser] = useState(() => {
    if (isSupabaseConfigured) return null;
    try { return JSON.parse(localStorage.getItem('edenspa_session_v1') || 'null'); }
    catch { return null; }
  });
  const [authLoading, setAuthLoading] = useState(isSupabaseConfigured);
  const [workspaceLoading, setWorkspaceLoading] = useState(false);
  const [cloudPendingStaffCount, setCloudPendingStaffCount] = useState(0);
  const [loyalty, setLoyalty] = useState(() => {
    try { return readLoyalty(JSON.parse(localStorage.getItem('edenspa_session_v1') || 'null')); }
    catch { return defaultLoyalty(); }
  });
  const role = currentUser?.role || 'customer';
  const [serviceCatalog, setServiceCatalog] = useState(readServiceCatalog);
  const [favoriteServiceIds, setFavoriteServiceIds] = useState(() => readFavoriteServiceIds(currentUser?.id));
  const [staffSchedules, setStaffSchedules] = useState(readStaffSchedules);
  useEffect(() => {
    const refreshSchedules = () => setStaffSchedules(readStaffSchedules());
    window.addEventListener('storage', refreshSchedules);
    window.addEventListener('edenspa_staff_schedules_updated', refreshSchedules);
    return () => { window.removeEventListener('storage', refreshSchedules); window.removeEventListener('edenspa_staff_schedules_updated', refreshSchedules); };
  }, []);
  const [page, setPage] = useState('Tổng quan');
  const [bookingService, setBookingService] = useState(null);
  const [appointments, setAppointments] = useState(readAppointments);
  const scopedAppointments = role === 'customer'
    ? appointments.filter((item) => item.customerId === currentUser?.id)
    : role === 'staff'
      ? appointments.filter((item) => item.staffId === currentUser?.id || (!item.staffId && item.staff === currentUser?.name))
      : appointments;
  const [reviews, setReviews] = useState(readReviews);
  const [readStaffReviewIds, setReadStaffReviewIds] = useState(() => { try { const all = JSON.parse(localStorage.getItem(readReviewsStorageKey) || '{}'); return Array.isArray(all[currentUser?.id]) ? all[currentUser.id] : []; } catch { return []; } });
  const [supportTickets, setSupportTickets] = useState(readSupportTickets);
  const [supportOpen, setSupportOpen] = useState(false);
  const [toast, setToast] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [readNotificationIds, setReadNotificationIds] = useState(() => {
    if (isSupabaseConfigured) return [];
    try { return JSON.parse(localStorage.getItem('edenspa_read_notifications_v1') || '[]'); }
    catch { return []; }
  });
  useEffect(() => {
    if (!isSupabaseConfigured) return undefined;
    let active = true;
    restoreSupabaseAccount()
      .then((account) => { if (active) setCurrentUser(account); })
      .catch((error) => { console.error('Could not restore Supabase session:', error); if (active) setToast('Không thể tải phiên đăng nhập Supabase.'); })
      .finally(() => { if (active) setAuthLoading(false); });
    return () => { active = false; };
  }, []);
  useEffect(() => {
    if (!isSupabaseConfigured || !currentUser) return undefined;
    let active = true;
    setWorkspaceLoading(true);
    loadSupabaseWorkspace(currentUser)
      .then((workspace) => {
        if (!active) return;
        if (workspace.services.length) setServiceCatalog(workspace.services);
        setAppointments(workspace.appointments);
        setReviews(workspace.reviews);
        setFavoriteServiceIds(workspace.favorites);
        setStaffSchedules(workspace.schedules);
        setSupportTickets(workspace.supportTickets);
        setLoyalty(workspace.loyalty);
        setReadNotificationIds(workspace.readNotificationIds);
        try {
          localStorage.setItem('edenspa_staff_services_v1', JSON.stringify(workspace.staffServices));
          localStorage.setItem('edenspa_staff_schedules_v1', JSON.stringify(workspace.schedules));
          localStorage.setItem(accountStorageKey, JSON.stringify(workspace.availableStaff));
        } catch { /* Cloud data remains available in memory through the loaded workspace. */ }
      })
      .catch((error) => { console.error('Could not load Supabase workspace:', error); if (active) setToast('Không thể tải dữ liệu dùng chung. Kiểm tra schema và quyền Supabase.'); })
      .finally(() => { if (active) setWorkspaceLoading(false); });
    return () => { active = false; };
  }, [currentUser?.id]);
  useEffect(() => {
    if (!isSupabaseConfigured || role !== 'admin') return undefined;
    let active = true;
    listProfilesCloud().then((profiles) => { if (active) setCloudPendingStaffCount(profiles.filter((profile) => profile.role === 'staff' && profile.status === 'pending').length); }).catch((error) => console.error('Could not load pending account count:', error));
    return () => { active = false; };
  }, [role, currentUser?.id]);
  const toggleSidebar = () => {
    if (window.matchMedia('(max-width: 760px)').matches) setMenuOpen((open) => !open);
    else setSidebarCollapsed((collapsed) => !collapsed);
  };
  const notification = (message) => { setToast(message); window.setTimeout(() => setToast(''), 2600); };
  const saveAppointments = (next) => { setAppointments(next); localStorage.setItem('edenspa_appointments', JSON.stringify(next)); };
  const toggleFavorite = async (serviceId) => {
    const shouldSave = !favoriteServiceIds.includes(serviceId);
    const next = shouldSave ? [...favoriteServiceIds, serviceId] : favoriteServiceIds.filter((id) => id !== serviceId);
    try {
      if (isSupabaseConfigured) await setFavorite(currentUser.id, serviceId, shouldSave);
      else { const records = JSON.parse(localStorage.getItem(favoriteStorageKey) || '{}'); records[currentUser.id] = next; localStorage.setItem(favoriteStorageKey, JSON.stringify(records)); }
      setFavoriteServiceIds(next);
    } catch { notification('Không thể lưu danh sách yêu thích. Kiểm tra kết nối và quyền dữ liệu.'); }
  };
  const saveServiceCatalog = async (next) => {
    try {
      if (isSupabaseConfigured) await saveServiceCatalogCloud(next, serviceCatalog);
      else localStorage.setItem(serviceCatalogStorageKey, JSON.stringify(next));
      setServiceCatalog(next); notification('Danh mục dịch vụ đã được cập nhật.'); return true;
    }
    catch { notification('Không thể lưu danh mục dịch vụ trên trình duyệt này.'); return false; }
  };
  const book = (serviceId) => setBookingService(serviceId || 'facial');
  const saveProfile = async (profile) => {
    try {
      if (isSupabaseConfigured) {
        await saveProfileCloud(currentUser.id, profile);
        const updatedAccount = { ...currentUser, ...profile };
        setCurrentUser(updatedAccount);
        return '';
      }
      const users = JSON.parse(localStorage.getItem(accountStorageKey) || '[]');
      if (profile.email && users.some((user) => user.id !== currentUser.id && user.role === role && String(user.email || '').toLowerCase() === profile.email)) return 'Email này đã được một tài khoản cùng cổng sử dụng.';
      const updatedAccount = { ...currentUser, ...profile };
      localStorage.setItem(accountStorageKey, JSON.stringify(users.map((user) => user.id === currentUser.id ? { ...user, ...profile } : user)));
      localStorage.setItem('edenspa_session_v1', JSON.stringify(updatedAccount));
      setCurrentUser(updatedAccount);
      return '';
    } catch {
      return 'Không thể lưu hồ sơ trên trình duyệt này. Vui lòng thử lại.';
    }
  };
  const confirmBooking = async (appointment) => {
    const start = (value) => { const [hour, minute] = value.split(':').map(Number); return hour * 60 + minute; };
    const newStart = start(appointment.time);
    const conflict = appointments.some((item) => {
      const sameStaff = item.staffId && appointment.staffId ? item.staffId === appointment.staffId : item.staff === appointment.staff;
      if (item.date !== appointment.date || !sameStaff || item.status === 'cancelled') return false;
      const existingService = serviceCatalog.find((service) => service.name === item.service);
      const existingDuration = Number(item.duration) || existingService?.duration || 60;
      return newStart < start(item.time) + existingDuration && start(item.time) < newStart + appointment.duration;
    });
    if (conflict) { notification('Khung giờ vừa được đặt. Vui lòng chọn giờ khác.'); return; }
    if (appointment.usedVoucher && !isSupabaseConfigured) {
      const member = readLoyalty(currentUser);
      if (member.vouchers > 0) {
        const nextMember = { ...member, vouchers: member.vouchers - 1, history: [...member.history, { type: 'voucher-used', points: 0, label: 'Đã dùng voucher giảm 50.000₫', createdAt: new Date().toISOString() }] };
        writeLoyalty(currentUser.id, nextMember);
        if (currentUser.role === 'customer') setLoyalty(nextMember);
      }
    }
    const createdAt = new Date().toISOString();
    try {
      if (isSupabaseConfigured) {
        const service = serviceCatalog.find((item) => item.name === appointment.service);
        const saved = await insertAppointment(appointment, currentUser, service);
        setAppointments((current) => [...current, saved]);
      } else {
        saveAppointments([...appointments, { ...appointment, id: Date.now(), customerId: currentUser.id, customerName: currentUser.name, status: 'pending', createdAt, updatedAt: createdAt }]);
      }
      setBookingService(null);
      notification('Đặt lịch thành công! Chuyên viên sẽ xác nhận sớm.');
    } catch (error) {
      console.error('Could not create appointment:', error);
      notification(error?.code === '23P01' ? 'Khung giờ này vừa có người đặt. Hãy chọn giờ khác.' : 'Không thể đặt lịch. Kiểm tra lịch phân công và quyền Supabase.');
    }
  };
  const updateStatus = async (id, status) => {
    const appointment = appointments.find((item) => item.id === id);
    if (!isSupabaseConfigured && appointment && appointment.status === 'confirmed' && status === 'completed' && appointment.customerId) {
      const member = readLoyalty({ id: appointment.customerId, role: 'customer' });
      const pointsEarned = Math.floor(Number(appointment.price || 0) / 10000);
      const nextMember = { ...member, balance: member.balance + pointsEarned, history: [...member.history, { type: 'earned', points: pointsEarned, label: appointment.service, appointmentId: appointment.id, createdAt: new Date().toISOString() }] };
      writeLoyalty(appointment.customerId, nextMember);
      if (currentUser.id === appointment.customerId) setLoyalty(nextMember);
      notification(`Dịch vụ hoàn thành · khách hàng nhận ${pointsEarned} điểm.`);
    }
    if (isSupabaseConfigured) {
      try {
        const updated = await changeAppointmentStatus(id, status);
        setAppointments((current) => current.map((item) => item.id === id ? updated : item));
        if (status === 'completed') {
          const workspace = await loadSupabaseWorkspace(currentUser);
          setLoyalty(workspace.loyalty);
        }
      } catch (error) { console.error('Could not change appointment status:', error); notification('Không thể cập nhật lịch hẹn.'); }
    } else saveAppointments(appointments.map((item) => item.id === id ? { ...item, status, updatedAt: new Date().toISOString() } : item));
  };
  const redeemVoucher = async () => {
    if (loyalty.balance < 500) return;
    if (isSupabaseConfigured) {
      try {
        const { redeemVoucherCloud } = await import('./data/supabaseData.js');
        await redeemVoucherCloud();
        const workspace = await loadSupabaseWorkspace(currentUser);
        setLoyalty(workspace.loyalty);
        notification('Đã đổi 500 điểm lấy voucher 50.000₫.');
      } catch (error) { console.error('Could not redeem voucher:', error); notification('Không thể đổi voucher.'); }
      return;
    }
    const nextMember = { ...loyalty, balance: loyalty.balance - 500, vouchers: loyalty.vouchers + 1, history: [...loyalty.history, { type: 'redeemed', points: -500, label: 'Đổi voucher 50.000₫', createdAt: new Date().toISOString() }] };
    writeLoyalty(currentUser.id, nextMember);
    setLoyalty(nextMember);
    notification('Đã đổi 500 điểm lấy voucher 50.000₫. Voucher sẽ tự áp dụng cho lần đặt tiếp theo.');
  };
  const submitReview = async ({ appointment, rating, comment }) => {
    if (appointment.status !== 'completed' || appointment.customerId !== currentUser.id) return 'Chỉ có thể đánh giá lịch hẹn đã hoàn thành của tài khoản này.';
    if (reviews.some((review) => review.appointmentId === appointment.id && review.userId === currentUser.id)) return 'Bạn đã gửi đánh giá cho dịch vụ này rồi.';
    const nextReview = { id: Date.now(), appointmentId: appointment.id, serviceId: serviceCatalog.find((item) => item.name === appointment.service)?.id, service: appointment.service, staff: appointment.staff, staffId: appointment.staffId, rating, comment, userId: currentUser.id, userName: currentUser.name, createdAt: new Date().toISOString() };
    try {
      const savedReview = isSupabaseConfigured ? await insertReviewCloud(nextReview) : nextReview;
      const nextReviews = [...reviews, savedReview];
      if (!isSupabaseConfigured) localStorage.setItem('edenspa_reviews_v1', JSON.stringify(nextReviews));
      setReviews(nextReviews);
    } catch (error) { console.error('Could not save review:', error); return 'Không thể gửi đánh giá. Lịch phải hoàn thành và chưa được đánh giá.'; }
    notification('Cảm ơn bạn đã đánh giá dịch vụ!');
    return '';
  };
  const submitSupport = async ({ category, contact, contactValue, phone, message }) => {
    const ticket = { id: crypto.randomUUID(), code: `ED-${Date.now().toString(36).toUpperCase()}`, userId: currentUser.id, userName: currentUser.name, email: contact === 'email' ? contactValue : currentUser.email, contactValue, phone, role, category, contact, message, status: 'open', createdAt: new Date().toISOString() };
    try {
      const saved = isSupabaseConfigured ? await insertSupportTicketCloud(ticket) : ticket;
      const nextTickets = [...supportTickets, saved];
      if (!isSupabaseConfigured) localStorage.setItem(supportStorageKey, JSON.stringify(nextTickets));
      setSupportTickets(nextTickets);
      notification('Yêu cầu hỗ trợ đã được lưu.');
      return saved;
    } catch (error) { console.error('Could not create support ticket:', error); notification('Không thể gửi yêu cầu hỗ trợ.'); return null; }
  };
  const resolveSupport = async (id) => {
    const nextTickets = supportTickets.map((ticket) => ticket.id === id ? { ...ticket, status: 'resolved' } : ticket);
    if (isSupabaseConfigured) {
      try { await resolveSupportTicketCloud(id); }
      catch (error) { console.error('Could not resolve support ticket:', error); notification('Không thể cập nhật yêu cầu hỗ trợ.'); return; }
    } else localStorage.setItem(supportStorageKey, JSON.stringify(nextTickets));
    setSupportTickets(nextTickets);
  };
  const activeRoleName = currentUser?.name || roles[role];
  const userInitials = activeRoleName.trim().split(/\s+/).slice(-2).map((part) => part[0]).join('').toUpperCase();
  const notificationItems = [...scopedAppointments].sort((a, b) => {
    const timeOf = (item) => new Date(item.updatedAt || item.createdAt || (Number.isFinite(Number(item.id)) ? Number(item.id) : `${item.date}T${item.time || '00:00'}:00`)).getTime() || 0;
    return timeOf(b) - timeOf(a);
  }).map((appointment) => {
    const statusText = appointment.status === 'pending' ? 'đang chờ xác nhận' : appointment.status === 'cancelled' ? 'đã bị hủy' : 'đã được xác nhận';
    const dateText = new Date(`${appointment.date}T00:00:00`).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' });
    return { id: `${role}-${appointment.id}-${appointment.status}`, title: `Lịch hẹn ${statusText}`, detail: `${appointment.service} · ${dateText} lúc ${appointment.time}`, appointmentId: appointment.id, unread: !readNotificationIds.includes(`${role}-${appointment.id}-${appointment.status}`) };
  });
  const markAllNotificationsRead = async () => {
    const ids = notificationItems.map((item) => item.id);
    const next = [...new Set([...readNotificationIds, ...ids])];
    if (isSupabaseConfigured) {
      try { await markNotificationsReadCloud(currentUser.id, ids); }
      catch (error) { console.error('Could not save notification state:', error); }
    } else localStorage.setItem('edenspa_read_notifications_v1', JSON.stringify(next));
    setReadNotificationIds(next);
  };
  const openNotification = async (item) => {
    if (item.unread) {
      const next = [...new Set([...readNotificationIds, item.id])];
      if (isSupabaseConfigured) {
        try { await markNotificationsReadCloud(currentUser.id, [item.id]); }
        catch (error) { console.error('Could not save notification state:', error); }
      } else localStorage.setItem('edenspa_read_notifications_v1', JSON.stringify(next));
      setReadNotificationIds(next);
    }
    setPage(role === 'customer' ? 'Lịch hẹn của tôi' : role === 'staff' ? 'Lịch làm việc' : 'Tổng quan');
    setNotificationsOpen(false);
  };
  const unreadNotificationCount = notificationItems.filter((item) => item.unread).length;
  const staffReviews = role === 'staff' ? reviews.filter((review) => review.staffId === currentUser?.id || (!review.staffId && review.staff === currentUser?.name)) : [];
  const markStaffReviewsRead = () => {
    const ids = staffReviews.map((review) => String(review.id));
    const next = [...new Set([...readStaffReviewIds, ...ids])];
    try { const all = JSON.parse(localStorage.getItem(readReviewsStorageKey) || '{}'); all[currentUser.id] = next; localStorage.setItem(readReviewsStorageKey, JSON.stringify(all)); } catch { /* Keep the in-memory read state if storage is unavailable. */ }
    setReadStaffReviewIds(next);
  };
  const pendingAppointmentCount = scopedAppointments.filter((item) => item.status === 'pending').length;
  const reviewToWriteCount = role === 'customer' ? scopedAppointments.filter((appointment) => appointment.status === 'completed' && !reviews.some((review) => String(review.appointmentId) === String(appointment.id) && review.userId === currentUser?.id)).length : 0;
  const staffReviewCount = staffReviews.filter((review) => !readStaffReviewIds.includes(String(review.id))).length;
  const supportOpenCount = role === 'admin' ? supportTickets.filter((ticket) => ticket.status === 'open').length : 0;
  const pendingStaffAccountCount = role === 'admin' ? (isSupabaseConfigured ? cloudPendingStaffCount : (() => { try { return JSON.parse(localStorage.getItem(accountStorageKey) || '[]').filter((account) => account.role === 'staff' && account.status === 'pending').length; } catch { return 0; } })()) : 0;
  const menuBadgeCount = (label) => {
    if (role === 'customer' && label === 'Lịch hẹn của tôi') return unreadNotificationCount;
    if (role === 'customer' && label === 'Đánh giá của tôi') return reviewToWriteCount;
    if (role === 'staff' && label === 'Lịch làm việc') return pendingAppointmentCount;
    if (role === 'staff' && label === 'Đánh giá') return staffReviewCount;
    if (role === 'admin' && label === 'Yêu cầu hỗ trợ') return supportOpenCount;
    if (role === 'admin' && label === 'Hồ sơ chuyên viên chờ duyệt') return pendingStaffAccountCount;
    return 0;
  };
  const logout = async () => {
    if (isSupabaseConfigured) {
      try { await signOutSupabaseAccount(); }
      catch (error) { console.error('Could not sign out from Supabase:', error); }
    }
    localStorage.removeItem('edenspa_session_v1');
    setCurrentUser(null);
    setPage('Tổng quan');
    setMenuOpen(false);
  };
  const login = (account) => {
    const session = { id: account.id, name: account.name, email: account.email, phone: account.phone || '', role: account.role, branch: account.branch || '', avatar: account.avatar || '' };
    const member = readLoyalty(session);
    writeLoyalty(session.id, member);
    if (!isSupabaseConfigured) localStorage.setItem('edenspa_session_v1', JSON.stringify(session));
    setCurrentUser(session);
    setFavoriteServiceIds(readFavoriteServiceIds(session.id));
    setStaffSchedules(readStaffSchedules());
    try { const allReadReviews = JSON.parse(localStorage.getItem(readReviewsStorageKey) || '{}'); setReadStaffReviewIds(Array.isArray(allReadReviews[session.id]) ? allReadReviews[session.id] : []); } catch { setReadStaffReviewIds([]); }
    setLoyalty(member);
    setPage('Tổng quan');
  };
  const content = useMemo(() => {
    if (page === 'Hồ sơ cá nhân') return <ProfilePage user={currentUser} roleTitle={roles[role]} onSave={saveProfile} />;
    if (role === 'customer' && page === 'Tổng quan') return <CustomerDashboard appointments={scopedAppointments} catalogServices={serviceCatalog} favoriteServiceIds={favoriteServiceIds} onToggleFavorite={toggleFavorite} onBook={book} onNavigate={setPage} name={currentUser?.name?.split(' ').slice(-1)[0]} loyalty={loyalty} onRedeemVoucher={redeemVoucher} />;
    if (role === 'staff' && page === 'Tổng quan') return <StaffDashboard appointments={scopedAppointments} reviews={reviews} catalogServices={serviceCatalog} staffId={currentUser.id} onApprove={(id) => updateStatus(id, 'confirmed')} onCancel={(id) => updateStatus(id, 'cancelled')} onComplete={(id) => updateStatus(id, 'completed')} name={currentUser?.name} branch={currentUser?.branch} />;
    if (role === 'admin' && page === 'Tổng quan') return <AdminDashboard appointments={appointments} reviews={reviews} onOpenReports={() => setPage('Báo cáo doanh thu')} onOpenApprovals={() => setPage('Hồ sơ chuyên viên chờ duyệt')} />;
    if (role === 'admin' && page === 'Phân công lịch làm') return <StaffScheduleAdminPage />;
    if (page === 'Lịch hẹn của tôi') return <><div className="title-row"><div><div className="eyebrow">CÁ NHÂN · EDENSPA</div><h1>Lịch hẹn của tôi</h1><div className="sub">Theo dõi và quản lý những lần ghé thăm của bạn.</div></div><button className="btn" onClick={() => book()}>＋ Đặt lịch mới</button></div><section className="panel"><div className="section-head" style={{ margin: 0 }}><h3>Tất cả lịch hẹn</h3><span className="sub">{scopedAppointments.length} lịch</span></div>{scopedAppointments.length ? scopedAppointments.map((item) => <AppointmentRow key={item.id} appointment={item} onCancel={(id) => updateStatus(id, 'cancelled')} />) : <div className="empty">Tài khoản này chưa có lịch hẹn nào. Hãy đặt lịch dịch vụ đầu tiên nhé.</div>}</section></>;
    if (page === 'Đánh giá của tôi') return <ReviewCenter appointments={scopedAppointments} reviews={reviews} user={currentUser} onSubmitReview={submitReview} />;
    if (page === 'Đánh giá' && role !== 'customer') return <ReviewManagement reviews={reviews} staffId={currentUser.id} staffName={currentUser.name} isAdmin={role === 'admin'} />;
    if (role === 'admin' && page === 'Quản lý tài khoản') return <AdminAccountsPage onOpenApprovals={() => setPage('Hồ sơ chuyên viên chờ duyệt')} />;
    if (role === 'admin' && page === 'Hồ sơ chuyên viên chờ duyệt') return <PendingBranchesPage />;
    if (role === 'admin' && page === 'Báo cáo doanh thu') return <RevenueReport appointments={appointments} />;
    if (page === 'Yêu cầu hỗ trợ' && role === 'admin') return <SupportCenter tickets={supportTickets} onResolve={resolveSupport} />;
    if (role === 'staff' && page === 'Khách hàng') return <StaffCustomersPage appointments={scopedAppointments} />;
    if (role === 'staff' && page === 'Dịch vụ tôi cung cấp') return <StaffServicesPage user={currentUser} catalogServices={serviceCatalog} />;
    if (page === 'Lịch làm việc') return <StaffWorkSchedulePage appointments={scopedAppointments} schedule={staffSchedules[currentUser.id]} user={currentUser} onApprove={(id) => updateStatus(id, 'confirmed')} onCancel={(id) => updateStatus(id, 'cancelled')} onComplete={(id) => updateStatus(id, 'completed')} />;
    if (role === 'customer' && page === 'Khám phá dịch vụ') return <ServiceCatalog onBook={book} reviews={reviews} catalogServices={serviceCatalog} favoriteServiceIds={favoriteServiceIds} onToggleFavorite={toggleFavorite} />;
    if (role === 'customer' && page === 'Yêu thích') return <FavoriteServicesPage catalogServices={serviceCatalog} favoriteServiceIds={favoriteServiceIds} onToggleFavorite={toggleFavorite} onBook={book} onNavigate={setPage} />;
    if (role === 'admin' && page === 'Danh mục dịch vụ') return <AdminServiceCatalogPage catalogServices={serviceCatalog} onSaveCatalog={saveServiceCatalog} />;
    return <><div className="title-row"><div><div className="eyebrow">EDENSPA · QUẢN LÝ</div><h1>{page}</h1><div className="sub">Quản lý và theo dõi hoạt động {page.toLowerCase()}.</div></div></div><section className="panel"><div className="section-head" style={{ margin: 0 }}><h3>{page}</h3><span className="sub">Cập nhật mới nhất</span></div><div className="empty">Dữ liệu đã được cập nhật. Không có mục nào cần xử lý.</div></section></>;
  }, [role, page, appointments, reviews, currentUser, supportTickets, loyalty, serviceCatalog, favoriteServiceIds, readStaffReviewIds, staffSchedules]);

  if (authLoading || (isSupabaseConfigured && currentUser && workspaceLoading)) return <main className="auth-shell"><div className="auth-card"><div className="eyebrow">EDENSPA</div><h1>Đang kết nối dữ liệu…</h1><p className="sub">Vui lòng chờ trong giây lát.</p></div></main>;
  if (!currentUser) return <AuthPortal onAuthenticated={login} />;

  return <div className={`app ${sidebarCollapsed ? 'sidebar-collapsed' : ''}`}><aside className={`sidebar ${menuOpen ? 'open' : ''}`}><button type="button" className="brand brand-home" aria-label="Về trang tổng quan" onClick={() => { setPage('Tổng quan'); setMenuOpen(false); setNotificationsOpen(false); }}><span className="logo">E</span><span className="brand-name">Eden<span>Spa</span></span></button><div className="branch"><div className="branch-ico">🌿</div><div><small>CỔNG TÀI KHOẢN</small><strong>{currentUser.branch || roles[role]}</strong></div></div><div className="nav-label">MENU CHÍNH</div><nav className="nav">{navItems[role].map(([label, icon]) => { const badge = menuBadgeCount(label); return <button key={label} className={page === label ? 'active' : ''} title={sidebarCollapsed ? `${label}${badge ? ` (${badge})` : ''}` : undefined} onClick={() => { if (role === 'customer' && label === 'Lịch hẹn của tôi') markAllNotificationsRead(); if (role === 'staff' && label === 'Đánh giá') markStaffReviewsRead(); setPage(label); setMenuOpen(false); }}><span className="ic">{icon}</span><span className="nav-label-text">{label}</span>{badge > 0 && <span className="nav-badge">{badge > 99 ? '99+' : badge}</span>}</button>; })}</nav><div className="sidebar-bottom">{role !== 'admin' && <div className="help-card"><strong>Cần hỗ trợ?</strong><p>Đội ngũ EdenSpa luôn sẵn sàng giúp bạn.</p><button onClick={() => setSupportOpen(true)}>Liên hệ hỗ trợ</button></div>}<div className="profile"><div className="avatar">{currentUser.avatar ? <img src={currentUser.avatar} alt="" /> : userInitials}</div><div className="profile-info"><strong>{activeRoleName}</strong><small>{currentUser.email || currentUser.phone}</small></div><button className="logout-btn" onClick={logout}>Đăng xuất</button></div></div></aside>
    <main className="main"><header className="topbar"><div className="crumb"><button className="icon-btn" aria-label="Thu gọn hoặc mở thanh bên" aria-expanded={!sidebarCollapsed && !menuOpen} onClick={toggleSidebar}>☰</button> &nbsp; EdenSpa &nbsp;/&nbsp; <b>{page}</b></div><div className="top-actions"><span className="role-pill">{roles[role]}</span><div className="notification-wrap"><button className="icon-btn notification-trigger" aria-label={`Mở thông báo${unreadNotificationCount ? `, ${unreadNotificationCount} chưa đọc` : ''}`} aria-expanded={notificationsOpen} onClick={() => setNotificationsOpen((open) => !open)}>♧{unreadNotificationCount > 0 && <span className="notification-count">{unreadNotificationCount > 99 ? '99+' : unreadNotificationCount}</span>}</button>{notificationsOpen && <section className="notification-panel" aria-label="Thông báo"><div className="notification-head"><div><b>Thông báo</b><small>{unreadNotificationCount} chưa đọc</small></div><button onClick={markAllNotificationsRead} disabled={!unreadNotificationCount}>Đánh dấu đã đọc</button></div>{notificationItems.length ? <div className="notification-list">{notificationItems.map((item) => <button key={item.id} className={`notification-item ${item.unread ? 'unread' : ''}`} onClick={() => openNotification(item)}><span className="notification-icon">{item.unread ? '•' : '✓'}</span><span><b>{item.title}</b><small>{item.detail}</small></span></button>)}</div> : <div className="notification-empty"><span>♧</span><b>Chưa có thông báo</b><small>Thông tin lịch hẹn mới sẽ xuất hiện ở đây.</small></div>}</section>}</div></div></header><div className="content">{content}</div></main>
    {bookingService && <BookingModal initialService={bookingService} appointments={appointments} catalogServices={serviceCatalog} voucherAvailable={role === 'customer' && loyalty.vouchers > 0} staffAccount={role === 'staff' ? { id: currentUser.id, name: currentUser.name } : null} onClose={() => setBookingService(null)} onConfirm={confirmBooking} />}
    {supportOpen && <SupportModal user={currentUser} onClose={() => setSupportOpen(false)} onSubmit={submitSupport} />}
    {toast && <div className="toast show">{toast}</div>}
  </div>;
}
