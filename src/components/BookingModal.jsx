import { useEffect, useMemo, useState } from 'react';
import { services as defaultServices } from '../data/services.js';

const openingMinutes = 9 * 60;
const closingMinutes = 20 * 60;
const times = Array.from({ length: (closingMinutes - openingMinutes) / 30 }, (_, index) => {
  const minutes = openingMinutes + index * 30;
  return `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
});
const localDateValue = (date = new Date()) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
const today = () => localDateValue();
const nextDay = () => { const date = new Date(); date.setDate(date.getDate() + 1); return localDateValue(date); };
const toMinutes = (time) => { const [hour, minute] = time.split(':').map(Number); return hour * 60 + minute; };

export default function BookingModal({ initialService, appointments, catalogServices = defaultServices, voucherAvailable = false, staffAccount = null, onClose, onConfirm }) {
  const [serviceId, setServiceId] = useState(initialService || catalogServices[0]?.id || '');
  const [date, setDate] = useState(nextDay());
  const [staffId, setStaffId] = useState('');
  const [time, setTime] = useState('');
  const [note, setNote] = useState('');
  const [registeredStaff] = useState(() => {
    try { return JSON.parse(localStorage.getItem('edenspa_accounts_v1') || '[]').filter((account) => account.role === 'staff' && !['pending', 'cancelled', 'rejected'].includes(account.status)); }
    catch { return []; }
  });
  const [staffServiceMap] = useState(() => {
    try { return JSON.parse(localStorage.getItem('edenspa_staff_services_v1') || '{}'); }
    catch { return {}; }
  });
  const [staffSchedules] = useState(() => {
    try { return JSON.parse(localStorage.getItem('edenspa_staff_schedules_v1') || '{}'); }
    catch { return {}; }
  });
  const availableServices = staffAccount ? catalogServices.filter((item) => (staffServiceMap[staffAccount.id] || []).includes(item.id)) : catalogServices;
  const service = availableServices.find((item) => item.id === serviceId) || availableServices[0] || catalogServices[0] || { id: '', name: '', duration: 30, price: 0, staff: [] };
  const staffOptions = staffAccount
    ? (availableServices.length ? [staffAccount] : [])
    : registeredStaff.length
      ? registeredStaff.filter((account) => (staffServiceMap[account.id] || []).includes(service.id))
      : service.staff.map((name) => ({ id: `sample:${name}`, name }));
  const selectedStaff = staffOptions.find((person) => person.id === staffId) || staffOptions[0];
  useEffect(() => { setStaffId(staffOptions[0]?.id || ''); setTime(''); }, [serviceId]);

  const booked = useMemo(() => appointments.filter((item) => item.date === date && item.status !== 'cancelled' && (item.staffId ? item.staffId === selectedStaff?.id : item.staff === selectedStaff?.name)), [appointments, date, selectedStaff]);
  const getUnavailableReason = (slot) => {
    const start = toMinutes(slot);
    if (!selectedStaff) return 'Chưa có chuyên viên nhận dịch vụ này';
    const staffSchedule = staffSchedules[selectedStaff.id];
    if (staffSchedule) {
      if (staffSchedule.startDate && date < staffSchedule.startDate) return 'Lịch phân công chưa bắt đầu';
      if (staffSchedule.endDate && date > staffSchedule.endDate) return 'Lịch phân công đã kết thúc';
      if (staffSchedule.endDate && Array.isArray(staffSchedule.workingDates)) {
        if (!staffSchedule.workingDates.includes(date)) return 'Chuyên viên không làm ngày này';
      } else {
        const day = new Date(`${date}T00:00:00`).getDay();
        if (!staffSchedule.workingDays.includes(day)) return 'Chuyên viên nghỉ ngày này';
      }
      if (start < toMinutes(staffSchedule.start) || start + service.duration > toMinutes(staffSchedule.end)) return 'Ngoài giờ làm việc';
    }
    if (date === today()) {
      const now = new Date();
      if (start <= now.getHours() * 60 + now.getMinutes()) return 'Khung giờ đã qua';
    }
    const overlap = booked.some((appointment) => {
      const appointmentService = catalogServices.find((item) => item.name === appointment.service);
      const duration = Number(appointment.duration) || appointmentService?.duration || 60;
      const occupiedStart = toMinutes(appointment.time);
      return start < occupiedStart + duration && occupiedStart < start + service.duration;
    });
    return overlap ? 'Khung giờ đã có lịch hẹn' : '';
  };
  const availableCount = times.filter((slot) => !getUnavailableReason(slot)).length;
  const canConfirm = Boolean(date && time && selectedStaff) && !getUnavailableReason(time);
  const voucherDiscount = voucherAvailable ? Math.min(50000, service.price) : 0;

  const confirm = () => {
    if (!canConfirm) return;
    onConfirm({ service: service.name, staff: selectedStaff.name, staffId: selectedStaff.id?.startsWith('sample:') ? '' : selectedStaff.id, date, time, price: service.price - voucherDiscount, originalPrice: service.price, discount: voucherDiscount, usedVoucher: voucherDiscount > 0, duration: service.duration, note: note.trim() });
  };

  return (
    <div className="modal-backdrop show" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className="modal booking-modal" role="dialog" aria-modal="true" aria-labelledby="booking-title">
        <div className="modal-head"><div><div className="eyebrow">ĐẶT LỊCH DỊCH VỤ</div><h2 id="booking-title">Chọn lịch hẹn phù hợp</h2></div><button className="close" aria-label="Đóng biểu mẫu" onClick={onClose}>×</button></div>
        <div className="step-label">Chọn dịch vụ, chuyên viên và khung giờ còn trống</div>
        <div className="form-row"><div className="field"><label>DỊCH VỤ</label><select disabled={!availableServices.length} value={service.id} onChange={(event) => { setServiceId(event.target.value); setTime(''); }}>{availableServices.length ? availableServices.map((item) => <option key={item.id} value={item.id}>{item.name} · {new Intl.NumberFormat('vi-VN').format(item.price)}₫</option>) : <option value="">{staffAccount ? 'Bạn chưa bật dịch vụ nhận khách' : 'Chưa có dịch vụ trong danh mục'}</option>}</select></div><div className="field"><label>CHUYÊN VIÊN</label><select value={selectedStaff?.id || ''} disabled={!staffOptions.length} onChange={(event) => { setStaffId(event.target.value); setTime(''); }}>{staffOptions.length ? staffOptions.map((person) => <option key={person.id} value={person.id}>{person.name}</option>) : <option value="">Chưa có chuyên viên nhận dịch vụ</option>}</select></div></div>
        <div className="form-row"><div className="field"><label>NGÀY HẸN</label><input type="date" min={today()} value={date} required onChange={(event) => { setDate(event.target.value); setTime(''); }} /></div><div className="field"><label>CƠ SỞ</label><select><option>EdenSpa · An Nhiên Beauty House</option><option>EdenSpa · Quận 3</option><option>EdenSpa · Quận 12</option></select></div></div>
        <div className="field"><div className="booking-section-label"><label>KHUNG GIỜ — CHỌN MỘT</label><small>09:00–20:00 · mỗi 30 phút</small></div><div className="slots">{times.map((slot) => { const reason = getUnavailableReason(slot); return <button type="button" key={slot} className={`slot ${time === slot ? 'selected' : ''} ${reason ? 'unavailable' : ''}`} disabled={Boolean(reason)} title={reason || `Chọn ${slot}`} aria-pressed={time === slot} onClick={() => setTime(slot)}>{slot}{reason && <small>{reason.includes('đã có lịch') ? 'Đã đặt' : reason.includes('đã qua') ? 'Đã qua' : 'Không khả dụng'}</small>}</button>; })}</div><div className="slot-count">Còn {availableCount} khung giờ trống cho dịch vụ này.</div></div>
        <div className="field booking-note"><label htmlFor="booking-note">GHI CHÚ THÊM (KHÔNG BẮT BUỘC)</label><textarea id="booking-note" value={note} onChange={(event) => setNote(event.target.value)} placeholder="Ví dụ: da nhạy cảm, muốn phòng yên tĩnh…" rows="2" /></div>
        {voucherDiscount > 0 && <div className="booking-voucher-note">✦ Voucher thành viên đã áp dụng: giảm {new Intl.NumberFormat('vi-VN').format(voucherDiscount)}₫.</div>}
        <div className="modal-foot"><small>{canConfirm ? <>{date} · {time} · {service.duration} phút · {voucherDiscount > 0 && <><s>{new Intl.NumberFormat('vi-VN').format(service.price)}₫</s> → </>}{new Intl.NumberFormat('vi-VN').format(service.price - voucherDiscount)}₫</> : 'Chọn một khung giờ còn trống để tiếp tục.'}</small>{canConfirm && <button className="btn" onClick={confirm}>Xác nhận đặt lịch →</button>}</div>
      </section>
    </div>
  );
}
