# Kế Hoạch Triển Khai Ứng Dụng Quản Lý Logistics — SwiftLogix VN

> [!NOTE]
> **Mục tiêu:** Xây dựng ứng dụng web quản lý Logistics & vận chuyển hàng hóa hiện đại, dễ sử dụng trên cả **điện thoại** và **máy tính**, tông màu **xanh dương – trắng**, sử dụng **dữ liệu mẫu thực tế** và lưu trữ bền vững bằng **`localStorage`** (chưa cần backend).

> [!IMPORTANT]
> **Lưu ý về trạng thái thư mục hiện tại (`c:\Projects\Web`):**
> Hiện workspace đang chứa phiên bản chạy backend **Express + SQLite (`server/`, `data/`)** từ yêu cầu trước. Khi bạn xác nhận kế hoạch này, ứng dụng sẽ được tái cấu trúc sang kiến trúc **thuần Frontend + `localStorage`**, loại bỏ hoàn toàn sự phụ thuộc vào `/api/*` để có thể chạy độc lập chỉ bằng `npm run dev` hoặc triển khai trực tiếp lên các nền tảng static (Vercel, Netlify, GitHub Pages...).

---

## 1. Tổng Quan & Phân Tích Yêu Cầu

### 1.1. Bảng phân tích nhóm chức năng

| STT | Nhóm chức năng | Yêu cầu nghiệp vụ chi tiết | Màn hình đảm nhận |
| :-: | :--- | :--- | :--- |
| 1 | **Quản lý đơn hàng & Tạo đơn** | Tạo vận đơn mới, tự động sinh mã `SLX-YYYYMMDD-XXXX`, lọc/tìm kiếm theo mã, tên, SĐT, trạng thái, dịch vụ, kho; cập nhật trạng thái & điều phối tài xế/xe/kho; xóa đơn. | Quản lý đơn hàng, Tạo đơn hàng |
| 2 | **Thông tin Người gửi & Người nhận** | Quản lý danh bạ khách hàng/đối tác (CRUD), phân vai trò (`Người gửi` / `Người nhận` / `Cả hai`), thống kê số đơn gửi/nhận & tổng cước; chọn nhanh khi tạo đơn hoặc lưu mới trực tiếp từ form tạo đơn. | Người gửi & nhận, Tạo đơn hàng |
| 3 | **Theo dõi trạng thái vận chuyển** | Theo dõi 7 trạng thái đơn hàng (`Chờ lấy`, `Đã lấy`, `Tại kho`, `Đang vận chuyển`, `Đang giao`, `Hoàn tất`, `Thất bại`), bản đồ SVG Việt Nam trực quan, mô phỏng di chuyển GPS phía client, check-in cập nhật vị trí & lịch sử hành trình. | Theo dõi trực tiếp, Chi tiết đơn hàng |
| 4 | **Tra cứu vận đơn** | Tìm kiếm nhanh theo 1 hoặc nhiều mã vận đơn hoặc số điện thoại; hiển thị stepper 6 bước, thông tin tuyến đường, tài xế phụ trách và timeline chi tiết. | Tra cứu vận đơn |
| 5 | **Quản lý Tài xế** | Quản lý hồ sơ, mã tài xế, SĐT, GPLX (hạng & số), khu vực hoạt động, đánh giá sao, xe đang gán, số đơn đang phụ trách & chuyển trạng thái nhanh (`Sẵn sàng` / `Đang giao hàng` / `Nghỉ phép`). | Quản lý tài xế |
| 6 | **Quản lý Phương tiện** | Quản lý biển số, loại xe, hãng, tải trọng tối đa, thể tích thùng, nhiên liệu, ngày bảo trì gần nhất, thanh đo tải trọng đang chở thực tế & trạng thái (`Sẵn sàng` / `Đang vận hành` / `Đang bảo trì`). | Quản lý phương tiện |
| 7 | **Quản lý Kho hàng & Nhập/Xuất kho** | Quản lý danh sách kho hub, sức chứa, diện tích, người phụ trách, tỷ lệ lấp đầy; lập phiếu **Nhập kho / Xuất kho** liên kết trực tiếp với đơn hàng và ghi nhật ký biến động. | Quản lý kho hàng |
| 8 | **Tính phí giao hàng & Bảng giá** | Tính cước theo vùng miền, khoảng cách, khối lượng thực vs quy đổi thể tích, COD, bảo hiểm, hàng dễ vỡ, VAT 8%; so sánh đồng thời 4 gói dịch vụ; chỉnh sửa bảng giá lưu vào `localStorage`. | Tính phí vận chuyển |
| 9 | **Thống kê doanh thu & Báo cáo** | Tổng hợp doanh thu cước, doanh thu đã hoàn tất, tiền COD, giá trị đơn trung bình (AOV), tỷ lệ giao thành công; biểu đồ xu hướng theo ngày, cơ cấu theo dịch vụ, top tuyến đường, top khách hàng & top tài xế. | Thống kê doanh thu, Tổng quan |
| 10 | **Tiện ích thực tế** | **In phiếu vận đơn** khổ A5 (mã vạch + QR theo mã đơn), **xuất CSV** chuẩn UTF-8 (mở tiếng Việt chuẩn trên Excel), **sao lưu / khôi phục JSON** và **khôi phục dữ liệu mẫu** cho `localStorage`. | Toàn hệ thống |

### 1.2. Yêu cầu phi chức năng
- **Trải nghiệm tức thì (Zero-latency):** Mọi thao tác đọc/ghi chạy trực tiếp trên React State đồng bộ với `localStorage`, không cần chờ mạng.
- **Lưu trữ bền vững:** F5 / đóng mở lại trình duyệt vẫn giữ nguyên toàn bộ dữ liệu đã tạo hoặc chỉnh sửa.
- **Responsive Mobile-First:** Thao tác mượt bằng một tay trên điện thoại (`360px–430px`) và tối ưu không gian đa cột trên máy tính (`1280px–1920px`).
- **Ngôn ngữ & Định dạng:** 100% tiếng Việt tự nhiên, định dạng tiền tệ VNĐ (`125.000 ₫`) và thời gian `DD/MM/YYYY HH:mm`.

---

## 2. Đề Xuất Thiết Kế UI/UX (Tông Xanh Dương – Trắng)

### 2.1. Hệ thống màu sắc & Phong cách thị giác
Định hướng thiết kế: **Gọn gàng – Tin cậy – Tốc độ cao** (lấy cảm hứng từ các nền tảng vận tải hiện đại, tối ưu độ tương phản để dễ đọc khi làm việc lâu hoặc xem ngoài trời trên điện thoại).

| Vai trò màu | Mã màu | Ứng dụng |
| :--- | :--- | :--- |
| **Primary Brand Blue** | `#0052CC` | Nút hành động chính (CTA), logo, đường tuyến đang chọn, điểm nhấn tiêu đề. |
| **Action / Hover Blue** | `#2563EB` | Biểu đồ chính, tab đang kích hoạt, hover nút, viền focus input. |
| **Soft Blue Surface** | `#EFF6FF` / `#DBEAFE` | Nền mục menu đang chọn, hộp thông tin người nhận, vùng nền bản đồ, gradient banner. |
| **Pure White** | `#FFFFFF` | Nền thẻ (card), sidebar, modal, header — tạo cảm giác sạch sẽ và an toàn. |
| **App Background** | `#F8FAFC` | Nền tổng thể giúp các thẻ trắng nổi bật nhẹ nhàng. |
| **Border & Divider** | `#E2E8F0` | Đường viền sắc nét, phân tách bảng và nhóm thông tin. |
| **Primary / Muted Text** | `#0F172A` / `#64748B` | Văn bản chính rõ ràng, nhãn phụ dễ quét bằng mắt. |

**Màu ngữ nghĩa cho 7 trạng thái đơn hàng:**
- `Chờ lấy hàng`: Vàng hổ phách (`amber`)
- `Đã lấy hàng`: Xanh trời (`sky`)
- `Đang tại kho`: Chàm (`indigo`)
- `Đang vận chuyển`: Xanh dương đậm (`blue` + chấm pulsing)
- `Đang giao hàng`: Xanh ngọc lơ (`cyan` + chấm pulsing)
- `Đã giao hàng`: Xanh lá (`emerald`)
- `Giao thất bại`: Đỏ hồng (`rose`)

### 2.2. Kiểu chữ (Typography)
- Phông chữ chính: **`Be Vietnam Pro`** (bổ trợ `Inter` & system sans-serif) — hiển thị dấu tiếng Việt sắc nét, hiện đại.
- Áp dụng `tabular-nums` cho tất cả con số tiền tệ, khối lượng, KPI và mã vận đơn (`font-mono`) để các cột thẳng hàng.

### 2.3. Bố cục Responsive trên Máy tính & Điện thoại
- **Máy tính (Desktop `>= 1024px`):**
  - **Sidebar trái cố định (`260px`)**: Logo SwiftLogix, nút nổi bật `+ Tạo đơn hàng mới`, 3 nhóm điều hướng (*Vận hành*, *Nguồn lực & Kho*, *Tài chính*), thẻ cam kết vận hành phía dưới.
  - **TopBar sticky (`64px`)**: Tiêu đề + mô tả ngắn trang hiện tại, ô tra cứu nhanh mã `SLX-...`, huy hiệu trạng thái **`Lưu localStorage`**, menu **Sao lưu / Khôi phục / Reset dữ liệu mẫu**, chuông thông báo hoạt động gần đây.
  - **Nội dung chính**: Lưới thẻ linh hoạt (`2–5 cột` tùy kích thước), bảng dữ liệu đầy đủ cột và bộ lọc ngang.
- **Điện thoại (Mobile `< 1024px`):**
  - Header gọn với nút mở **Drawer menu** (đầy đủ 11 màn hình) và chuông thông báo.
  - **Bottom Navigation Bar cố định 5 mục**: *Tổng quan* | *Đơn hàng* | **`+` Tạo đơn (nút tròn xanh nổi)** | *Theo dõi* | *Menu*.
  - Bảng dữ liệu tự động chuyển sang dạng **Card View** dễ chạm, modal hỗ trợ cuộn dọc mượt mà và chừa vùng an toàn (`safe-area-inset-bottom`).

### 2.4. Sơ đồ kiến trúc dữ liệu & điều hướng

```mermaid
flowchart TD
    UI["Giao diện React 19 (11 Màn hình Responsive)"] --> CTX["LogisticsContext (State đồng bộ toàn cục)"]
    CTX --> SVC["Domain Services (pricing.ts / geo.ts / analytics.ts)"]
    CTX --> STORE["StorageService (CRUD + Validate + Backup/Reset)"]
    STORE --> LS[("localStorage (7 khóa swiftlogix_v1_*)")]
    SEED["seedData.ts (Dữ liệu mẫu thực tế VN)"] -. "Tự động khởi tạo lần đầu" .-> STORE
    UI --> UTIL["Tiện ích (In vận đơn A5 / Xuất CSV UTF-8 / Export JSON)"]
    UI --> SIM["Client GPS Simulator (setInterval mô phỏng vị trí)"]
    SIM --> CTX
```

---

## 3. Bố Cục Chi Tiết 11 Màn Hình & Chức Năng

### 3.1. Tổng quan (Dashboard)
- **Bố cục:**
  - **Banner chào mừng xanh dương gradient:** Tóm tắt số đơn đang chạy, số tài xế và phương tiện sẵn sàng, kèm 3 nút thao tác nhanh (*Tạo đơn hàng*, *Theo dõi GPS*, *Tính cước*).
  - **Hàng 5 thẻ KPI:** Tổng đơn hàng, Đang vận chuyển, Tỷ lệ giao thành công (%), Doanh thu cước, Tổng COD đang thu hộ. Nhấn vào từng thẻ sẽ chuyển tới màn hình chi tiết tương ứng.
  - **Hàng biểu đồ (2/3 + 1/3):** Biểu đồ kết hợp doanh thu & số lượng đơn 14 ngày gần nhất (`Recharts ComposedChart`) + Phân bổ trạng thái 7 mức (thanh tiến trình).
  - **Hàng dưới (2/3 + 1/3):** Bảng 8 đơn hàng cập nhật gần nhất (nhấn mở modal chi tiết) + Thẻ tình trạng công suất 5 kho hub.

### 3.2. Quản lý Đơn hàng (Orders)
- **Bố cục:**
  - Thanh tìm kiếm (mã vận đơn, tên, SĐT, tên hàng), bộ lọc dịch vụ, kho hàng, nút **Xuất CSV** và `+ Tạo đơn`.
  - Dải **Tab trạng thái** có badge đếm số lượng theo thời gian thực.
  - **Desktop:** Bảng đầy đủ cột (*Mã vận đơn, Người gửi → Nhận, Hàng hóa, Dịch vụ, Tài xế/Kho, Trạng thái, Cước/COD, Thao tác*).
  - **Mobile:** Danh sách thẻ gọn rõ, hiển thị mã đơn, trạng thái, tuyến đường, tổng tiền và nút xem nhanh/in.
- **Modal Chi tiết & Điều phối đơn hàng:**
  - Thanh tiến trình 6 bước trực quan.
  - Thông tin đầy đủ Người gửi, Người nhận, Hàng hóa & Chi phí.
  - Form cập nhật **Trạng thái**, **Tài xế**, **Phương tiện**, **Kho phụ trách**, **Vị trí hiện tại**, **Ghi chú**.
  - Nút **Chuyển bước nhanh 1 chạm** (VD: *Xác nhận đã lấy hàng* → *Nhập kho* → *Xuất kho* → *Giao thành công*).
  - **Lịch sử hành trình (Timeline)** theo thứ tự mới nhất lên trên + nút **In phiếu vận đơn**.
- **Modal In phiếu vận đơn (A5):** Hiển thị logo SwiftLogix, mã vạch SVG, mã QR SVG, thông tin gửi/nhận, hộp nổi bật **Tiền thu hộ COD**, cảnh báo hàng dễ vỡ, ô chữ ký và nút `In phiếu vận đơn` (`window.print()`).

### 3.3. Tạo đơn hàng mới (Create Order)
- **Bố cục 2 cột trên Desktop (2/3 form + 1/3 tóm tắt dính khi cuộn), xếp dọc trên Mobile:**
  - **Bước 1 — Người gửi:** Chọn từ danh bạ có sẵn hoặc nhập mới + checkbox *"Lưu vào danh bạ khách hàng"*.
  - **Bước 2 — Người nhận:** Tương tự bước 1, hỗ trợ nhận dữ liệu truyền sẵn từ màn hình *Người gửi & nhận*.
  - **Bước 3 — Hàng hóa & Dịch vụ:** Tên hàng, danh mục, khối lượng (kg), kích thước `D × R × C` (cm), COD, giá trị khai báo, người trả cước, checkbox **Hàng dễ vỡ**, chọn **1 trong 4 gói dịch vụ** dạng thẻ có giá & thời gian dự kiến.
  - **Bước 4 — Điều phối ban đầu (tùy chọn):** Gán kho tiếp nhận, tài xế, xe và ghi chú giao nhận.
  - **Cột phải — Tạm tính cước trực tiếp:** Cập nhật ngay lập tức khi người dùng đổi tỉnh/thành, cân nặng hoặc dịch vụ; hiển thị rõ từng khoản phí + VAT 8% + nút **Tạo đơn hàng & Cấp mã vận đơn**.
  - Sau khi tạo thành công: Hiển thị thẻ xác nhận với mã đơn mới, nút **In vận đơn**, **Theo dõi ngay** và **Tạo đơn tiếp**.

### 3.4. Theo dõi trạng thái vận chuyển (Tracking Live)
- **Bố cục chia đôi (7/12 bản đồ + 5/12 danh sách & thông số trực tiếp):**
  - Thanh điều khiển trên cùng: Bộ lọc trạng thái, nút **Bật / Tạm dừng mô phỏng GPS** (chạy `setInterval` phía client cập nhật vị trí dọc tuyến Quốc lộ 1A thực tế) và nút **Cập nhật vị trí ngay**.
  - **Bản đồ SVG Việt Nam tương tác:** Phóng to/thu nhỏ/đặt lại, đánh dấu Hoàng Sa & Trường Sa, các kho hub (hình vuông xanh đậm), tuyến đường đang chọn (nét đứt chuyển động), điểm GPS phương tiện có hiệu ứng nhấp nháy & tooltip khi rê chuột/chạm.
  - **Panel phải:** Danh sách đơn đang vận chuyển kèm thanh phần trăm tiến độ; thẻ telemetry đơn đang chọn (tọa độ GPS, tài xế, biển số, vị trí hiện tại, 6 bước mini) và form **Check-in / Chuyển bước nhanh**.

### 3.5. Tra cứu vận đơn (Lookup)
- Khung tìm kiếm hero nền xanh gradient nổi bật, hỗ trợ nhập **1 hoặc nhiều mã vận đơn** (cách nhau bằng dấu phẩy) hoặc **số điện thoại**.
- Có sẵn dải **mã mẫu gợi ý** lấy trực tiếp từ dữ liệu `localStorage` để người dùng thử ngay 1 chạm.
- Kết quả hiển thị dạng thẻ tra cứu chuyên nghiệp: huy hiệu trạng thái, stepper 6 bước ngang, thông tin hàng hóa/người nhận/đơn vị vận chuyển, lịch sử hành trình chi tiết và nút **In vận đơn**.

### 3.6. Quản lý Người gửi & Người nhận (Contacts)
- Thanh lọc vai trò (*Tất cả / Người gửi / Người nhận*), ô tìm kiếm, nút **Xuất CSV** và `+ Thêm liên hệ`.
- Lưới thẻ đối tác (`1–3 cột`): tên, công ty, badge vai trò, SĐT, email, địa chỉ, ghi chú; thống kê thực tế (**Đã gửi**, **Đã nhận**, **Tổng cước**) được tính động từ danh sách đơn hàng.
- Nút thao tác nhanh: **Tạo đơn gửi / Giao đến** (chuyển thẳng sang form *Tạo đơn* và điền sẵn thông tin), **Sửa** và **Xóa** (có hộp thoại xác nhận).

### 3.7. Quản lý Tài xế (Drivers)
- Dải 4 KPI nhanh (*Tổng tài xế, Sẵn sàng, Đang giao hàng, Đang nghỉ phép*), tìm kiếm & lọc trạng thái.
- Thẻ tài xế hiển thị avatar chữ cái đầu, mã `TX-xxx`, số sao đánh giá, số chuyến hoàn tất, SĐT, khu vực, hạng GPLX, biển số xe đang phụ trách, số đơn đang giao.
- Đổi trạng thái trực tiếp bằng dropdown ngay trên thẻ + modal Thêm/Sửa/Xóa.

### 3.8. Quản lý Phương tiện (Vehicles)
- Dải 4 KPI nhanh (*Tổng đội xe, Sẵn sàng, Đang vận hành, Đang bảo trì*), tìm kiếm & lọc trạng thái.
- Thẻ phương tiện với biển số dạng nhãn xe chuẩn, loại/hãng xe, thanh đo **tải trọng đang chở / tải trọng tối đa** (tự động cộng từ các đơn đang chạy gán cho xe đó), thể tích thùng (`m³`), nhiên liệu, tài xế phụ trách, ngày bảo trì gần nhất.
- Đổi trạng thái nhanh + modal Thêm/Sửa/Xóa.

### 3.9. Quản lý Kho hàng & Nhập/Xuất kho (Warehouses)
- Dải 4 KPI (*Tổng kho hub, Tổng sức chứa, Đang lưu trữ, Tỷ lệ lấp đầy trung bình*).
- Lưới thẻ kho hàng với thanh công suất màu cảnh báo động (`<75%` xanh, `75–89%` vàng, `≥90%` đỏ), địa chỉ, người quản lý, diện tích (`m²`), số đơn đang chờ xuất.
- Nút **Nhập kho** và **Xuất kho** mở modal lập phiếu: chọn đơn hàng liên kết (tùy chọn), số kiện, người thực hiện, ghi chú → tự động cập nhật sức chứa kho, trạng thái đơn hàng, lịch sử hành trình đơn và thêm dòng vào bảng **Nhật ký nhập / xuất kho** bên dưới.

### 3.10. Tính phí giao hàng & Cấu hình bảng giá (Shipping Calculator)
- Hai tab gọn gàng:
  1. **Công cụ tính phí:** Chọn tỉnh/thành gửi & nhận, cân nặng thực tế, kích thước `D × R × C` (giải thích trực quan công thức quy đổi), tiền thu hộ COD, giá trị khai báo, hàng dễ vỡ. Hiển thị so sánh song song 4 gói cước (*Tiêu chuẩn, Giao nhanh, Hỏa tốc, Hàng nặng*), phiếu tạm tính chi tiết và nút **Tạo đơn hàng với thông số này**.
  2. **Cấu hình bảng giá:** Cho phép chỉnh sửa cước nội tỉnh, liên tỉnh cùng miền, liên miền, phụ phí vượt kg, % COD và phụ phí hàng dễ vỡ cho từng gói — lưu trực tiếp vào `localStorage` và áp dụng ngay cho toàn ứng dụng.

### 3.11. Thống kê doanh thu & Báo cáo (Revenue Analytics)
- Bộ lọc thời gian (`7 ngày / 30 ngày / 90 ngày / Tất cả`), lọc gói dịch vụ và nút **Xuất báo cáo CSV**.
- Dải 5 KPI tài chính (*Tổng doanh thu cước, Doanh thu đã hoàn tất, Tổng tiền COD, Giá trị đơn trung bình AOV, Tổng sản lượng & tỷ lệ thành công*).
- 3 biểu đồ trực quan (`Recharts`):
  - **Biểu đồ kết hợp (Area + Bar):** Doanh thu & số đơn theo từng ngày.
  - **Biểu đồ Donut (PieChart):** Cơ cấu doanh thu theo loại dịch vụ.
  - **Biểu đồ thanh ngang (BarChart):** Top tuyến vận chuyển doanh thu cao nhất.
- 2 bảng tổng hợp: **Top khách hàng đóng góp doanh thu** và **Bảng xếp hạng hiệu suất tài xế**.

---

## 4. Thiết Kế Lưu Trữ `localStorage` & Dữ Liệu Mẫu

### 4.1. Danh sách khóa `localStorage`
Toàn bộ dữ liệu có tiền tố `swiftlogix_v1_` để dễ quản lý phiên bản và tránh xung đột:

| Khóa `localStorage` | Nội dung lưu trữ | Liên kết chính |
| :--- | :--- | :--- |
| `swiftlogix_v1_rates` | 4 gói bảng giá dịch vụ vận chuyển | Dùng cho bộ tính phí & tạo đơn |
| `swiftlogix_v1_contacts` | Danh bạ người gửi & người nhận | Liên kết `sender_contact_id`, `receiver_contact_id` |
| `swiftlogix_v1_warehouses` | Danh sách kho hub & công suất hiện tại | Liên kết `warehouse_id` trên đơn & log kho |
| `swiftlogix_v1_vehicles` | Danh sách phương tiện vận tải | Liên kết `vehicle_id` trên tài xế & đơn |
| `swiftlogix_v1_drivers` | Danh sách tài xế | Liên kết `driver_id` trên đơn hàng |
| `swiftlogix_v1_orders` | Danh sách đơn hàng kèm mảng `events[]` lịch sử hành trình | Trung tâm toàn bộ nghiệp vụ & báo cáo |
| `swiftlogix_v1_warehouse_logs` | Nhật ký các phiếu nhập / xuất kho | Liên kết `warehouse_id`, `order_id` |

### 4.2. Công thức tính phí giao hàng
1. **Khối lượng quy đổi:** `volumetric = (dài_cm × rộng_cm × cao_cm) / 5000`
2. **Khối lượng tính cước:** `chargeable = max(thực_tế_kg, volumetric, 0.5)`
3. **Phân vùng tuyến đường:** `Nội tỉnh` (cùng tỉnh/TP), `Cùng miền` (Bắc/Trung/Nam), `Liên miền`.
4. **Cước vận chuyển:**
   - Cước cơ bản cho **2 kg đầu tiên** theo vùng và gói dịch vụ.
   - Phần vượt 2 kg làm tròn lên mỗi **0.5 kg** × đơn giá vượt kg.
5. **Phụ phí:**
   - **Phí COD** (nếu `cod > 0`): `max(cod_min_fee, cod × cod_rate_pct%)`
   - **Phí bảo hiểm** (nếu `declared_value > 1.000.000 ₫`): `declared_value × insurance_rate_pct%`
   - **Phụ phí dễ vỡ** (nếu chọn): cộng `fragile_fee` cố định theo gói.
6. **Tổng cước:** Làm tròn đến `500 ₫` của `(tạm tính × 1.08)` (đã bao gồm **VAT 8%**).

### 4.3. Bộ dữ liệu mẫu thực tế Việt Nam
Tự động khởi tạo khi mở ứng dụng lần đầu (khi chưa có dữ liệu trong `localStorage`):
- **14 tỉnh/thành phố lớn** với tọa độ GPS thực (TP.HCM, Hà Nội, Đà Nẵng, Hải Phòng, Cần Thơ, Bình Dương, Đồng Nai, Nha Trang, Huế, Bắc Ninh, Nghệ An, Vũng Tàu, Đà Lạt, Đắk Lắk).
- **4 gói dịch vụ**: *Tiêu chuẩn, Giao nhanh, Hỏa tốc, Hàng nặng*.
- **5 kho hub trung chuyển**: Tân Bình (TP.HCM), Long Biên (Hà Nội), Liên Chiểu (Đà Nẵng), Thuận An (Bình Dương), Cái Răng (Cần Thơ).
- **8 phương tiện vận tải** (xe máy điện, van 500kg, tải 1.5T–8T, container 15T) & **8 tài xế** liên kết thực tế.
- **12 đối tác người gửi / người nhận** mang tên công ty và cá nhân Việt Nam chân thực.
- **26 đơn hàng** trải dài 21 ngày gần nhất với đầy đủ 7 trạng thái, lịch sử hành trình và **14 nhật ký nhập/xuất kho**.

### 4.4. Cơ chế an toàn dữ liệu trên trình duyệt
- Đọc/ghi `localStorage` qua lớp wrapper có `try/catch` để xử lý lỗi JSON hỏng hoặc vượt dung lượng bộ nhớ.
- Hỗ trợ 3 nút tiện ích trong TopBar / Menu:
  - **Sao lưu dữ liệu (Xuất JSON):** Tải toàn bộ dữ liệu hiện tại thành 1 file `.json`.
  - **Khôi phục dữ liệu (Nhập JSON):** Nạp lại dữ liệu từ file sao lưu đã lưu.
  - **Khôi phục dữ liệu mẫu:** Xóa dữ liệu thử nghiệm và seed lại bộ mẫu chuẩn sau hộp thoại xác nhận.

---

## 5. Cấu Trúc Thư Mục & Lộ Trình Triển Khai

### 5.1. Cấu trúc thư mục thuần Frontend dự kiến
```text
c:\Projects\Web\
├── index.html
├── package.json              # Chỉ giữ dependencies frontend (react, recharts, lucide-react, tailwind...)
├── src/
│   ├── main.tsx
│   ├── App.tsx
│   ├── index.css             # Tailwind + @media print cho phiếu vận đơn
│   ├── types/
│   │   └── logistics.ts      # Kiểu dữ liệu TypeScript toàn hệ thống
│   ├── services/
│   │   ├── geo.ts            # Tọa độ 14 tỉnh/thành, khoảng cách Haversine, tuyến đường QL1A
│   │   ├── pricing.ts        # Công thức tính cước & ETA
│   │   └── analytics.ts      # Tổng hợp KPI dashboard, chuỗi ngày, top tuyến/KH/tài xế
│   ├── storage/
│   │   ├── storage.ts        # Wrapper đọc/ghi localStorage, Backup/Restore JSON, Reset
│   │   └── seedData.ts       # Dữ liệu mẫu thực tế Việt Nam
│   ├── context/
│   │   └── LogisticsContext.tsx  # Quản lý state tập trung + CRUD + GPS simulator client
│   ├── utils/
│   │   └── format.ts         # Định dạng VNĐ, ngày giờ, badge trạng thái, xuất CSV UTF-8
│   ├── components/
│   │   ├── layout/           # Sidebar, TopBar, MobileBottomNav
│   │   ├── common/           # Modal, ConfirmDialog, ToastContainer, StatusBadge, WaybillPrintModal
│   │   └── map/              # VietnamTrackingMap (SVG tương tác)
│   └── pages/                # Đầy đủ 11 màn hình chức năng
```

### 5.2. Lộ trình thực hiện (5 bước)
1. **Bước 1 — Dựng tầng dữ liệu & nghiệp vụ client:** Tạo `src/services/geo.ts`, `src/services/pricing.ts`, `src/services/analytics.ts`, `src/storage/seedData.ts`, `src/storage/storage.ts` (kèm Backup/Restore JSON & Reset mẫu).
2. **Bước 2 — Xây dựng `LogisticsContext`:** Gom toàn bộ CRUD (Đơn hàng, Liên hệ, Tài xế, Phương tiện, Kho & Nhập/Xuất kho, Bảng giá) và bộ mô phỏng GPS phía client (`setInterval`), tự động đồng bộ `localStorage` mỗi khi state thay đổi.
3. **Bước 3 — Chuyển đổi 11 màn hình sang dùng Context:** Gỡ bỏ mọi lệnh gọi `fetch('/api/...')`, đảm bảo UI phản hồi tức thì, tính toán thống kê & bộ lọc động hoàn toàn trên trình duyệt.
4. **Bước 4 — Hoàn thiện UX & tối ưu gọn nhẹ:** Thêm nút Sao lưu/Khôi phục JSON & Khôi phục dữ liệu mẫu trên TopBar/Menu, tinh chỉnh hiển thị responsive Mobile/Desktop và cập nhật `package.json` / `vite.config.ts` để chạy thuần frontend sạch sẽ.
5. **Bước 5 — Kiểm thử & Xác nhận:** Chạy `npm run typecheck`, `npm run build`, kiểm thử đầy đủ thao tác CRUD + reload trang (`F5`) xác nhận dữ liệu giữ nguyên trong `localStorage`, kiểm thử in vận đơn và xuất CSV/JSON.

---

## 6. Các Điểm Cần Bạn Xác Nhận Trước Khi Bắt Đầu

1. **Xử lý thư mục backend cũ (`server/` và `data/`):** Bạn muốn **xóa luôn** `server/`, `data/` và các gói Express/`concurrently` để dự án hoàn toàn gọn nhẹ thuần frontend, hay **giữ lại** làm bản dự phòng?
2. **Chức năng & Dữ liệu mẫu:** Bạn có muốn **bổ sung hoặc điều chỉnh** màn hình nào, hoặc thêm trường dữ liệu riêng (VD: mã giảm giá cước, quản lý đối soát COD theo đợt, phân quyền nhân viên...) không?
3. **Công thức tính phí:** Công thức hiện đề xuất (2 kg đầu theo vùng + phụ phí mỗi 0.5 kg + COD + bảo hiểm + dễ vỡ + VAT 8%) đã phù hợp với mô hình vận chuyển của bạn chưa?

> Hãy phản hồi xác nhận hoặc góp ý chỉnh sửa để tôi bắt đầu triển khai ngay phiên bản `localStorage` theo đúng kế hoạch trên!
