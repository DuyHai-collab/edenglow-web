# Tạo Supabase project cho EdenSpa

## 1. Tạo project

1. Đăng nhập hoặc tạo tài khoản tại [supabase.com/dashboard](https://supabase.com/dashboard).
2. Chọn **New project**, tạo organization nếu Supabase yêu cầu.
3. Đặt tên project `EdenSpa`, tạo database password và lưu password đó ở nơi riêng tư.
4. Chọn region gần người dùng (Singapore nếu có), rồi đợi trạng thái project sẵn sàng.

## 2. Tạo các bảng

Trong project, mở **SQL Editor → New query**. Mở `supabase/schema.sql` trong dự án, sao chép toàn bộ vào SQL Editor rồi chọn **Run**. Tiếp tục làm tương tự với `supabase/seed.sql` để nạp danh mục dịch vụ mẫu.

Schema bật Row Level Security và giới hạn lịch theo khách hàng/chuyên viên/quản trị viên. Chạy schema trước, seed sau.

## 3. Lấy cấu hình frontend

Trong Dashboard chọn **Project Settings → API** (hoặc nút **Connect**), sao chép **Project URL** và **publishable key**. Tạo `.env.local` tại thư mục gốc dự án:

```dotenv
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=your-publishable-key
```

Thay giá trị mẫu bằng thông tin project. Sau đó khởi động lại Vite bằng `npm.cmd run dev` để Vite đọc biến môi trường.

Chỉ dùng publishable key ở frontend. Không đưa database password, `service_role` hay secret key vào React, GitHub hoặc ảnh chụp màn hình. Tệp `.env.local` đã được thêm vào `.gitignore`.

## 4. Cấu hình đăng nhập

- Có thể dùng email/password trước; kiểm tra **Authentication → Providers → Email** và thiết lập URL chuyển hướng trong **Authentication → URL Configuration** cho môi trường local.
- Đăng nhập bằng số điện thoại cần bật Phone provider, cấu hình nhà cung cấp SMS và mẫu OTP. Chỉ nhập số điện thoại vào biểu mẫu sẽ không đủ để gửi mã xác minh.
- Đăng ký chuyên viên tạo hồ sơ `pending`; quản trị viên cần duyệt hồ sơ trước khi chuyên viên có quyền vào hệ thống.
- Không tạo tài khoản quản trị bằng biểu mẫu đăng ký công khai. Đăng ký một tài khoản riêng, tìm đúng email trong `public.profiles`, rồi cấp quyền bằng SQL Editor:

```sql
update public.profiles
set role = 'admin', status = 'active'
where email = 'admin@gmail.com';
```

## 5. Dữ liệu hiện có

Dữ liệu mẫu đang nằm trong `localStorage` của trình duyệt, không tự chuyển sang Supabase. Khi chuyển sang backend, hãy tạo/tái đăng ký tài khoản; không sao chép mật khẩu hash cũ sang database. Có thể xuất các lịch hoặc dữ liệu demo cần giữ rồi nhập lại sau khi đã xác định đúng chủ sở hữu.

> Nếu bảng Supabase báo permission/RLS error, kiểm tra lần lượt schema, seed, trạng thái đăng nhập và policy. Không khắc phục bằng cách tắt RLS hoặc đưa secret key vào frontend.
