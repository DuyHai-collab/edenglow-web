import { useEffect, useMemo, useState } from 'react';
import ServiceCard from './ServiceCard.jsx';
import { authenticateSupabaseAccount, signOutSupabaseAccount } from '../data/supabaseAuth.js';
import { isSupabaseConfigured } from '../data/supabaseClient.js';
import { decideStaffApplicationCloud, listProfilesCloud, listStaffSchedulesCloud, saveStaffScheduleCloud, saveStaffServicesCloud } from '../data/supabaseData.js';
import { roles, accountStorageKey, favoriteStorageKey, readReviewsStorageKey, serviceCatalogStorageKey, supportStorageKey, loyaltyStorageKey, staffServicesStorageKey, branchOptions, money, readServiceCatalog, dateOffset, enumerateScheduleDates, normalizeStaffSchedule, seedAppointments, readAppointments, readFavoriteServiceIds, readStaffSchedules, readSupportTickets, readStaffServiceMap, defaultLoyalty, readLoyalty, writeLoyalty, roleCards, normalizeText } from '../data/appData.js';
export function PasswordField({ label, name, placeholder, autoComplete, minLength }) {
  const [visible, setVisible] = useState(false);
  return <label className="password-label">{label}<span className="password-input-wrap"><input name={name} type={visible ? 'text' : 'password'} autoComplete={autoComplete} placeholder={placeholder} minLength={minLength} required /><button type="button" className="password-toggle" aria-label={visible ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'} aria-pressed={visible} onClick={() => setVisible((value) => !value)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 12s3.4-6 9.5-6 9.5 6 9.5 6-3.4 6-9.5 6-9.5-6-9.5-6Z"/><circle cx="12" cy="12" r="2.7"/>{visible && <path d="M4 4l16 16"/>}</svg></button></span></label>;
}

export function ProfilePage({ user, roleTitle, onSave }) {
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [avatar, setAvatar] = useState(user.avatar || '');
  const handleAvatarChange = (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) { setError('Vui lòng chọn một tệp hình ảnh.'); setMessage(''); return; }
    if (file.size > 8 * 1024 * 1024) { setError('Ảnh tối đa 8 MB.'); setMessage(''); return; }
    const imageUrl = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      try {
        const maxSide = 512;
        const scale = Math.min(1, maxSide / Math.max(image.width, image.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(image.width * scale));
        canvas.height = Math.max(1, Math.round(image.height * scale));
        canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
        setAvatar(canvas.toDataURL('image/jpeg', 0.82));
        setError('');
      } catch { setError('Không thể đọc ảnh này. Vui lòng chọn ảnh khác.'); }
      URL.revokeObjectURL(imageUrl);
    };
    image.onerror = () => { setError('Không thể đọc ảnh này. Vui lòng chọn ảnh khác.'); URL.revokeObjectURL(imageUrl); };
    image.src = imageUrl;
  };
  const submit = async (event) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const profile = {
      name: String(data.get('name') || '').trim(),
      email: String(data.get('email') || '').trim().toLowerCase(),
      phone: String(data.get('phone') || '').trim(),
      branch: String(data.get('branch') || '').trim(),
      avatar,
    };
    if (profile.email && !/^[^\s@]+@gmail\.com$/i.test(profile.email)) { setError('Gmail phải kết thúc bằng @gmail.com hoặc để trống nếu đăng nhập bằng số điện thoại.'); setMessage(''); return; }
    if (!/^\d{10}$/.test(profile.phone)) { setError('Số điện thoại phải gồm chính xác 10 chữ số.'); setMessage(''); return; }
    const saveError = await onSave(profile);
    setError(saveError || '');
    setMessage(saveError ? '' : 'Hồ sơ của bạn đã được cập nhật.');
  };
  const initials = (user.name || 'E').trim().split(/\s+/).slice(-2).map((part) => part[0]).join('').toUpperCase();
  return <>
    <div className="title-row"><div><div className="eyebrow">TÀI KHOẢN · EDENSPA</div><h1>Hồ sơ cá nhân</h1><div className="sub">Thông tin hồ sơ của bạn được tạo cùng tài khoản.</div></div></div>
    <section className="profile-page panel"><div className="profile-cover"><div className="profile-cover-copy"><div className="eyebrow">EDENSPA · HỒ SƠ THÀNH VIÊN</div><h2>Xin chào, {user.name}</h2><p>Không gian cá nhân và thông tin tài khoản của bạn.</p></div><div className="profile-large-avatar">{avatar ? <img src={avatar} alt="Ảnh đại diện" /> : initials}</div><span className="profile-active">●　Hồ sơ đang hoạt động</span></div><div className="profile-content-grid"><aside className="profile-summary"><div className="eyebrow">THÔNG TIN TÀI KHOẢN</div><h3>{roleTitle}</h3><div className="profile-summary-row"><span>Email</span><b>{user.email || 'Đăng nhập bằng số điện thoại'}</b></div><div className="profile-summary-row"><span>Điện thoại</span><b>{user.phone || 'Chưa cập nhật'}</b></div>{user.branch && <div className="profile-summary-row"><span>Cơ sở</span><b>{user.branch}</b></div>}<div className="profile-member-note"><span>✧</span><div><b>{user.role === 'customer' ? 'Thành viên EdenSpa' : `Tài khoản ${roleTitle}`}</b><small>Thông tin được lưu trong hồ sơ của bạn.</small></div></div></aside><form className="profile-form" onSubmit={submit}><div className="profile-form-heading"><div className="eyebrow">HỒ SƠ CỦA TÔI</div><h3>Chỉnh sửa thông tin</h3><p>Cập nhật thông tin liên hệ của bạn.</p></div><div className="profile-avatar-picker"><div className="profile-picker-avatar">{avatar ? <img src={avatar} alt="Ảnh đại diện xem trước" /> : initials}</div><div><b>Ảnh đại diện</b><small>JPG, PNG hoặc ảnh khác · tối đa 8 MB</small><div className="profile-avatar-actions"><label className="btn light small" htmlFor="profile-avatar-upload">Chọn ảnh</label>{avatar && <button className="btn light small" type="button" onClick={() => { setAvatar(''); setError(''); }}>Xóa ảnh</button>}</div><input id="profile-avatar-upload" className="profile-avatar-input" type="file" accept="image/*" onChange={handleAvatarChange} /></div></div><div className="profile-form-grid"><label>Họ và tên<input name="name" defaultValue={user.name} autoComplete="name" required /></label><label>Gmail (không bắt buộc nếu dùng số điện thoại)<input name="email" type="email" defaultValue={user.email} autoComplete="email" pattern="[^\s@]+@gmail\.com" title="Gmail phải kết thúc bằng @gmail.com" /></label><label>Số điện thoại<input name="phone" type="tel" defaultValue={user.phone} inputMode="numeric" pattern="[0-9]{10}" minLength="10" maxLength="10" title="Nhập chính xác 10 chữ số" required /></label>{user.role === 'staff' && <label>Cơ sở làm việc<input name="branch" defaultValue={user.branch} required /></label>}</div>{error && <div className="auth-error" role="alert">{error}</div>}{message && <div className="profile-success" role="status">{message}</div>}<button className="btn" type="submit">Lưu hồ sơ</button></form></div></section>
  </>;
}

export function ServiceCatalog({ onBook, reviews, catalogServices, favoriteServiceIds, onToggleFavorite }) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('Tất cả');
  const [sort, setSort] = useState('rating');
  const categories = ['Tất cả', ...new Set(catalogServices.map((service) => service.category))];
  const ratingFor = (service) => {
    const scores = reviews.filter((review) => review.serviceId === service.id).map((review) => Number(review.rating)).filter((value) => value >= 1 && value <= 5);
    return scores.length ? scores.reduce((sum, value) => sum + value, 0) / scores.length : Number(service.rating);
  };
  const filteredServices = catalogServices.filter((service) => {
    const categoryMatches = category === 'Tất cả' || service.category === category;
    const searchable = normalizeText(`${service.name} ${service.category} ${service.description || ''}`);
    return categoryMatches && searchable.includes(normalizeText(query).trim());
  }).sort((a, b) => sort === 'price-low' ? a.price - b.price : sort === 'price-high' ? b.price - a.price : ratingFor(b) - ratingFor(a));

  return <><div className="title-row"><div><div className="eyebrow">EDENSPA · DỊCH VỤ</div><h1>Khám phá dịch vụ</h1><div className="sub">Tìm liệu trình phù hợp và chọn chuyên viên bạn yêu thích.</div></div></div><section className="catalog-toolbar"><div className="catalog-search"><span aria-hidden="true">⌕</span><input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Tìm kiếm dịch vụ (VD: Hydrafacial, Massage đá nóng, Nail...)" aria-label="Tìm kiếm dịch vụ" /></div><label className="catalog-sort"><span>Sắp xếp</span><select value={sort} onChange={(event) => setSort(event.target.value)} aria-label="Sắp xếp dịch vụ"><option value="rating">Đánh giá cao nhất</option><option value="price-low">Giá thấp đến cao</option><option value="price-high">Giá cao đến thấp</option></select></label><div className="catalog-categories" role="group" aria-label="Lọc theo danh mục">{categories.map((item) => <button type="button" key={item} className={category === item ? 'active' : ''} onClick={() => setCategory(item)}>{item}</button>)}</div></section><div className="catalog-result-count">{filteredServices.length} dịch vụ phù hợp</div>{filteredServices.length ? <div className="grid-services">{filteredServices.map((service) => <ServiceCard key={service.id} service={service} onBook={onBook} rating={ratingFor(service).toFixed(1)} isFavorite={favoriteServiceIds.includes(service.id)} onToggleFavorite={onToggleFavorite} />)}</div> : <div className="panel catalog-empty"><span>⌕</span><b>Chưa tìm thấy dịch vụ phù hợp</b><small>Thử từ khóa khác hoặc chọn danh mục “Tất cả”.</small></div>}</>;
}

export function FavoriteServicesPage({ catalogServices, favoriteServiceIds, onToggleFavorite, onBook, onNavigate }) {
  const favorites = catalogServices.filter((service) => favoriteServiceIds.includes(service.id));
  return <><div className="title-row"><div><div className="eyebrow">DÀNH RIÊNG CHO BẠN · EDENSPA</div><h1>Dịch vụ yêu thích</h1><div className="sub">Lưu lại liệu trình bạn quan tâm để tìm và đặt lịch nhanh hơn.</div></div><button type="button" className="btn light" onClick={() => onNavigate('Khám phá dịch vụ')}>Khám phá dịch vụ</button></div>{favorites.length ? <div className="grid-services">{favorites.map((service) => <ServiceCard key={service.id} service={service} onBook={onBook} isFavorite onToggleFavorite={onToggleFavorite} />)}</div> : <section className="panel favorite-empty"><div className="favorite-empty-icon">♡</div><h2>Bạn chưa lưu dịch vụ nào</h2><p>Nhấn biểu tượng trái tim trên dịch vụ để thêm vào danh sách yêu thích.</p><button type="button" className="btn" onClick={() => onNavigate('Khám phá dịch vụ')}>Tìm dịch vụ phù hợp</button></section>}</>;
}
export function ReviewCenter({ appointments, reviews, user, onSubmitReview }) {
  const [selectedId, setSelectedId] = useState('');
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [error, setError] = useState('');
  const myReviews = reviews.filter((review) => review.userId === user.id);
  const reviewedIds = new Set(myReviews.map((review) => String(review.appointmentId)));
  const eligible = appointments.filter((appointment) => appointment.customerId === user.id && appointment.status === 'completed' && !reviewedIds.has(String(appointment.id)));
  const selectedAppointment = eligible.find((appointment) => String(appointment.id) === selectedId) || eligible[0];
  const submit = async (event) => {
    event.preventDefault();
    if (!selectedAppointment) return;
    if (!rating) { setError('Hãy chọn số sao trước khi gửi đánh giá.'); return; }
    const saveError = await onSubmitReview({ appointment: selectedAppointment, rating, comment: comment.trim() });
    setError(saveError || '');
    if (!saveError) { setRating(0); setComment(''); setSelectedId(''); }
  };
  return <><div className="title-row"><div><div className="eyebrow">CẢM NHẬN CỦA BẠN · EDENSPA</div><h1>Đánh giá dịch vụ</h1><div className="sub">Chia sẻ trải nghiệm sau khi liệu trình đã hoàn thành.</div></div></div><div className="review-center-grid"><section className="panel review-compose"><div className="review-compose-head"><span>✦</span><div><h2>Trải nghiệm của bạn thế nào?</h2><p>Đánh giá giúp EdenSpa phục vụ tốt hơn.</p></div></div>{eligible.length ? <form className="review-form" onSubmit={submit}><label>CHỌN LỊCH ĐÃ HOÀN THÀNH<select value={selectedAppointment ? String(selectedAppointment.id) : ''} onChange={(event) => { setSelectedId(event.target.value); setRating(0); setError(''); }}>{eligible.map((appointment) => <option key={appointment.id} value={appointment.id}>{appointment.service} · {appointment.date} · {appointment.time}</option>)}</select></label><div className="review-stars-field"><span>CHẤT LƯỢNG DỊCH VỤ</span><div className="review-star-buttons" role="radiogroup" aria-label="Chọn số sao">{[1, 2, 3, 4, 5].map((star) => <button type="button" role="radio" aria-checked={rating === star} aria-label={`${star} sao`} key={star} className={rating >= star ? 'selected' : ''} onClick={() => { setRating(star); setError(''); }}>★</button>)}</div><small>{rating ? `${rating}/5 sao` : 'Chạm để chọn số sao'}</small></div><label>NHẬN XÉT<textarea value={comment} onChange={(event) => setComment(event.target.value)} rows="4" maxLength="500" placeholder="Điều bạn thích nhất về dịch vụ là gì?" /></label>{error && <div className="auth-error" role="alert">{error}</div>}<button className="btn" type="submit">Gửi đánh giá</button></form> : <div className="review-not-ready"><b>Chưa có lịch hoàn thành cần đánh giá</b><p>Sau khi chuyên viên đánh dấu lịch hẹn là hoàn thành, lịch đó sẽ xuất hiện tại đây.</p></div>}</section><section className="panel review-history"><div className="section-head" style={{ margin: 0 }}><h3>Đánh giá của bạn</h3><span className="sub">{myReviews.length} đánh giá</span></div>{myReviews.length ? myReviews.slice().reverse().map((review) => <article className="review-history-item" key={review.id}><div className="review-history-top"><b>{review.service}</b><span>{'★'.repeat(review.rating)}{'☆'.repeat(5 - review.rating)}</span></div><small>{review.createdAt ? new Date(review.createdAt).toLocaleDateString('vi-VN') : ''} · {review.staff}</small>{review.comment && <p>{review.comment}</p>}</article>) : <div className="empty">Đánh giá sau khi hoàn thành dịch vụ sẽ được lưu tại đây.</div>}</section></div></>;
}

export function ReviewManagement({ reviews, staffId, staffName, isAdmin }) {
  const visibleReviews = (isAdmin ? reviews : reviews.filter((review) => review.staffId === staffId || (!review.staffId && review.staff === staffName)))
    .slice().sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
  const average = visibleReviews.length ? visibleReviews.reduce((sum, review) => sum + Number(review.rating || 0), 0) / visibleReviews.length : 0;
  return <><div className="title-row"><div><div className="eyebrow">EDENSPA · QUẢN LÝ</div><h1>Đánh giá</h1><div className="sub">{isAdmin ? 'Theo dõi phản hồi dịch vụ trên toàn hệ thống.' : 'Theo dõi phản hồi của khách hàng về dịch vụ bạn thực hiện.'}</div></div></div><div className="review-management-summary"><section className="panel"><small>TỔNG LƯỢT ĐÁNH GIÁ</small><b>{visibleReviews.length}</b></section><section className="panel"><small>ĐIỂM TRUNG BÌNH</small><b>{visibleReviews.length ? <>{average.toFixed(1)} <span>★</span></> : '—'}</b></section></div><section className="panel review-management-list"><div className="section-head" style={{ margin: 0 }}><h3>{isAdmin ? 'Tất cả đánh giá' : 'Đánh giá dành cho bạn'}</h3><span className="sub">{visibleReviews.length} lượt</span></div>{visibleReviews.length ? visibleReviews.map((review) => <article className="review-history-item" key={review.id}><div className="review-history-top"><b>{review.service || 'Dịch vụ EdenSpa'}</b><span aria-label={`${review.rating} trên 5 sao`}>{'★'.repeat(Math.max(0, Math.min(5, Number(review.rating) || 0)))}{'☆'.repeat(5 - Math.max(0, Math.min(5, Number(review.rating) || 0)))}</span></div><small>{review.createdAt ? new Date(review.createdAt).toLocaleDateString('vi-VN') : 'Chưa có ngày'} · Khách hàng: {review.userName || 'Khách hàng'} · Chuyên viên: {review.staff || 'Chưa phân công'}</small>{review.comment ? <p>{review.comment}</p> : <p className="review-no-comment">Khách hàng không để lại nhận xét.</p>}</article>) : <div className="empty">{isAdmin ? 'Chưa có khách hàng nào gửi đánh giá.' : 'Chưa có đánh giá nào được gửi cho dịch vụ của bạn.'}</div>}</section></>;
}

export function SupportModal({ user, onClose, onSubmit }) {
  const [ticket, setTicket] = useState(null);
  const [error, setError] = useState('');
  const submit = async (event) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const message = String(data.get('message') || '').trim();
    const contactValue = String(data.get('contactValue') || '').trim();
    const isGmail = /^[^\s@]+@gmail\.com$/i.test(contactValue);
    const isPhone = /^\d{10}$/.test(contactValue);
    if (!isGmail && !isPhone) { setError('Nhập Gmail hoặc số điện thoại gồm đúng 10 chữ số để được liên hệ.'); return; }
    if (message.length < 10) { setError('Vui lòng mô tả vấn đề ít nhất 10 ký tự.'); return; }
    const saved = await onSubmit({ category: data.get('category'), contact: isPhone ? 'phone' : 'email', contactValue, phone: isPhone ? contactValue : '', message });
    if (!saved) return;
    if (saved?.error) { setError(saved.error); return; }
    setTicket(saved);
  };
  return <div className="modal-backdrop show support-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}><section className="modal support-modal" role="dialog" aria-modal="true" aria-labelledby="support-title"><div className="modal-head"><div><div className="eyebrow">EDENSPA · TRUNG TÂM HỖ TRỢ</div><h2 id="support-title">{ticket ? 'Đã nhận yêu cầu của bạn' : 'Chúng tôi có thể giúp gì?'}</h2></div><button className="close" aria-label="Đóng" onClick={onClose}>×</button></div>{ticket ? <div className="support-success"><div className="support-success-icon">✓</div><h3>Yêu cầu đã được lưu</h3><p>Mã yêu cầu của bạn là <b>{ticket.code}</b>. Quản trị viên có thể xem yêu cầu trong mục “Yêu cầu hỗ trợ”.</p><div className="support-ticket-summary"><span>{ticket.category}</span><small>Gửi lúc {new Date(ticket.createdAt).toLocaleString('vi-VN')}</small></div><button className="btn" onClick={onClose}>Hoàn tất</button><small className="support-demo-note">Bản demo lưu yêu cầu trên trình duyệt này, chưa gửi tới hệ thống máy chủ.</small></div> : <form className="support-form" onSubmit={submit}><p className="support-intro">Gửi thông tin bên dưới để tạo một yêu cầu hỗ trợ.</p><label>VẤN ĐỀ BẠN CẦN HỖ TRỢ<select name="category"><option>Đặt lịch</option><option>Dịch vụ</option><option>Tài khoản</option><option>Thanh toán</option><option>Khác</option></select></label><label>EMAIL HOẶC SỐ ĐIỆN THOẠI LIÊN HỆ<input name="contactValue" type="text" autoComplete="email tel" defaultValue={user.email} placeholder="tenban@gmail.com hoặc 0123456789" pattern="(?:[^\s@]+@gmail\.com|[0-9]{10})" title="Nhập Gmail hoặc số điện thoại gồm đúng 10 chữ số" required /></label><label>MÔ TẢ VẤN ĐỀ<textarea name="message" rows="4" maxLength="1000" placeholder="Mô tả điều bạn cần hỗ trợ…" required /></label>{error && <div className="auth-error" role="alert">{error}</div>}<button className="btn support-submit" type="submit">Gửi yêu cầu hỗ trợ →</button><small className="support-demo-note">Yêu cầu được lưu trong bản demo để quản trị viên theo dõi trên cùng trình duyệt.</small></form>}</section></div>;
}

export function SupportCenter({ tickets, onResolve }) {
  return <><div className="title-row"><div><div className="eyebrow">TRUNG TÂM ĐIỀU HÀNH · EDENSPA</div><h1>Yêu cầu hỗ trợ</h1><div className="sub">Theo dõi yêu cầu được gửi từ các tài khoản trên trình duyệt này.</div></div></div><section className="panel support-center">{tickets.length ? tickets.slice().reverse().map((ticket) => <article className="support-ticket" key={ticket.id}><div><div className="support-ticket-title"><b>{ticket.category}</b><span className={`support-ticket-status ${ticket.status}`}>{ticket.status === 'resolved' ? 'Đã xử lý' : 'Mới'}</span></div><p>{ticket.message}</p><div className="support-ticket-meta">{ticket.userName} · {ticket.contactValue} · {new Date(ticket.createdAt).toLocaleString('vi-VN')}</div><small>Liên hệ qua {ticket.contact === 'phone' ? 'điện thoại' : 'email'}</small></div>{ticket.status !== 'resolved' && <button className="btn small" onClick={() => onResolve(ticket.id)}>Đánh dấu đã xử lý</button>}</article>) : <div className="empty">Chưa có yêu cầu hỗ trợ nào.</div>}</section></>;
}

export function StaffServicesPage({ user, catalogServices }) {
  const [activeIds, setActiveIds] = useState(() => readStaffServiceMap()[user.id] || []);
  const [message, setMessage] = useState('');
  const toggleService = async (serviceId) => {
    const nextIds = activeIds.includes(serviceId) ? activeIds.filter((id) => id !== serviceId) : [...activeIds, serviceId];
    try {
      if (isSupabaseConfigured) await saveStaffServicesCloud(user.id, nextIds);
      const allStaffServices = readStaffServiceMap();
      allStaffServices[user.id] = nextIds;
      localStorage.setItem(staffServicesStorageKey, JSON.stringify(allStaffServices));
      setActiveIds(nextIds);
      setMessage('');
    } catch (error) { console.error('Could not save staff services:', error); setMessage('Không thể cập nhật dịch vụ. Hãy kiểm tra quyền tài khoản.'); }
  };
  return <><div className="title-row"><div><div className="eyebrow">KHÔNG GIAN CHUYÊN VIÊN · EDENSPA</div><h1>Dịch vụ tôi cung cấp</h1><div className="sub">Bật dịch vụ bạn nhận làm. Khách chỉ có thể đặt lịch với bạn cho những dịch vụ đang bật.</div></div><span className="staff-service-count">{activeIds.filter((id) => catalogServices.some((service) => service.id === id)).length} dịch vụ đang nhận khách</span></div>{message && <div className="auth-error" role="alert">{message}</div>}<div className="staff-service-grid">{catalogServices.map((service) => { const active = activeIds.includes(service.id); return <article className={`staff-service-card ${active ? 'enabled' : ''}`} key={service.id}><div className={`staff-service-art service-img ${service.type}`}><span className="badge">{service.category}</span>{service.emoji}</div><div className="staff-service-info"><h3>{service.name}</h3><div className="meta"><span>◷ {service.duration} phút</span><span className="price">{money(service.price)}</span></div><div className="staff-service-toggle-row"><span className={active ? 'receiving' : 'paused'}>{active ? 'Đang nhận khách' : 'Đã tạm dừng'}</span><button type="button" role="switch" aria-checked={active} aria-label={`${active ? 'Tạm dừng' : 'Bật'} ${service.name}`} className={`service-switch ${active ? 'on' : ''}`} onClick={() => toggleService(service.id)}><i /></button></div></div></article>; })}</div></>;
}

export function StaffCustomersPage({ appointments }) {
  const [query, setQuery] = useState('');
  const [expandedCustomer, setExpandedCustomer] = useState('');
  const [accounts, setAccounts] = useState(() => {
    try { return JSON.parse(localStorage.getItem(accountStorageKey) || '[]').filter((account) => account.role === 'customer'); }
    catch { return []; }
  });
  useEffect(() => {
    if (!isSupabaseConfigured) return undefined;
    let active = true;
    listProfilesCloud().then((profiles) => { if (active) setAccounts(profiles.filter((profile) => profile.role === 'customer')); }).catch((error) => console.error('Could not load customer profiles:', error));
    return () => { active = false; };
  }, []);
  const customersById = new Map();
  appointments.filter((appointment) => appointment.customerId).forEach((appointment) => {
    const id = appointment.customerId;
    if (!customersById.has(id)) customersById.set(id, []);
    customersById.get(id).push(appointment);
  });
  const customers = [...customersById.entries()].map(([id, customerAppointments]) => {
    const account = accounts.find((item) => item.id === id);
    const latest = customerAppointments.slice().sort((a, b) => `${b.date}${b.time}`.localeCompare(`${a.date}${a.time}`))[0];
    return { id, name: account?.name || customerAppointments[0]?.customerName || 'Khách hàng', email: account?.email || '', phone: account?.phone || '', appointments: customerAppointments, latest };
  }).filter((customer) => normalizeText(`${customer.name} ${customer.email} ${customer.phone}`).includes(normalizeText(query).trim())).sort((a, b) => b.latest.date.localeCompare(a.latest.date));
  return <><div className="title-row"><div><div className="eyebrow">KHÁCH HÀNG ĐƯỢC PHÂN CÔNG · EDENSPA</div><h1>Khách hàng</h1><div className="sub">Thông tin khách đã đặt dịch vụ với bạn.</div></div><span className="staff-service-count">{customers.length} khách</span></div>{appointments.length > 0 && <div className="staff-customer-search"><span>⌕</span><input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Tìm theo tên, Gmail hoặc số điện thoại" aria-label="Tìm khách hàng" /></div>}{customers.length ? <div className="staff-customer-list">{customers.map((customer) => { const completed = customer.appointments.filter((item) => item.status === 'completed').length; const expanded = expandedCustomer === customer.id; const initials = customer.name.trim().split(/\s+/).slice(-2).map((part) => part[0]).join('').toUpperCase(); return <article className="panel staff-customer-card" key={customer.id}><div className="staff-customer-main"><div className="staff-customer-avatar">{initials}</div><div className="staff-customer-details"><h2>{customer.name}</h2><p>{customer.email || 'Chưa có Gmail'} · {customer.phone || 'Chưa có số điện thoại'}</p><small>{customer.appointments.length} lịch · {completed} dịch vụ hoàn thành · Lịch gần nhất {customer.latest.date}</small></div><button className="btn light small" onClick={() => setExpandedCustomer(expanded ? '' : customer.id)}>{expanded ? 'Ẩn lịch sử' : 'Xem lịch sử'}</button></div>{expanded && <div className="staff-customer-history">{customer.appointments.slice().sort((a, b) => `${b.date}${b.time}`.localeCompare(`${a.date}${a.time}`)).map((appointment) => <AppointmentRow key={appointment.id} appointment={appointment} />)}</div>}</article>; })}</div> : <section className="panel staff-customer-empty"><div className="staff-customer-empty-icon">♙</div><h2>{query ? 'Không tìm thấy khách hàng' : 'Chưa có khách hàng được phân công'}</h2><p>{query ? 'Thử tên, Gmail hoặc số điện thoại khác.' : 'Khi khách đặt một dịch vụ bạn đang nhận, thông tin và lịch sử của họ sẽ xuất hiện tại đây.'}</p></section>}</>;
}

export function AdminAccountsPage({ onOpenApprovals }) {
  const [accounts, setAccounts] = useState(() => {
    try { const stored = JSON.parse(localStorage.getItem(accountStorageKey) || '[]'); return Array.isArray(stored) ? stored : []; }
    catch { return []; }
  });
  const [query, setQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const reloadAccounts = async () => {
    if (isSupabaseConfigured) {
      try { setAccounts(await listProfilesCloud()); }
      catch (error) { console.error('Could not refresh accounts:', error); }
      return;
    }
    try { const stored = JSON.parse(localStorage.getItem(accountStorageKey) || '[]'); setAccounts(Array.isArray(stored) ? stored : []); }
    catch { setAccounts([]); }
  };
  useEffect(() => { void reloadAccounts(); }, []);
  const rolesCount = { customer: accounts.filter((account) => account.role === 'customer').length, staff: accounts.filter((account) => account.role === 'staff').length, admin: accounts.filter((account) => account.role === 'admin').length, pending: accounts.filter((account) => account.role === 'staff' && account.status === 'pending').length };
  const filtered = accounts.filter((account) => roleFilter === 'all' || (roleFilter === 'pending' ? account.role === 'staff' && account.status === 'pending' : account.role === roleFilter))
    .filter((account) => normalizeText(`${account.name || ''} ${account.email || ''} ${account.phone || ''} ${account.branch || ''}`).includes(normalizeText(query).trim()))
    .slice().sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || '') || (a.name || '').localeCompare(b.name || '', 'vi'));
  const roleNames = { customer: 'Khách hàng', staff: 'Chuyên viên', admin: 'Quản trị viên' };
  const initials = (name) => (name || 'E').trim().split(/\s+/).slice(-2).map((part) => part[0]).join('').toUpperCase();
  return <><div className="title-row"><div><div className="eyebrow">EDENSPA · QUẢN TRỊ</div><h1>Quản lý tài khoản</h1><div className="sub">Tra cứu tài khoản theo vai trò và trạng thái. Hồ sơ đăng ký chuyên viên được xét duyệt riêng trong mục Hồ sơ chuyên viên chờ duyệt.</div></div><button type="button" className="btn light small" onClick={reloadAccounts}>Làm mới dữ liệu</button></div><div className="account-stats"><section className="panel"><small>TỔNG TÀI KHOẢN</small><b>{accounts.length}</b></section><section className="panel"><small>KHÁCH HÀNG</small><b>{rolesCount.customer}</b></section><section className="panel"><small>CHUYÊN VIÊN</small><b>{rolesCount.staff}</b></section><section className="panel"><small>QUẢN TRỊ VIÊN</small><b>{rolesCount.admin}</b></section><section className="panel account-pending-stat"><small>CHỜ DUYỆT</small><b>{rolesCount.pending}</b></section></div><section className="panel account-panel"><div className="account-toolbar"><label className="staff-customer-search"><span>⌕</span><input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Tìm theo tên, Gmail, số điện thoại hoặc cơ sở" aria-label="Tìm tài khoản" /></label><div className="account-role-filters" role="group" aria-label="Lọc theo vai trò">{[['all', 'Tất cả'], ['customer', 'Khách hàng'], ['staff', 'Chuyên viên'], ['admin', 'Quản trị viên'], ['pending', `Chờ duyệt (${rolesCount.pending})`]].map(([value, label]) => <button type="button" key={value} className={roleFilter === value ? 'active' : ''} onClick={() => setRoleFilter(value)}>{label}</button>)}</div></div><div className="section-head account-list-heading" style={{ margin: 0 }}><h3>Danh sách tài khoản</h3><span className="sub">{filtered.length} / {accounts.length}</span></div>{filtered.length ? <div className="account-list">{filtered.map((account) => <article className="account-item" key={account.id}><div className="account-avatar">{account.avatar ? <img src={account.avatar} alt="" /> : initials(account.name)}</div><div className="account-details"><b>{account.name || 'Chưa cập nhật tên'}</b><small>{account.email || 'Chưa có Gmail'} · {account.phone || 'Chưa có số điện thoại'}</small><span>{account.branch ? `Cơ sở: ${account.branch}` : 'Tài khoản khách hàng'}{account.createdAt ? ` · Tham gia ${new Date(account.createdAt).toLocaleDateString('vi-VN')}` : ''}</span></div><span className={`account-role-tag ${account.role}`}>{roleNames[account.role] || 'Tài khoản'}</span>{account.role === 'staff' && account.status === 'pending' && <><span className="account-state-pending">Chờ duyệt</span><button type="button" className="btn light small" onClick={onOpenApprovals}>Mở hồ sơ chờ duyệt</button></>}{account.role === 'staff' && account.status === 'cancelled' && <span className="account-state-cancelled">Đã hủy hồ sơ</span>}</article>)}</div> : <div className="empty">{accounts.length ? 'Không tìm thấy tài khoản phù hợp.' : 'Chưa có tài khoản nào được tạo trên trình duyệt này.'}</div>}<p className="account-data-note">Dữ liệu tài khoản của bản demo được lưu trên trình duyệt hiện tại.</p></section></>;
}

export function PendingBranchesPage() {
  const [actionMessage, setActionMessage] = useState('');
  const [accounts, setAccounts] = useState(() => {
    try { const stored = JSON.parse(localStorage.getItem(accountStorageKey) || '[]'); return Array.isArray(stored) ? stored : []; }
    catch { return []; }
  });
  const [query, setQuery] = useState('');
  useEffect(() => {
    if (!isSupabaseConfigured) return undefined;
    let active = true;
    listProfilesCloud().then((profiles) => { if (active) setAccounts(profiles); }).catch((error) => console.error('Could not load pending profiles:', error));
    return () => { active = false; };
  }, []);
  const pending = accounts.filter((account) => account.role === 'staff' && account.status === 'pending');
  const filtered = pending.filter((account) => normalizeText(`${account.branch || ''} ${account.name || ''} ${account.email || ''} ${account.phone || ''}`).includes(normalizeText(query).trim())).sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
  const branchCount = new Set(pending.map((account) => account.branch).filter(Boolean)).size;
  const updateApplication = async (id, status) => {
    try {
      if (isSupabaseConfigured) {
        await decideStaffApplicationCloud(id, status);
        setAccounts(await listProfilesCloud());
        setActionMessage(status === 'active' ? 'Đã duyệt hồ sơ. Chuyên viên có thể đăng nhập.' : 'Đã hủy hồ sơ đăng ký.');
        return;
      }
      const stored = JSON.parse(localStorage.getItem(accountStorageKey) || '[]');
      const next = stored.map((account) => account.id === id && account.status === 'pending' ? { ...account, status, ...(status === 'active' ? { approvedAt: new Date().toISOString() } : { cancelledAt: new Date().toISOString() }) } : account);
      localStorage.setItem(accountStorageKey, JSON.stringify(next));
      setAccounts(next);
      setActionMessage(status === 'active' ? 'Đã duyệt hồ sơ. Chuyên viên có thể đăng nhập.' : 'Đã hủy hồ sơ đăng ký.');
    } catch { setActionMessage('Không thể lưu thay đổi trong trình duyệt này.'); }
  };
  const initials = (name) => (name || 'E').trim().split(/\s+/).slice(-2).map((part) => part[0]).join('').toUpperCase();
  return <><div className="title-row"><div><div className="eyebrow">EDENSPA · KIỂM DUYỆT</div><h1>Hồ sơ chuyên viên chờ duyệt</h1><div className="sub">Chuyên viên hoặc chủ cơ sở gửi đăng ký. Phê duyệt sẽ kích hoạt tài khoản để đăng nhập.</div></div><span className="branch-pending-count">{pending.length} hồ sơ chờ duyệt</span></div><div className="branch-review-stats"><section className="panel"><small>HỒ SƠ ĐANG CHỜ</small><b>{pending.length}</b></section><section className="panel"><small>CƠ SỞ ĐĂNG KÝ</small><b>{branchCount}</b></section></div><section className="panel branch-review-panel">{actionMessage && <div className="profile-success" role="status">{actionMessage}</div>}<div className="branch-review-toolbar"><div><h2>Đăng ký chuyên viên / chủ cơ sở</h2><p>Kiểm tra thông tin và cơ sở làm việc trước khi kích hoạt tài khoản.</p></div><label className="staff-customer-search"><span>⌕</span><input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Tìm theo cơ sở, tên hoặc Gmail" aria-label="Tìm hồ sơ cơ sở" /></label></div>{filtered.length ? <div className="branch-review-list">{filtered.map((account) => <article className="branch-review-card" key={account.id}><div className="branch-review-avatar">{initials(account.name)}</div><div className="branch-review-content"><div className="branch-review-top"><div><small>ĐĂNG KÝ CHUYÊN VIÊN</small><h3>{account.branch || 'Chưa ghi tên cơ sở'}</h3></div><span className="account-state-pending">Chờ duyệt</span></div><div className="branch-review-person"><b>{account.name}</b><span>{account.email || account.phone}</span></div><div className="branch-review-meta"><span>Điện thoại: {account.phone || 'Chưa cung cấp'}</span><span>Gửi lúc {account.createdAt ? new Date(account.createdAt).toLocaleDateString('vi-VN') : 'Chưa rõ ngày'}</span></div></div><div className="branch-review-actions"><button type="button" className="btn" onClick={() => updateApplication(account.id, 'active')}>Phê duyệt</button><button type="button" className="btn light small" onClick={() => updateApplication(account.id, 'cancelled')}>Hủy hồ sơ</button></div></article>)}</div> : <div className="branch-review-empty"><div className="branch-review-empty-mark">✓</div><h3>{pending.length ? 'Không tìm thấy hồ sơ phù hợp' : 'Chưa có hồ sơ chuyên viên chờ duyệt'}</h3><p>{pending.length ? 'Thử tên cơ sở, tên người đăng ký hoặc Gmail khác.' : 'Khi có người đăng ký cổng chuyên viên, hồ sơ sẽ xuất hiện tại đây. Phê duyệt mở quyền đăng nhập chuyên viên; hủy hồ sơ từ chối đăng ký.'}</p></div>}</section></>;
}

export function CategoryPicker({ categories, value, onSelect, customCategory, onCustomCategoryChange }) {
  const [open, setOpen] = useState(false);
  const addCategory = () => {
    const next = customCategory.trim();
    if (!next) return;
    onSelect(next);
    onCustomCategoryChange('');
    setOpen(false);
  };
  return <div className="category-picker"><span className="category-picker-label">Danh mục</span><button type="button" className={`category-picker-trigger ${open ? 'open' : ''}`} aria-haspopup="listbox" aria-expanded={open} onClick={() => setOpen((current) => !current)}><span>{value || 'Chọn hoặc tạo danh mục'}</span><b>{open ? '⌃' : '⌄'}</b></button><input type="hidden" name="category" value={value} />{open && <div className="category-picker-menu" role="listbox">{categories.map((item) => <button type="button" role="option" aria-selected={value === item} className={value === item ? 'selected' : ''} key={item} onClick={() => { onSelect(item); setOpen(false); }}>{item}</button>)}<div className="category-picker-create"><small>TẠO DANH MỤC MỚI</small><div><input value={customCategory} onChange={(event) => onCustomCategoryChange(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); addCategory(); } }} placeholder="Tên danh mục mới" aria-label="Tên danh mục mới" /><button type="button" disabled={!customCategory.trim()} onClick={addCategory}>Thêm</button></div></div></div>}</div>;
}

export function AdminServiceCatalogPage({ catalogServices, onSaveCatalog }) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('Tất cả');
  const [editing, setEditing] = useState(null);
  const [editorError, setEditorError] = useState('');
  const [categorySelection, setCategorySelection] = useState('');
  const [customCategory, setCustomCategory] = useState('');
  const categories = ['Tất cả', ...new Set(catalogServices.map((service) => service.category))];
  const filtered = catalogServices.filter((service) => (category === 'Tất cả' || service.category === category) && normalizeText(`${service.name} ${service.category} ${(service.staff || []).join(' ')}`).includes(normalizeText(query).trim()));
  const openEditor = (service = null) => {
    setEditorError('');
    setCategorySelection(service?.category || '');
    setCustomCategory('');
    setEditing(service ? { ...service, price: String(service.price), duration: String(service.duration) } : { id: '', name: '', category: '', price: '', duration: '60' });
  };
  const saveService = async (event) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const name = String(data.get('name') || '').trim();
    const group = String(data.get('category') || '').trim();
    const price = Number(data.get('price'));
    const duration = Number(data.get('duration'));
    if (!name || !group || !Number.isFinite(price) || price <= 0 || !Number.isInteger(duration) || duration < 10) { setEditorError('Nhập tên, danh mục, giá lớn hơn 0 và thời lượng ít nhất 10 phút.'); return; }
    if (catalogServices.some((service) => service.id !== editing.id && normalizeText(service.name) === normalizeText(name))) { setEditorError('Tên dịch vụ này đã tồn tại.'); return; }
    const previous = catalogServices.find((service) => service.id === editing.id);
    const normalizedGroup = normalizeText(group);
    const type = normalizedGroup.includes('nail') || normalizedGroup.includes('móng') ? 'nail' : normalizedGroup.includes('massage') ? 'massage' : normalizedGroup.includes('tóc') || normalizedGroup.includes('thư giãn') ? 'hair' : normalizedGroup.includes('makeup') || normalizedGroup.includes('trang điểm') ? 'makeup' : previous?.type || 'skin';
    const service = { ...previous, id: previous?.id || `service-${Date.now()}`, name, category: group, price, duration, type, emoji: previous?.emoji || '✨', rating: previous?.rating || '5.0', staff: previous?.staff || catalogServices.find((item) => item.category === group)?.staff || [] };
    const next = previous ? catalogServices.map((item) => item.id === previous.id ? service : item) : [...catalogServices, service];
    if (await onSaveCatalog(next)) { setEditing(null); setEditorError(''); }
  };
  const deleteService = (service) => {
    if (!window.confirm(`Xóa dịch vụ “${service.name}” khỏi danh mục? Lịch hẹn cũ vẫn được giữ.`)) return;
    onSaveCatalog(catalogServices.filter((item) => item.id !== service.id));
  };
  return <><div className="title-row"><div><div className="eyebrow">EDENSPA · VẬN HÀNH</div><h1>Danh mục dịch vụ</h1><div className="sub">Thêm, cập nhật hoặc xóa dịch vụ trong hệ thống đặt lịch.</div></div><button className="btn" onClick={() => openEditor()}>＋ Thêm dịch vụ</button></div><div className="account-stats service-admin-stats"><section className="panel"><small>TỔNG DỊCH VỤ</small><b>{catalogServices.length}</b></section><section className="panel"><small>NHÓM DỊCH VỤ</small><b>{new Set(catalogServices.map((service) => service.category)).size}</b></section><section className="panel"><small>CHUYÊN VIÊN PHỤC VỤ</small><b>{new Set(catalogServices.flatMap((service) => service.staff || [])).size}</b></section></div><section className="panel account-panel"><div className="account-toolbar"><label className="staff-customer-search"><span>⌕</span><input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Tìm tên dịch vụ hoặc chuyên viên" aria-label="Tìm dịch vụ trong danh mục quản trị" /></label><div className="account-role-filters" role="group" aria-label="Lọc danh mục dịch vụ">{categories.map((item) => <button type="button" key={item} className={category === item ? 'active' : ''} onClick={() => setCategory(item)}>{item}</button>)}</div></div><div className="section-head account-list-heading" style={{ margin: 0 }}><h3>Dịch vụ hệ thống</h3><span className="sub">{filtered.length} / {catalogServices.length}</span></div>{filtered.length ? <div className="service-admin-list">{filtered.map((service) => <article className="service-admin-row" key={service.id}><div className="service-admin-main"><b>{service.name}</b><small>{service.category} · {service.duration} phút</small></div><div className="service-admin-price">{money(service.price)}</div><div className="service-admin-staff">{(service.staff || []).join(', ') || 'Chuyên viên sẽ bật dịch vụ trong hồ sơ'}</div><div className="service-admin-actions"><button type="button" className="btn light small" onClick={() => openEditor(service)}>Sửa</button><button type="button" className="btn danger small" onClick={() => deleteService(service)}>Xóa</button></div></article>)}</div> : <div className="empty">{catalogServices.length ? 'Không tìm thấy dịch vụ phù hợp.' : 'Chưa có dịch vụ. Hãy thêm dịch vụ đầu tiên.'}</div>}<p className="account-data-note">Thay đổi được lưu trên trình duyệt này và dùng trong trang khách hàng, chuyên viên và đặt lịch.</p></section>{editing && <div className="modal-backdrop show" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && setEditing(null)}><section className="modal service-admin-modal" role="dialog" aria-modal="true" aria-labelledby="service-editor-title"><div className="modal-head"><div><div className="eyebrow">DANH MỤC EDENSPA</div><h2 id="service-editor-title">{editing.id ? 'Chỉnh sửa dịch vụ' : 'Thêm dịch vụ mới'}</h2></div><button type="button" className="close" aria-label="Đóng" onClick={() => setEditing(null)}>×</button></div><form className="service-admin-form" onSubmit={saveService}><label>Tên dịch vụ<input name="name" defaultValue={editing.name} placeholder="Ví dụ: Chăm sóc da chuyên sâu" required autoFocus /></label><CategoryPicker categories={categories.filter((item) => item !== 'Tất cả')} value={categorySelection} onSelect={setCategorySelection} customCategory={customCategory} onCustomCategoryChange={setCustomCategory} /><div className="form-row"><label>Giá (₫)<input name="price" type="number" min="1" step="1" defaultValue={editing.price} required /></label><label>Thời lượng (phút)<input name="duration" type="number" min="10" step="5" defaultValue={editing.duration} required /></label></div>{editorError && <div className="auth-error" role="alert">{editorError}</div>}<div className="modal-foot"><small>Lịch hẹn cũ không bị thay đổi.</small><button className="btn" type="submit">Lưu dịch vụ</button></div></form></section></div>}</>;
}

export function AuthPortal({ onAuthenticated }) {
  const [selectedRole, setSelectedRole] = useState(null);
  const [mode, setMode] = useState('login');
  const [registerBranch, setRegisterBranch] = useState('');
  const [registerIdentifier, setRegisterIdentifier] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const selected = roleCards.find((item) => item.id === selectedRole);

  const openRole = (role) => { setSelectedRole(role); setMode('login'); setRegisterIdentifier(''); setRegisterBranch(''); setError(''); setNotice(''); };
  const readUsers = () => {
    try { return JSON.parse(localStorage.getItem(accountStorageKey) || '[]'); }
    catch { return []; }
  };
  const hashPassword = async (password) => {
    const bytes = new TextEncoder().encode(password);
    const digest = await crypto.subtle.digest('SHA-256', bytes);
    return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
  };
  const submit = async (event) => {
    event.preventDefault();
    setError('');
    setNotice('');
    setBusy(true);
    const data = new FormData(event.currentTarget);
    const identifier = String(data.get('identifier') || '').trim();
    const phoneIdentifier = /^\d{10}$/.test(identifier);
    const email = phoneIdentifier ? '' : identifier.toLowerCase();
    const password = String(data.get('password') || '');
    if (!phoneIdentifier && !/^[^\s@]+@gmail\.com$/i.test(email)) {
      setError('Nhập Gmail kết thúc bằng @gmail.com hoặc số điện thoại đúng 10 chữ số.');
      setBusy(false);
      return;
    }
    try {
      if (isSupabaseConfigured) {
        if (mode === 'register') {
          const name = String(data.get('name') || '').trim();
          const phone = phoneIdentifier ? identifier : String(data.get('phone') || '').trim();
          const branchChoice = String(data.get('branch') || '').trim();
          const branch = branchChoice === 'other' ? String(data.get('branchOther') || '').trim() : branchChoice;
          if (selectedRole === 'staff' && !branch) throw new Error('Vui lòng chọn hoặc nhập cơ sở làm việc.');
          if (password.length < 8) throw new Error('Mật khẩu cần có ít nhất 8 ký tự.');
          if (!/^\d{10}$/.test(phone)) throw new Error('Số điện thoại phải gồm chính xác 10 chữ số.');
          const result = await authenticateSupabaseAccount({ mode, role: selectedRole, identifier, password, profile: { name, phone, branch } });
          if (result.confirmationRequired) {
            setNotice(phoneIdentifier ? 'Hãy xác minh số điện thoại theo hướng dẫn SMS từ Supabase rồi đăng nhập.' : 'Hãy xác minh email theo thư Supabase gửi đến, sau đó đăng nhập.');
            setMode('login');
          } else if (selectedRole === 'staff') {
            await signOutSupabaseAccount();
            setNotice('Hồ sơ đã gửi đến quản trị viên. Chuyên viên chỉ đăng nhập được sau khi được phê duyệt.');
            setMode('login');
          } else {
            onAuthenticated(result.account);
          }
        } else {
          const result = await authenticateSupabaseAccount({ mode, role: selectedRole, identifier, password });
          onAuthenticated(result.account);
        }
        return;
      }

      const users = readUsers();
      if (mode === 'register') {
        const name = String(data.get('name') || '').trim();
        const phone = phoneIdentifier ? identifier : String(data.get('phone') || '').trim();
        const branchChoice = String(data.get('branch') || '').trim();
        const branch = branchChoice === 'other' ? String(data.get('branchOther') || '').trim() : branchChoice;
        if (selectedRole === 'staff' && !branch) throw new Error('Vui lòng chọn hoặc nhập cơ sở làm việc.');
        if (password.length < 8) throw new Error('Mật khẩu cần có ít nhất 8 ký tự.');
        if (!/^\d{10}$/.test(phone)) throw new Error('Số điện thoại phải gồm chính xác 10 chữ số.');
        if (users.some((user) => user.role === selectedRole && user.status !== 'cancelled' && ((email && String(user.email || '').toLowerCase() === email) || (phone && user.phone === phone)))) throw new Error('Gmail hoặc số điện thoại này đã được đăng ký trong cổng này. Hãy đăng nhập.');
        if (selectedRole === 'admin' && data.get('inviteCode') !== 'EDEN-ADMIN-2026') throw new Error('Mã mời quản trị viên không hợp lệ.');
        const account = { id: crypto.randomUUID(), role: selectedRole, name, email, phone, branch, status: selectedRole === 'staff' ? 'pending' : 'active', createdAt: new Date().toISOString(), passwordHash: await hashPassword(password) };
        localStorage.setItem(accountStorageKey, JSON.stringify([...users, account]));
        if (selectedRole === 'staff') {
          setNotice('Hồ sơ đã gửi đến quản trị viên. Tài khoản chuyên viên chỉ đăng nhập được sau khi được phê duyệt.');
          setMode('login');
        } else onAuthenticated(account);
      } else {
        const account = users.find((user) => user.role === selectedRole && (phoneIdentifier ? user.phone === identifier : String(user.email || '').toLowerCase() === email));
        if (!account || account.passwordHash !== await hashPassword(password)) throw new Error('Gmail, số điện thoại hoặc mật khẩu không đúng trong cổng này.');
        if (account.role === 'staff' && account.status === 'pending') throw new Error('Tài khoản chuyên viên đang chờ quản trị viên phê duyệt.');
        if (account.role === 'staff' && account.status === 'rejected') throw new Error('Hồ sơ chuyên viên chưa được duyệt. Vui lòng liên hệ quản trị viên.');
        if (account.role === 'staff' && account.status === 'cancelled') throw new Error('Hồ sơ chuyên viên đã bị hủy. Vui lòng liên hệ quản trị viên.');
        onAuthenticated(account);
      }
    } catch (caught) {
      setError(caught?.message || 'Không thể xử lý tài khoản. Vui lòng thử lại.');
    } finally {
      setBusy(false);
    }
  };

  return <main className="auth-shell">
    <div className="auth-top"><div className="brand auth-brand"><div className="logo">E</div><div className="brand-name">Eden<span>Spa</span></div></div><span className="auth-top-note">CHĂM SÓC BẠN, TỪ NHỮNG ĐIỀU NHỎ NHẤT</span></div>
    {!selected ? <section className="role-picker"><div className="eyebrow">EDENSPA · KHÔNG GIAN THÀNH VIÊN</div><h1>Chào mừng bạn đến với EdenSpa</h1><p className="auth-lead">Chọn đúng không gian để đăng nhập hoặc tạo tài khoản.</p><div className="role-grid">{roleCards.map((role) => <button className={`role-card ${role.id}`} key={role.id} onClick={() => openRole(role.id)}><span className="role-icon">{role.icon}</span><span className="role-badge">{role.badge}</span><strong>{role.title}</strong><span>{role.description}</span><b className="role-enter">Vào cổng {role.title.toLowerCase()} <span>→</span></b></button>)}</div><div className="auth-note">Mỗi loại tài khoản có khu vực đăng nhập và quyền truy cập riêng.</div></section>
      : <section className={`auth-card ${selectedRole}`}>
        <button className="auth-back" type="button" onClick={() => setSelectedRole(null)}>← Chọn cổng khác</button>
        <div className="auth-heading"><span className="role-icon">{selected.icon}</span><div className="eyebrow">{selected.badge}</div><h1>{selected.title}</h1><p>{selected.description}</p></div>
        <div className="auth-tabs"><button type="button" className={mode === 'login' ? 'active' : ''} onClick={() => { setMode('login'); setError(''); setNotice(''); }}>Đăng nhập</button><button type="button" className={mode === 'register' ? 'active' : ''} onClick={() => { setMode('register'); setError(''); setNotice(''); }}>Tạo tài khoản</button></div>
        <form className="auth-form" onSubmit={submit}>
          {mode === 'register' && <>
            <label>Họ và tên<input name="name" autoComplete="name" placeholder="Nguyễn Minh Anh" required /></label>
            <label>Gmail hoặc số điện thoại đăng nhập<input name="identifier" type="text" autoComplete="username" value={registerIdentifier} onChange={(event) => setRegisterIdentifier(event.target.value)} placeholder="tenban@gmail.com hoặc 0123456789" required /></label>
            {!/^\d{10}$/.test(registerIdentifier.trim()) && <label>Số điện thoại liên hệ<input name="phone" type="tel" autoComplete="tel" inputMode="numeric" placeholder="0123456789" pattern="[0-9]{10}" minLength="10" maxLength="10" title="Nhập chính xác 10 chữ số, không thừa hoặc thiếu" required /></label>}
            {selectedRole === 'staff' && <><label>Cơ sở làm việc<select name="branch" value={registerBranch} onChange={(event) => setRegisterBranch(event.target.value)} required><option value="">Chọn cơ sở làm việc</option>{branchOptions.map((branch) => <option key={branch} value={branch}>{branch}</option>)}<option value="other">Cơ sở khác</option></select></label>{registerBranch === 'other' && <label>Tên cơ sở<input name="branchOther" placeholder="Nhập tên spa / cơ sở" required /></label>}</>}
            {selectedRole === 'admin' && <label>Mã mời quản trị viên<input name="inviteCode" placeholder="Bản demo: EDEN-ADMIN-2026" required /></label>}
            <PasswordField label="Mật khẩu" name="password" autoComplete="new-password" placeholder="Tối thiểu 8 ký tự" minLength="8" />
          </>}
          {mode === 'login' && <>
            <label>Gmail hoặc số điện thoại<input name="identifier" type="text" autoComplete="username" placeholder="tenban@gmail.com hoặc 0123456789" required /></label>
            <PasswordField label="Mật khẩu" name="password" autoComplete="current-password" placeholder="Nhập mật khẩu" />
          </>}
          {notice && <div className="profile-success" role="status">{notice}</div>}{error && <div className="auth-error" role="alert">{error}</div>}
          <button className="btn auth-submit" type="submit" disabled={busy}>{busy ? 'Đang xử lý…' : mode === 'login' ? `Đăng nhập ${selected.title.toLowerCase()} →` : 'Tạo tài khoản →'}</button>
        </form>
        <p className="auth-privacy">Tài khoản mẫu được lưu trên trình duyệt này. Để dùng thật cần xác thực qua máy chủ.</p>
      </section>}
    <footer className="auth-footer">© 2026 EdenSpa · Nơi bạn dành thời gian cho chính mình</footer>
  </main>;
}

export function AppointmentRow({ appointment, onCancel, onApprove, onComplete }) {
  const date = new Date(`${appointment.date}T00:00:00`).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' });
  const state = appointment.status === 'pending' ? 'Chờ xác nhận' : appointment.status === 'cancelled' ? 'Đã hủy' : appointment.status === 'completed' ? 'Hoàn thành' : 'Đã xác nhận';
  return <div className="appointment"><div className="date-tile"><b>{date.slice(0, 2)}</b><small>Th{date.slice(3)}</small></div><div className="appt-info"><b>{appointment.service}</b><small>{date} · {appointment.time} · {appointment.staff} · {money(appointment.price)}</small></div><span className={`status ${appointment.status}`}>{state}</span>{onApprove && appointment.status === 'pending' && <button className="btn small" onClick={() => onApprove(appointment.id)}>Xác nhận</button>}{onComplete && appointment.status === 'confirmed' && <button className="btn small" onClick={() => onComplete(appointment.id)}>Hoàn thành</button>}{onCancel && !['cancelled', 'completed'].includes(appointment.status) && <button className="btn small light" onClick={() => onCancel(appointment.id)}>Hủy</button>}</div>;
}

export function CustomerDashboard({ appointments, catalogServices, favoriteServiceIds, onToggleFavorite, onBook, onNavigate, name, loyalty, onRedeemVoucher }) {
  const [slide, setSlide] = useState(0);
  useEffect(() => { if (catalogServices.length < 2) return undefined; const timer = window.setInterval(() => setSlide((current) => (current + 1) % catalogServices.length), 5000); return () => window.clearInterval(timer); }, [catalogServices.length]);
  const featured = catalogServices.length ? catalogServices[slide % catalogServices.length] : null;
  const day = new Date().toLocaleDateString('vi-VN', { day: '2-digit', month: 'long', year: 'numeric' }).toUpperCase();
  return <>
    <div className="title-row"><div><div className="eyebrow">HÔM NAY, {day}</div><h1>Chào {name || 'bạn'}, hôm nay bạn thế nào? ☀️</h1><div className="sub">Một chút thời gian cho bản thân cũng là một điều đáng quý.</div></div></div>
    {featured && <section className={`hero promo-hero ${featured.type}`}><div className="hero-copy"><div className="eyebrow">GỢI Ý DÀNH CHO BẠN · {featured.category}</div><h2>{featured.name}</h2><p>{featured.duration} phút chăm sóc riêng · {money(featured.price)} / buổi</p><div className="promo-actions"><button className="btn" onClick={() => onBook(featured.id)}>Đặt dịch vụ →</button><button className="promo-favorite" type="button" aria-label={favoriteServiceIds.includes(featured.id) ? 'Bỏ khỏi yêu thích' : 'Thêm vào yêu thích'} onClick={() => onToggleFavorite(featured.id)}>{favoriteServiceIds.includes(featured.id) ? '♥' : '♡'}</button></div><div className="promo-dots" aria-label="Chọn dịch vụ quảng bá">{catalogServices.slice(0, 6).map((service, index) => <button type="button" key={service.id} aria-label={`Xem ${service.name}`} aria-current={index === slide % Math.min(6, catalogServices.length)} className={index === slide % Math.min(6, catalogServices.length) ? 'active' : ''} onClick={() => setSlide(index)} />)}</div></div><div className="promo-service-art"><span>{featured.emoji}</span><small>{slide % 6 + 1} / {Math.min(catalogServices.length, 6)}</small></div></section>}
    <div className="section-head"><h3>Dịch vụ được yêu thích</h3><a onClick={() => onNavigate('Khám phá dịch vụ')}>Xem tất cả →</a></div><div className="grid-services">{catalogServices.slice(0, 3).map((service) => <ServiceCard key={service.id} service={service} onBook={onBook} isFavorite={favoriteServiceIds.includes(service.id)} onToggleFavorite={onToggleFavorite} />)}</div>
    <div className="columns"><section className="panel"><div className="section-head" style={{ margin: '0 0 4px' }}><h3>Lịch hẹn sắp tới</h3><a onClick={() => onNavigate('Lịch hẹn của tôi')}>Tất cả lịch hẹn →</a></div>{appointments.filter((item) => item.status !== 'cancelled').slice(0, 3).map((item) => <AppointmentRow key={item.id} appointment={item} />)}</section><section className="member-card"><div className="member-card-top"><div><div className="eyebrow">THẺ THÀNH VIÊN</div><h3>EdenSpa Bloom</h3></div><span className="member-gem">✦</span></div><div className="member-balance"><b>{loyalty.balance}</b><span>điểm</span></div><div className="member-progress"><i style={{ width: `${Math.min(100, loyalty.balance / 5)}%` }} /></div><div className="member-progress-label"><span>{loyalty.balance >= 500 ? 'Đã đủ điểm đổi ưu đãi' : `Còn ${500 - loyalty.balance} điểm để đổi`}</span><span>500 điểm</span></div><p className="member-rule">Hoàn thành dịch vụ: <b>1 điểm / 10.000₫</b></p>{loyalty.vouchers > 0 ? <div className="member-voucher">Bạn có {loyalty.vouchers} voucher 50.000₫. Tự áp dụng ở lần đặt lịch tiếp theo.</div> : loyalty.balance >= 500 ? <button className="member-redeem" onClick={onRedeemVoucher}>Đổi 500 điểm lấy voucher 50.000₫</button> : <div className="member-hint">Điểm được cộng khi chuyên viên hoàn thành lịch hẹn.</div>}</section></div>
  </>;
}

export function StaffWorkSchedulePage({ appointments, schedule, user, onApprove, onCancel, onComplete }) {
  const days = [{ id: 1, label: 'Thứ 2' }, { id: 2, label: 'Thứ 3' }, { id: 3, label: 'Thứ 4' }, { id: 4, label: 'Thứ 5' }, { id: 5, label: 'Thứ 6' }, { id: 6, label: 'Thứ 7' }, { id: 0, label: 'Chủ nhật' }];
  const exactDates = schedule?.endDate && Array.isArray(schedule.workingDates) ? schedule.workingDates : [];
  const weeklyDays = schedule?.workingDays || [];
  const today = dateOffset(0);
  const active = schedule && (!schedule.startDate || today >= schedule.startDate) && (!schedule.endDate || today <= schedule.endDate);
  return <><div className="title-row"><div><div className="eyebrow">LỊCH HẸN · EDENSPA</div><h1>Lịch làm việc</h1><div className="sub">Lịch được phân công cho tài khoản {user.name}.</div></div></div><section className="panel staff-assigned-schedule"><div className="section-head" style={{margin:0}}><div><h3>Ca làm được phân công</h3><span className="sub">{user.branch || 'Cơ sở chưa được cập nhật'}</span></div>{schedule && <span className={`schedule-state ${active ? 'assigned' : ''}`}>{active ? 'Đang áp dụng' : schedule.startDate && today < schedule.startDate ? 'Chưa bắt đầu' : 'Đã hết hạn'}</span>}</div>{schedule ? <><div className="staff-schedule-period">{schedule.startDate ? new Date(`${schedule.startDate}T00:00:00`).toLocaleDateString('vi-VN', {day:'2-digit',month:'2-digit',year:'numeric'}) : 'Bắt đầu ngay'} – {schedule.endDate ? new Date(`${schedule.endDate}T00:00:00`).toLocaleDateString('vi-VN', {day:'2-digit',month:'2-digit',year:'numeric'}) : 'Không thời hạn'}</div>{exactDates.length ? <div className="staff-workday-grid">{exactDates.slice().sort().map((date) => <div className="staff-workday" key={date}><b>{new Date(`${date}T00:00:00`).toLocaleDateString('vi-VN',{weekday:'long'})}</b><span>{new Date(`${date}T00:00:00`).toLocaleDateString('vi-VN',{day:'2-digit',month:'2-digit',year:'numeric'})}</span><small>{schedule.start}–{schedule.end}</small></div>)}</div> : <div className="staff-weekly-days">{days.map((day) => <span key={day.id} className={weeklyDays.includes(day.id) ? 'working' : ''}>{day.label}<small>{weeklyDays.includes(day.id) ? `${schedule.start}–${schedule.end}` : 'Nghỉ'}</small></span>)}</div>}</> : <div className="empty">Quản trị viên chưa phân công lịch làm cho bạn.</div>}</section><section className="panel staff-assigned-appointments"><div className="section-head" style={{margin:0}}><h3>Lịch hẹn</h3><span className="sub">{appointments.length} lịch được phân công</span></div>{appointments.length ? appointments.map((item) => <AppointmentRow key={item.id} appointment={item} onApprove={onApprove} onCancel={onCancel} onComplete={onComplete} />) : <div className="empty">Chưa có lịch hẹn nào được phân công cho bạn.</div>}</section></>;
}

export function StaffDashboard({ appointments, reviews, catalogServices, staffId, onApprove, onCancel, onComplete, name, branch }) {
  const [statusFilter, setStatusFilter] = useState('all');
  const today = dateOffset(0);
  const month = today.slice(0, 7);
  const todayAppointments = appointments.filter((item) => item.date === today && item.status !== 'cancelled');
  const monthAppointments = appointments.filter((item) => item.date?.startsWith(month));
  const cancelledCount = monthAppointments.filter((item) => item.status === 'cancelled').length;
  const cancellationRate = monthAppointments.length ? (cancelledCount / monthAppointments.length) * 100 : 0;
  const monthlyReviews = reviews.filter((review) => review.staffId === staffId || (!review.staffId && review.staff === name));
  const averageRating = monthlyReviews.length ? monthlyReviews.reduce((sum, review) => sum + Number(review.rating || 0), 0) / monthlyReviews.length : 0;
  const bookedMinutes = monthAppointments.filter((item) => item.status !== 'cancelled').reduce((sum, item) => {
    const serviceDuration = catalogServices.find((service) => service.name === item.service)?.duration || 60;
    return sum + (Number(item.duration) || serviceDuration);
  }, 0);
  const availableMinutes = Math.max(1, new Date().getDate() * 11 * 60);
  const occupancy = Math.min(100, Math.round((bookedMinutes / availableMinutes) * 100));
  const filters = [['all', 'Tất cả'], ['pending', 'Chờ xác nhận'], ['confirmed', 'Đã xác nhận'], ['completed', 'Hoàn thành'], ['cancelled', 'Đã hủy']];
  const filteredAppointments = appointments.filter((item) => statusFilter === 'all' || item.status === statusFilter).slice().sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`));
  return <><div className="title-row"><div><div className="eyebrow">{branch || 'EDENSPA'} · EDENSPA</div><h1>Lịch làm việc của bạn</h1><div className="sub">Chào {name || 'bạn'}, đây là lịch hẹn và hiệu suất của bạn.</div></div></div>
    <div className="stat-grid"><div className="stat"><div className="stat-label">LỊCH HẸN HÔM NAY</div><div className="stat-num">{todayAppointments.length}</div><div className="stat-foot">Lịch được phân công cho bạn</div></div><div className="stat"><div className="stat-label">TỶ LỆ LẤP ĐẦY THÁNG NÀY</div><div className="stat-num">{occupancy}%</div><div className="stat-foot">{(bookedMinutes / 60).toFixed(1)} giờ đã đặt</div></div><div className="stat"><div className="stat-label">ĐÁNH GIÁ TRUNG BÌNH</div><div className="stat-num">{monthlyReviews.length ? <>{averageRating.toFixed(1)} <span className="rating">★</span></> : '—'}</div><div className="stat-foot">{monthlyReviews.length ? `Từ ${monthlyReviews.length} lượt đánh giá` : 'Chưa có đánh giá'}</div></div><div className="stat"><div className="stat-label">TỶ LỆ HỦY LỊCH THÁNG NÀY</div><div className="stat-num">{cancellationRate.toFixed(1)}%</div><div className="stat-foot warm">{cancelledCount} / {monthAppointments.length} lịch bị hủy</div></div></div>
    <div className="columns"><section className="panel staff-schedule-panel"><div className="section-head" style={{ margin: 0 }}><h3>Lịch hẹn của bạn</h3><span className="sub">{appointments.length} lịch được phân công</span></div><div className="staff-status-filters">{filters.map(([value, label]) => <button type="button" key={value} className={statusFilter === value ? 'active' : ''} onClick={() => setStatusFilter(value)}>{label}<span>{value === 'all' ? appointments.length : appointments.filter((item) => item.status === value).length}</span></button>)}</div>{filteredAppointments.length ? filteredAppointments.map((item) => <AppointmentRow key={item.id} appointment={item} onApprove={onApprove} onCancel={onCancel} onComplete={onComplete} />) : <div className="empty">Không có lịch hẹn ở trạng thái này.</div>}</section><section className="panel"><h3>Hiệu suất tháng này</h3><p className="sub">Tỷ lệ lấp đầy lịch làm việc</p><div style={{ height: 8, background: '#edf0eb', borderRadius: 8, margin: '20px 0 8px' }}><div style={{ width: `${occupancy}%`, height: '100%', background: '#4a6a52', borderRadius: 8 }} /></div><div className="sub">{(bookedMinutes / 60).toFixed(1)} giờ đã đặt ÷ {Math.round(availableMinutes / 60)} giờ khả dụng đã qua trong tháng</div></section></div>
  </>;
}

export function RevenueReport({ appointments }) {
  const [period, setPeriod] = useState('month');
  const now = new Date();
  const pad = (value) => String(value).padStart(2, '0');
  const monthKey = (date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}`;
  const currentMonth = monthKey(now);
  const completed = appointments.filter((item) => item.status === 'completed');
  const inPeriod = completed.filter((item) => {
    if (period === 'month') return String(item.date || '').startsWith(currentMonth);
    if (period === 'year') return String(item.date || '').startsWith(String(now.getFullYear()));
    if (period === 'last6') {
      const start = new Date(now.getFullYear(), now.getMonth() - 5, 1);
      return String(item.date || '').slice(0, 7) >= monthKey(start) && String(item.date || '').slice(0, 7) <= currentMonth;
    }
    return true;
  });
  const revenue = inPeriod.reduce((sum, item) => sum + (Number(item.price) || 0), 0);
  const average = inPeriod.length ? revenue / inPeriod.length : 0;
  let buckets = [];
  if (period === 'month') {
    const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
    buckets = Array.from({ length: daysInMonth }, (_, index) => {
      const key = `${currentMonth}-${pad(index + 1)}`;
      return { key, label: String(index + 1), value: inPeriod.filter((item) => item.date === key).reduce((sum, item) => sum + (Number(item.price) || 0), 0) };
    });
  } else {
    const count = period === 'last6' ? 6 : 12;
    const start = period === 'year' ? new Date(now.getFullYear(), 0, 1) : new Date(now.getFullYear(), now.getMonth() - (period === 'last6' ? 5 : 11), 1);
    buckets = Array.from({ length: count }, (_, index) => {
      const date = new Date(start.getFullYear(), start.getMonth() + index, 1);
      const key = monthKey(date);
      return { key, label: `T${date.getMonth() + 1}`, value: inPeriod.filter((item) => String(item.date || '').startsWith(key)).reduce((sum, item) => sum + (Number(item.price) || 0), 0) };
    });
  }
  const maxBucket = Math.max(1, ...buckets.map((bucket) => bucket.value));
  const serviceTotals = [...inPeriod.reduce((map, item) => {
    const key = item.service || 'Dịch vụ khác';
    const entry = map.get(key) || { name: key, count: 0, revenue: 0 };
    entry.count += 1;
    entry.revenue += Number(item.price) || 0;
    map.set(key, entry);
    return map;
  }, new Map()).values()].sort((a, b) => b.revenue - a.revenue);
  const periodLabel = { month: 'Tháng này', last6: '6 tháng gần nhất', year: 'Năm nay', all: 'Toàn thời gian' }[period];
  const exportCsv = () => {
    if (!inPeriod.length) return;
    const rows = [['Ngày', 'Dịch vụ', 'Chuyên viên', 'Khách hàng', 'Doanh thu'], ...inPeriod.map((item) => [item.date || '', item.service || '', item.staff || '', item.customerName || '', Number(item.price) || 0])];
    const csv = '\uFEFF' + rows.map((row) => row.map((value) => `"${String(value).replaceAll('"', '""')}"`).join(',')).join('\r\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a'); link.href = url; link.download = `eden-spa-doanh-thu-${period}.csv`; link.click(); URL.revokeObjectURL(url);
  };
  return <><div className="title-row"><div><div className="eyebrow">EDENSPA · QUẢN TRỊ</div><h1>Báo cáo doanh thu</h1><div className="sub">Doanh thu được tính từ các lịch hẹn đã hoàn thành.</div></div><div className="revenue-toolbar"><select aria-label="Chọn khoảng thời gian báo cáo" value={period} onChange={(event) => setPeriod(event.target.value)}><option value="month">Tháng này</option><option value="last6">6 tháng gần nhất</option><option value="year">Năm nay</option><option value="all">Toàn thời gian</option></select><button className="btn light small" type="button" onClick={exportCsv} disabled={!inPeriod.length}>Xuất CSV</button></div></div><div className="stat-grid revenue-stat-grid"><section className="stat"><div className="stat-label">DOANH THU · {periodLabel.toUpperCase()}</div><div className="stat-num">{money(revenue)}</div><div className="stat-foot">Từ lịch đã hoàn thành</div></section><section className="stat"><div className="stat-label">DỊCH VỤ HOÀN THÀNH</div><div className="stat-num">{inPeriod.length}</div><div className="stat-foot">Trong khoảng thời gian đã chọn</div></section><section className="stat"><div className="stat-label">GIÁ TRỊ TRUNG BÌNH</div><div className="stat-num">{money(average)}</div><div className="stat-foot">Doanh thu ÷ số dịch vụ</div></section><section className="stat"><div className="stat-label">DỊCH VỤ CÓ DOANH THU</div><div className="stat-num">{serviceTotals.length}</div><div className="stat-foot">Các dịch vụ đã hoàn thành</div></section></div><div className="revenue-report-grid"><section className="panel revenue-chart-panel"><div className="section-head" style={{ margin: 0 }}><div><h3>Doanh thu theo {period === 'month' ? 'ngày' : 'tháng'}</h3><div className="sub">{period === 'month' ? now.toLocaleDateString('vi-VN', { month: 'long', year: 'numeric' }) : periodLabel}</div></div></div><div className={`revenue-bars ${period === 'month' ? 'daily' : ''}`}>{buckets.map((bucket) => <div className="revenue-bar-column" key={bucket.key} title={`${bucket.label}: ${money(bucket.value)}`}><div className="revenue-bar-track"><i style={{ height: `${bucket.value ? Math.max(3, bucket.value / maxBucket * 100) : 0}%` }} /></div><small>{bucket.label}</small></div>)}</div><div className="revenue-chart-legend"><span>Doanh thu: <b>{money(revenue)}</b></span><span>{inPeriod.length} lịch hoàn thành</span></div></section><section className="panel revenue-breakdown-panel"><div className="section-head" style={{ margin: 0 }}><h3>Doanh thu theo dịch vụ</h3><span className="sub">{serviceTotals.length} dịch vụ</span></div>{serviceTotals.length ? <div className="revenue-service-list">{serviceTotals.map((item) => <div className="revenue-service-row" key={item.name}><div><b>{item.name}</b><small>{item.count} lượt hoàn thành</small></div><strong>{money(item.revenue)}</strong></div>)}</div> : <div className="empty revenue-empty">Chưa có lịch hoàn thành trong khoảng thời gian này.</div>}</section></div><p className="revenue-data-note">Báo cáo sử dụng giá dịch vụ trên lịch hẹn; khoản thanh toán thực tế chưa được kết nối.</p></>;
}

export function StaffScheduleAdminPage() {
  const [accounts, setAccounts] = useState(() => { try { const value = JSON.parse(localStorage.getItem(accountStorageKey) || '[]'); return Array.isArray(value) ? value : []; } catch { return []; } });
  const [schedules, setSchedules] = useState(() => { try { const value = JSON.parse(localStorage.getItem('edenspa_staff_schedules_v1') || '{}'); return value && typeof value === 'object' ? value : {}; } catch { return {}; } });
  const staff = accounts.filter((account) => account.role === 'staff' && !['pending', 'cancelled', 'rejected'].includes(account.status));
  const [selectedId, setSelectedId] = useState(staff[0]?.id || '');
  const [message, setMessage] = useState('');
  const [schedule, setSchedule] = useState(() => normalizeStaffSchedule(schedules[staff[0]?.id]));
  useEffect(() => {
    if (!isSupabaseConfigured) return undefined;
    let active = true;
    Promise.all([listProfilesCloud(), listStaffSchedulesCloud()]).then(([profiles, assignedSchedules]) => {
      if (!active) return;
      const approvedStaff = profiles.filter((profile) => profile.role === 'staff' && profile.status === 'active');
      setAccounts(profiles);
      setSchedules(assignedSchedules);
      if (!selectedId && approvedStaff[0]) {
        setSelectedId(approvedStaff[0].id);
        setSchedule(normalizeStaffSchedule(assignedSchedules[approvedStaff[0].id]));
      }
    }).catch((error) => console.error('Could not load staff schedules:', error));
    return () => { active = false; };
  }, []);
  const week = [{ id: 1, label: 'Thứ 2' }, { id: 2, label: 'Thứ 3' }, { id: 3, label: 'Thứ 4' }, { id: 4, label: 'Thứ 5' }, { id: 5, label: 'Thứ 6' }, { id: 6, label: 'Thứ 7' }, { id: 0, label: 'Chủ nhật' }];
  const selectedStaff = staff.find((account) => String(account.id) === String(selectedId));
  const updateScheduleDate = (field, value) => setSchedule((current) => {
    const next = { ...current, [field]: value };
    if (field === 'startDate' && next.endDate && next.endDate < value) next.endDate = value;
    if (next.endDate) {
      const alreadySelected = new Set(current.workingDates || []);
      const switchingToSpecificDates = !current.endDate && Boolean(next.endDate);
      next.workingDates = enumerateScheduleDates(next.startDate, next.endDate).filter((date) => alreadySelected.has(date) || (switchingToSpecificDates && current.workingDays.includes(new Date(`${date}T00:00:00`).getDay())));
    }
    return next;
  });
  const toggleScheduleDate = (date) => setSchedule((current) => ({ ...current, workingDates: (current.workingDates || []).includes(date) ? current.workingDates.filter((item) => item !== date) : [...(current.workingDates || []), date] }));
  const scheduledDates = [];
  if (schedule.endDate && Array.isArray(schedule.workingDates)) {
    scheduledDates.push(...schedule.workingDates.filter((date) => date >= schedule.startDate && date <= schedule.endDate).sort().map((date) => new Date(`${date}T00:00:00`)));
  } else if (schedule.startDate && schedule.workingDays.length) {
    const cursor = new Date(`${schedule.startDate}T00:00:00`);
    const last = schedule.endDate ? new Date(`${schedule.endDate}T00:00:00`) : new Date(cursor.getTime() + 27 * 86400000);
    let checked = 0;
    while (cursor <= last && checked < 366) {
      if (schedule.workingDays.includes(cursor.getDay())) scheduledDates.push(new Date(cursor));
      cursor.setDate(cursor.getDate() + 1);
      checked += 1;
    }
  }
  const selectStaff = (id) => { setSelectedId(id); setSchedule(normalizeStaffSchedule(schedules[id])); setMessage(''); };
  const toggleDay = (day) => setSchedule((current) => ({ ...current, workingDays: current.workingDays.includes(day) ? current.workingDays.filter((item) => item !== day) : [...current.workingDays, day] }));
  const saveSchedule = async (event) => {
    event.preventDefault();
    if (!selectedStaff || (schedule.endDate ? !(schedule.workingDates || []).length : !schedule.workingDays.length) || schedule.start >= schedule.end || !schedule.startDate || (schedule.endDate && schedule.endDate < schedule.startDate)) { setMessage('Chọn ít nhất một ngày làm cụ thể và kiểm tra lại thời hạn, ngày nghỉ hoặc khung giờ.'); return; }
    const next = { ...schedules, [selectedStaff.id]: { ...schedule, workingDays: [...schedule.workingDays].sort((a, b) => a - b), updatedAt: new Date().toISOString() } };
    try {
      if (isSupabaseConfigured) await saveStaffScheduleCloud(selectedStaff.id, next[selectedStaff.id]);
      localStorage.setItem('edenspa_staff_schedules_v1', JSON.stringify(next));
      setSchedules(next); window.dispatchEvent(new Event('edenspa_staff_schedules_updated')); setMessage(`Đã lưu lịch làm việc cho ${selectedStaff.name}.`);
    }
    catch { setMessage('Không thể lưu lịch làm việc trong trình duyệt này.'); }
  };
  return <><div className="title-row"><div><div className="eyebrow">EDENSPA · ĐIỀU PHỐI</div><h1>Phân công lịch làm</h1><div className="sub">Xếp thời hạn áp dụng, ngày làm/nghỉ trong tuần và giờ nhận khách cho từng chuyên viên.</div></div></div><div className="schedule-admin-grid"><form className="panel schedule-editor" onSubmit={saveSchedule}><div className="eyebrow">LỊCH LÀM VIỆC CÁ NHÂN</div><h2>Thiết lập ca làm</h2>{staff.length ? <><label className="schedule-field">Chuyên viên<select value={selectedId} onChange={(event) => selectStaff(event.target.value)}>{staff.map((account) => <option key={account.id} value={account.id}>{account.name} · {account.branch || 'Chưa chọn cơ sở'}</option>)}</select></label><div className="schedule-date-row"><label className="schedule-field">Áp dụng từ ngày<input type="date" value={schedule.startDate || dateOffset(0)} onChange={(event) => updateScheduleDate('startDate', event.target.value)} required /></label><label className="schedule-field">Đến ngày (không bắt buộc)<input type="date" min={schedule.startDate || dateOffset(0)} value={schedule.endDate || ''} onChange={(event) => updateScheduleDate('endDate', event.target.value)} /></label></div>{schedule.endDate ? <div className="schedule-field"><span>Chọn những ngày làm cụ thể trong thời hạn</span><div className="schedule-date-picks">{enumerateScheduleDates(schedule.startDate, schedule.endDate).map((date) => { const day = new Date(`${date}T00:00:00`); const active = (schedule.workingDates || []).includes(date); return <button type="button" key={date} className={active ? 'selected' : ''} aria-pressed={active} onClick={() => toggleScheduleDate(date)}><b>{day.toLocaleDateString('vi-VN', { weekday: 'short' })}</b><span>{day.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' })}</span><small>{active ? 'Đi làm' : 'Nghỉ'}</small></button>; })}</div><div className="schedule-date-preview"><b>Ngày thực tế được nhận khách</b><span>{scheduledDates.length ? scheduledDates.map((date) => date.toLocaleDateString('vi-VN', { weekday: 'short', day: '2-digit', month: '2-digit', year: 'numeric' })).join(' · ') : 'Chưa chọn ngày làm nào.'}</span></div></div> : <div className="schedule-field"><span>Ngày làm lặp lại trong tuần</span><div className="schedule-week">{week.map((day) => <button type="button" key={day.id} className={schedule.workingDays.includes(day.id) ? 'selected' : ''} aria-pressed={schedule.workingDays.includes(day.id)} onClick={() => toggleDay(day.id)}>{day.label}<small>{schedule.workingDays.includes(day.id) ? 'Đi làm' : 'Nghỉ'}</small></button>)}</div><div className="schedule-date-preview"><b>Ngày nhận khách (4 tuần tới)</b><span>{scheduledDates.length ? scheduledDates.slice(0, 8).map((date) => date.toLocaleDateString('vi-VN', { weekday: 'short', day: '2-digit', month: '2-digit', year: 'numeric' })).join(' · ') + (scheduledDates.length > 8 ? ` · và ${scheduledDates.length - 8} ngày khác` : '') : 'Chưa có ngày làm nào được chọn.'}</span></div></div>}<div className="schedule-time-row"><label className="schedule-field">Bắt đầu nhận khách<input type="time" value={schedule.start} onChange={(event) => setSchedule((current) => ({ ...current, start: event.target.value }))} required /></label><label className="schedule-field">Kết thúc ca<input type="time" value={schedule.end} onChange={(event) => setSchedule((current) => ({ ...current, end: event.target.value }))} required /></label></div><p className="schedule-note">{schedule.endDate ? 'Khách chỉ đặt được vào các ngày cụ thể đang bật và trong khung giờ đã phân công.' : 'Thứ đã chọn lặp lại hàng tuần kể từ ngày bắt đầu.'} Lịch hẹn đã có không bị thay đổi.</p>{message && <div className="profile-success" role="status">{message}</div>}<button className="btn" type="submit">Lưu lịch làm</button></> : <div className="empty">Chưa có tài khoản chuyên viên đã được duyệt. Hãy duyệt hồ sơ trước khi phân công.</div>}</form><section className="panel schedule-overview"><div className="eyebrow">TỔNG HỢP</div><h2>Lịch đã phân công</h2>{staff.length ? staff.map((account) => { const item = schedules[account.id]; return <article className="schedule-person-row" key={account.id}><div className="schedule-person-avatar">{(account.name || 'E').trim().slice(0, 1).toUpperCase()}</div><div><b>{account.name}</b><small>{account.branch || 'Chưa chọn cơ sở'}</small><div className="schedule-day-summary">{item ? <>{item.startDate || 'Bắt đầu ngay'}{item.endDate ? ` – ${item.endDate}` : ' – Không thời hạn'}<br />{item.endDate && Array.isArray(item.workingDates) ? item.workingDates.map((date) => new Date(`${date}T00:00:00`).toLocaleDateString('vi-VN', { weekday: 'short', day: '2-digit', month: '2-digit' })).join(' · ') : week.filter((day) => item.workingDays.includes(day.id)).map((day) => day.label).join(' · ')} · {item.start}–{item.end}</> : 'Chưa thiết lập lịch làm'}</div></div><span className={`schedule-state ${item ? 'assigned' : ''}`}>{item ? 'Đã xếp ca' : 'Chưa xếp ca'}</span></article>; }) : <div className="empty">Danh sách chuyên viên sẽ xuất hiện tại đây.</div>}</section></div></>;
}

export function AdminDashboard({ appointments, reviews, onOpenReports, onOpenApprovals }) {
  const [accounts, setAccounts] = useState(() => { try { const value = JSON.parse(localStorage.getItem(accountStorageKey) || '[]'); return Array.isArray(value) ? value : []; } catch { return []; } });
  useEffect(() => {
    if (!isSupabaseConfigured) return undefined;
    let active = true;
    listProfilesCloud().then((profiles) => { if (active) setAccounts(profiles); }).catch((error) => console.error('Could not load admin dashboard profiles:', error));
    return () => { active = false; };
  }, []);
  const now = new Date(); const year = now.getFullYear(); const monthPrefix = `${year}-${String(now.getMonth()+1).padStart(2,'0')}`;
  const thisMonth = appointments.filter((item) => String(item.date || '').startsWith(monthPrefix));
  const completed = thisMonth.filter((item) => item.status === 'completed');
  const revenue = completed.reduce((sum,item) => sum + (Number(item.price)||0),0);
  const cancelled = thisMonth.filter((item) => item.status === 'cancelled').length;
  const cancelRate = thisMonth.length ? cancelled / thisMonth.length * 100 : 0;
  const pending = accounts.filter((account) => account.role === 'staff' && account.status === 'pending');
  const approvedBranchCount = new Set(accounts.filter((account) => account.role === 'staff' && !['pending','cancelled'].includes(account.status)).map((account) => String(account.branch || '').trim()).filter(Boolean)).size;
  const rating = reviews.length ? reviews.reduce((sum,item) => sum + (Number(item.rating)||0),0) / reviews.length : 0;
  const monthlyRevenue = (targetYear,targetMonth) => appointments.filter((item) => item.status === 'completed' && String(item.date||'').startsWith(`${targetYear}-${String(targetMonth+1).padStart(2,'0')}`)).reduce((sum,item) => sum+(Number(item.price)||0),0);
  const monthly = Array.from({length:12},(_,index)=>[monthlyRevenue(year,index),monthlyRevenue(year-1,index)]);
  const maxRevenue = Math.max(1,...monthly.flat());
  const formatRevenue = (value) => money(value);
  return <><div className="title-row"><div><div className="eyebrow">TRUNG TÂM ĐIỀU HÀNH · EDENSPA</div><h1>Tổng quan hệ thống</h1><div className="sub">Số liệu tính từ lịch hẹn, đánh giá và tài khoản trên trình duyệt này.</div></div><button className="btn light" onClick={onOpenReports}>Báo cáo doanh thu →</button></div><div className="stat-grid"><div className="stat"><div className="stat-label">DOANH THU THÁNG NÀY</div><div className="stat-num">{formatRevenue(revenue)}</div><div className="stat-foot">Từ {completed.length} lịch đã hoàn thành</div></div><div className="stat"><div className="stat-label">LỊCH HẸN HOÀN THÀNH</div><div className="stat-num">{completed.length}</div><div className="stat-foot">Trong tháng {now.toLocaleDateString('vi-VN',{month:'2-digit',year:'numeric'})}</div></div><div className="stat"><div className="stat-label">CƠ SỞ CÓ CHUYÊN VIÊN ĐÃ DUYỆT</div><div className="stat-num">{approvedBranchCount}</div><div className="stat-foot warm">Đếm tên cơ sở khác nhau trong hồ sơ chuyên viên đã duyệt</div></div><div className="stat"><div className="stat-label">TỶ LỆ HỦY THÁNG NÀY</div><div className="stat-num">{cancelRate.toFixed(1)}%</div><div className="stat-foot">{cancelled} / {thisMonth.length} lịch trong tháng</div></div></div><section className="panel"><div className="section-head" style={{margin:0}}><div><h3>Doanh thu theo tháng</h3><div className="sub">Năm {year} · đồng</div></div></div><div className="chart-wrap">{monthly.map(([current,previous],index)=><div className="bar-group" key={index}><span className="bar" style={{height:`${current?Math.max(2,current/maxRevenue*100):0}%`}} title={`Năm ${year}: ${money(current)}`}/><span className="bar dark" style={{height:`${previous?Math.max(2,previous/maxRevenue*100):0}%`}} title={`Năm ${year-1}: ${money(previous)}`}/><small className="bar-label">T{index+1}</small></div>)}</div><div className="legend"><span><i/>Doanh thu {year}</span><span><i className="prev"/>Doanh thu {year-1}</span></div></section><div className="columns"><section className="panel"><div className="section-head" style={{margin:0}}><h3>Hồ sơ chuyên viên chờ duyệt</h3><button type="button" className="btn light small" onClick={onOpenApprovals}>Xem hồ sơ →</button></div>{pending.length ? pending.slice(0,5).map((account)=><div className="pending-card" key={account.id}><div className="emoji">♙</div><div><b>{account.name||'Chưa cập nhật tên'}</b><small>{account.branch||'Chưa cung cấp cơ sở'} · Đăng ký chuyên viên</small></div><button type="button" className="btn small" onClick={onOpenApprovals}>Xem →</button></div>) : <div className="empty">Không có hồ sơ đăng ký chuyên viên/chủ cơ sở đang chờ duyệt.</div>}</section><section className="panel"><h3>Chỉ số vận hành</h3><div className="review"><div className="review-top"><b>Điểm đánh giá trung bình</b><span className="rating">{reviews.length?`★ ${rating.toFixed(2)} / 5`:'—'}</span></div><p>{reviews.length?`Từ ${reviews.length} đánh giá đã gửi.`:'Chưa có đánh giá trong dữ liệu hiện tại.'}</p></div><div className="review"><div className="review-top"><b>Tỷ lệ hủy lịch</b><span>{cancelRate.toFixed(1)}%</span></div><p>{cancelled} lịch hủy ÷ {thisMonth.length} lịch trong tháng × 100.</p></div></section></div></>;
}
