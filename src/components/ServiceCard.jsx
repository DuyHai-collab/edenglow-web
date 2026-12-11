export default function ServiceCard({ service, onBook, rating = service.rating, isFavorite = false, onToggleFavorite }) {
  return (
    <article className="service-card" onClick={() => onBook(service.id)}>
      <div className={`service-img ${service.type}`}>
        <span className="badge">{service.category}</span>{service.emoji}
        {onToggleFavorite && <button type="button" className={`service-favorite ${isFavorite ? 'active' : ''}`} aria-label={isFavorite ? `Bỏ ${service.name} khỏi yêu thích` : `Thêm ${service.name} vào yêu thích`} aria-pressed={isFavorite} onClick={(event) => { event.stopPropagation(); onToggleFavorite(service.id); }}>{isFavorite ? '♥' : '♡'}</button>}
      </div>
      <div className="card-body">
        <h4>{service.name}</h4>
        <div className="meta"><span>◷ {service.duration} phút</span><span>✦ {service.staff.length} chuyên viên</span></div>
        <div className="price-row"><span className="price">{new Intl.NumberFormat('vi-VN').format(service.price)}₫ <small>/ buổi</small></span><span className="rating">★ {rating}</span></div>
      </div>
    </article>
  );
}
