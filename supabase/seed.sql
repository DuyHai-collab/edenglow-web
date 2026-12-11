-- Initial EdenSpa service catalog. Safe to run repeatedly.
insert into public.services (id, name, category, duration_minutes, price, rating, type, emoji) values
  ('facial', 'Chăm sóc da chuyên sâu', 'Chăm sóc da', 75, 650000, 4.9, 'skin', '🧖🏻‍♀️'),
  ('massage', 'Massage thư giãn Aroma', 'Massage', 60, 490000, 4.8, 'massage', '🪷'),
  ('nails', 'Sơn gel & chăm sóc móng', 'Nail', 50, 320000, 4.9, 'nail', '💅🏻'),
  ('hair', 'Gội đầu dưỡng sinh', 'Thư giãn', 45, 250000, 4.7, 'hair', '💆🏻‍♀️'),
  ('massage-stone', 'Massage đá nóng toàn thân', 'Massage', 90, 790000, 4.9, 'massage', '🪨'),
  ('massage-neck', 'Massage cổ vai gáy', 'Massage', 45, 350000, 4.8, 'massage', '🙆🏻‍♀️'),
  ('nails-art', 'Nail art thiết kế theo yêu cầu', 'Nail', 75, 450000, 4.9, 'nail', '💅🏻'),
  ('nails-care', 'Manicure & chăm sóc móng', 'Nail', 40, 220000, 4.7, 'nail', '✨'),
  ('hair-therapy', 'Ủ tóc phục hồi chuyên sâu', 'Chăm sóc tóc', 60, 390000, 4.8, 'hair', '🧖🏻‍♀️'),
  ('hair-herbal', 'Gội đầu thảo mộc thư giãn', 'Chăm sóc tóc', 60, 310000, 4.8, 'hair', '🌿'),
  ('body-scrub', 'Tẩy tế bào chết toàn thân', 'Chăm sóc cơ thể', 60, 520000, 4.8, 'body', '🧴'),
  ('eyelash', 'Nối mi tự nhiên', 'Mi & mày', 90, 420000, 4.8, 'lash', '👁️'),
  ('makeup', 'Trang điểm dự tiệc', 'Trang điểm', 60, 600000, 4.9, 'makeup', '💄')
on conflict (id) do update set
  name = excluded.name, category = excluded.category, duration_minutes = excluded.duration_minutes,
  price = excluded.price, rating = excluded.rating, type = excluded.type, emoji = excluded.emoji, active = true, updated_at = now();
