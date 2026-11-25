# Website bán cà phê (kiểu Highlands) — MERN

React (Vite) + Node.js/Express + MongoDB.

## 1. Yêu cầu
- Node.js 18+
- MongoDB chạy ở máy (MongoDB Community) hoặc dùng MongoDB Atlas (đổi `MONGO_URI`)
- VS Code

## 2. Cài đặt & chạy

Mở 2 terminal trong VS Code.

**Terminal 1 – Backend**
```bash
cd server
npm install
cp .env.example .env      # Windows: copy .env.example .env
npm run seed              # tạo dữ liệu mẫu (danh mục, sản phẩm, mã giảm giá, tài khoản)
npm run dev               # http://localhost:5000
```

**Terminal 2 – Frontend**
```bash
cd client
npm install
npm run dev               # http://localhost:5173
```

## 3. Tài khoản mẫu (sau khi chạy `npm run seed`)
| Vai trò | Email | Mật khẩu |
|---|---|---|
| Admin | admin@highlands.test | admin123 |
| Nhân viên (quyền: đơn hàng, sản phẩm) | staff@highlands.test | staff123 |
| Khách hàng | khach@highlands.test | khach123 |

Mã giảm giá mẫu: `WELCOME10` (10%, đơn từ 50.000đ), `GIAM20K` (20.000đ, đơn từ 100.000đ).

## 4. Cấu trúc thư mục
```
server/
  server.js            khởi động Express
  seed.js              dữ liệu mẫu
  config/db.js         kết nối MongoDB
  models/              User, Category, Product, Order, Coupon, Review
  middleware/auth.js   JWT + phân quyền (protect, staffOnly, adminOnly)
  routes/              auth, products, categories, orders, coupons, admin
client/
  src/
    App.jsx            khai báo route
    api.js             hàm gọi API
    context/           AuthContext (đăng nhập, yêu thích), CartContext (giỏ hàng)
    components/        Header, ProductCard, Toast, Guards
    pages/             Home, Products, ProductDetail, Cart, Checkout, Orders,
                       OrderDetail, Auth (đăng nhập/đăng ký/quên MK), Profile, Wishlist
    admin/             Dashboard, AdminProducts, AdminOrders, AdminCustomers,
                       AdminCoupons, AdminCategories, AdminStaff
    styles.css         toàn bộ giao diện (màu đỏ kiểu Highlands)
```

## 4b. Khách quét QR, không cần đăng nhập
- Admin vào **Trang quản trị > QR đặt món tại bàn**, nhập địa chỉ website và danh sách bàn (ví dụ `1-10`), bấm in.
- Mỗi QR mở `<website>/?table=<số bàn>`. Khách quét xong thấy thực đơn kèm dòng "Bạn đang gọi món tại bàn X", chọn món và đặt luôn, không cần tài khoản (tên/SĐT không bắt buộc).
- Khách theo dõi đơn ở trang "Đơn của tôi" (`/track`), tự cập nhật mỗi 10 giây, hủy được khi đơn còn "Chờ xác nhận". Đơn được liên kết với thiết bị bằng một mã bí mật (`trackToken`).
- Admin thấy số bàn và nhãn "không đăng nhập" ở trang Đơn hàng.
- **Thử bằng điện thoại:** localhost không dùng được. Chạy `ipconfig` lấy địa chỉ IPv4 của máy (ví dụ 192.168.1.10), nhập `http://192.168.1.10:5173` vào trang QR, điện thoại phải cùng Wi-Fi. Khi chạy thật, dùng tên miền của quán.
- Giao hàng tận nơi (không có `?table=`) cũng đặt được không cần đăng nhập, nhưng bắt buộc nhập tên, SĐT, địa chỉ.
- Chống đặt đơn rác: nên bổ sung giới hạn tần suất (`express-rate-limit`) khi đưa lên mạng thật.

## 4c. Triển khai lên Render
1. Đẩy toàn bộ thư mục `highlands-shop` lên GitHub (file `.env` đã nằm trong `.gitignore`, không bị đẩy lên).
2. MongoDB Atlas: vào **Security > Network Access**, thêm `0.0.0.0/0` (Render không có IP cố định).
3. Render: **New > Blueprint**, chọn repo (Render đọc file `render.yaml`) hoặc **New > Web Service** với:
   - Build Command: `cd client && npm install --include=dev && npm run build && cd ../server && npm install`
   - Start Command: `cd server && node server.js`
   - Health Check Path: `/api/health`
4. Environment: `MONGO_URI` (chuỗi Atlas), `JWT_SECRET` (chuỗi ngẫu nhiên dài), `NODE_VERSION` = 20.
5. Dữ liệu mẫu: chạy `npm run seed` một lần trên máy bạn với cùng `MONGO_URI` của Atlas.
6. Sau khi deploy, dùng địa chỉ `https://<tên>.onrender.com` làm địa chỉ cho mã QR ở trang admin.
Gói Free sẽ ngủ sau một thời gian không có truy cập, lần mở đầu có thể chậm khoảng một phút.

## 5. Đối chiếu chức năng với đề bài

**Khách hàng**: trang chủ (banner, giới thiệu, bán chạy, món mới, khuyến mãi) · danh sách/chi tiết/tìm kiếm/lọc danh mục + giá/sắp xếp giá · giỏ hàng (thêm, xóa, đổi số lượng, tổng tiền, mã giảm giá) · đặt hàng (thông tin người nhận, địa chỉ, COD/VNPay/MoMo) · lịch sử, theo dõi trạng thái, hủy đơn khi còn "Chờ xác nhận" · tài khoản (đăng ký, đăng nhập/xuất, quên/đổi mật khẩu, cập nhật thông tin, quản lý địa chỉ) · đánh giá sao + nhận xét (chỉ khách đã mua và đơn đã giao) · yêu thích, xem mã giảm giá.

**Admin**: dashboard (doanh thu, đơn, khách, sản phẩm, biểu đồ ngày/tháng/năm) · sản phẩm (thêm/sửa/xóa, upload ảnh, giá, tồn kho, ẩn/hiện) · đơn hàng (xác nhận, cập nhật trạng thái, xác nhận thanh toán, hủy) · khách hàng (tìm kiếm, khóa/mở khóa, lịch sử mua) · khuyến mãi (thời gian, số lượng, đơn tối thiểu) · danh mục · báo cáo + xuất Excel · tài khoản nhân viên & phân quyền.

## 6. Những chỗ còn là bản demo (bạn nên nâng cấp)
- **VNPay / MoMo**: chưa gọi cổng thanh toán thật. Đơn được lưu với phương thức đã chọn, admin bấm "Xác nhận thanh toán". Muốn tích hợp thật cần đăng ký tài khoản sandbox của VNPay/MoMo, tạo URL thanh toán ở server và xử lý callback (IPN).
- **Quên mật khẩu**: chưa gửi email; trang sẽ hiển thị liên kết đặt lại ngay. Thực tế dùng `nodemailer` để gửi.
- **Upload ảnh**: ảnh được thu nhỏ và lưu thẳng vào MongoDB dạng base64. Dự án thật nên dùng Cloudinary/S3.
- **Thông báo khuyến mãi**: hiện hiển thị mã trên trang chủ/trang yêu thích; chưa có email/push.
- **Tên thương hiệu**: đổi `BRAND` trong `client/src/utils.js`. Mình không dùng logo/hình ảnh của Highlands; hãy dùng ảnh và nội dung của chính bạn.

## 7. Gợi ý học tiếp
1. Đọc `server/routes/orders.js` (logic đặt hàng, trừ kho, mã giảm giá, hoàn kho khi hủy).
2. Đọc `client/src/context/CartContext.jsx` rồi `pages/Cart.jsx`.
3. Thử thêm chức năng mới (ví dụ phí vận chuyển) để làm quen luồng: model → route → trang React.
