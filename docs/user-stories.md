# User Stories — EduConnect LMS

Tài liệu mô tả user story của 3 vai trò: **ADMIN**, **TEACHER**, **STUDENT**.

Quy ước trạng thái: ✅ đã nối API end-to-end · ⚠️ hoạt động một phần / còn hạn chế · ❌ chỉ mới có UI hoặc backend stub.

## Truy cập chung (mọi vai trò)

| ID | User Story | Tiêu chí chấp nhận | Trạng thái |
|----|-----------|-------------------|-----------|
| AU-01 | Là người dùng, tôi muốn đăng nhập bằng email + mật khẩu để vào hệ thống đúng vai trò | Sai mật khẩu hoặc tài khoản INACTIVE → báo lỗi; đăng nhập thành công → điều hướng theo role (`/dashboard` hoặc `/student/classes`) | ✅ |
| AU-02 | Là người dùng, tôi muốn phiên đăng nhập tự gia hạn để không bị văng khi access token hết hạn | Access token 15m; Axios interceptor gọi `POST /auth/refresh` khi gặp 401 và retry request | ✅ |
| AU-03 | Là người dùng, tôi muốn đổi mật khẩu tại trang hồ sơ để bảo mật tài khoản | `/profile`: nhập mật khẩu hiện tại + mật khẩu mới ≥ 6 ký tự + xác nhận → `POST /auth/change-password` | ✅ |
| AU-04 | Là người dùng được admin cấp mật khẩu tạm, tôi muốn được đổi mật khẩu ngay không cần mật khẩu cũ | Tài khoản có `mustChangePassword = true` được đổi mà không cần current password | ⚠️ API ✅, web chưa ép buộc |
| AU-05 | Là người dùng, tôi muốn đăng xuất để kết thúc phiên trên thiết bị | Menu avatar → Đăng xuất → xóa token, về `/login` | ⚠️ chưa gọi `POST /auth/logout` |

---

## 1. ADMIN — Quản trị viên

> Admin quản lý người dùng, lớp học và giám sát toàn hệ thống. Admin cũng mở được mọi route của giáo viên.

### 1.1 Quản lý người dùng (`/admin?role=…`)

| ID | User Story | Tiêu chí chấp nhận | Trạng thái |
|----|-----------|-------------------|-----------|
| AD-01 | Là admin, tôi muốn xem danh sách người dùng theo vai trò (học sinh/giáo viên) để quản lý tập trung | `GET /admin/users` hỗ trợ lọc `role`, `status`, `search`, phân trang | ✅ |
| AD-02 | Là admin, tôi muốn tạo tài khoản giáo viên/học sinh để cấp quyền truy cập | `POST /admin/users`; không nhập mật khẩu → API sinh `temporaryPassword` hiển thị 1 lần + bật `mustChangePassword` | ✅ |
| AD-03 | Là admin, tôi muốn sửa thông tin người dùng (tên, email, role) khi có thay đổi | `PATCH /admin/users/:id`; email trùng → 409 | ✅ |
| AD-04 | Là admin, tôi muốn khóa/mở khóa tài khoản để chặn truy cập khi cần | `PATCH /admin/users/:id/status` → ACTIVE/INACTIVE; user INACTIVE không đăng nhập được | ✅ |
| AD-05 | Là admin, tôi muốn reset mật khẩu người dùng khi họ quên mật khẩu | `POST /admin/users/:id/reset-password` → mật khẩu tạm mới, `mustChangePassword = true`, ghi `PasswordResetLog` | ✅ |
| AD-06 | Là admin, tôi muốn xem lịch sử reset mật khẩu để kiểm tra vệt thao tác | `GET /admin/users/:id/reset-logs` | ❌ API có, chưa có UI |
| AD-07 | Là admin, tôi muốn hệ thống tự gửi email tài khoản/mật khẩu tạm cho người dùng mới | `SmtpEmailService.sendMail` | ❌ stub, chưa gửi thật |

### 1.2 Quản lý lớp học (`/admin/classes`)

| ID | User Story | Tiêu chí chấp nhận | Trạng thái |
|----|-----------|-------------------|-----------|
| AD-08 | Là admin, tôi muốn tạo lớp học gồm tên, môn, giáo viên phụ trách và học sinh để vận hành lớp mới | `POST /admin/classes`; modal chọn GV/HS dạng selector thu gọn, tìm kiếm được | ✅ |
| AD-09 | Là admin, tôi muốn đổi giáo viên phụ trách hoặc thông tin lớp khi phân công thay đổi | `PATCH /admin/classes/:id` | ✅ |
| AD-10 | Là admin, tôi muốn ghi danh thêm hoặc xóa học sinh khỏi lớp để điều chỉnh sĩ số | `POST /classes/:id/students`, `DELETE …/:studentId`; xóa mềm (REMOVED), thêm lại tái kích hoạt | ✅ |
| AD-11 | Là admin, tôi muốn đóng/mở lớp (INACTIVE/ACTIVE) thay vì xóa để giữ lịch sử | `PATCH /admin/classes/:id/status` | ✅ |

### 1.3 Giám sát & thống kê (`/dashboard`, `/admin/statistics`)

| ID | User Story | Tiêu chí chấp nhận | Trạng thái |
|----|-----------|-------------------|-----------|
| AD-12 | Là admin, tôi muốn xem tổng quan hệ thống (số user, lớp, câu hỏi, bài tập, bài nộp) trên dashboard | `GET /statistics/admin`, lọc khoảng thời gian | ✅ |
| AD-13 | Là admin, tôi muốn các cảnh báo vận hành (lớp chưa có GV, GV ẩn, HS chưa ghi danh) để xử lý kịp thời | Insights trả danh sách vấn đề + top lớp/GV + hoạt động 7 ngày | ✅ |
| AD-14 | Là admin, tôi muốn biểu đồ tăng trưởng người dùng theo ngày/tuần/tháng để đánh giá quy mô | `GET /admin/stats/growth?interval=` | ✅ |
| AD-15 | Là admin, tôi muốn thống kê câu hỏi theo giáo viên/môn để đánh giá nguồn nội dung | `GET /admin/stats/questions?groupBy=` | ✅ |
| AD-16 | Là admin, tôi muốn thống kê file tải lên để theo dõi dung lượng | `GET /admin/stats/files` | ❌ luôn trả rỗng, chưa tracking |

---

## 2. TEACHER — Giáo viên

> Giáo viên soạn nội dung (ngân hàng câu hỏi, đề cương), giao và chấm bài tập, tương tác với học sinh.

### 2.1 Tổng quan & lớp phụ trách (`/dashboard`, `/classes`)

| ID | User Story | Tiêu chí chấp nhận | Trạng thái |
|----|-----------|-------------------|-----------|
| TE-01 | Là giáo viên, tôi muốn dashboard hiển thị số lớp phụ trách, câu hỏi, bài tập, sĩ số để nắm nhanh công việc | `GET /statistics/teacher` + lối tắt chức năng | ✅ |
| TE-02 | Là giáo viên, tôi muốn xem danh sách lớp mình phụ trách (tìm kiếm, lọc môn) để truy cập nhanh | `GET /classes` tự lọc theo `teacherId` | ✅ |
| TE-03 | Là giáo viên, tôi muốn xem chi tiết lớp: danh sách học sinh, bài tập đã giao, bài nộp để theo dõi lớp | `/classes/:id` gọi `/classes/:id/students`, `/assignments`, `/:id/submissions` | ✅ |
| TE-04 | Là giáo viên, tôi muốn xem thống kê lớp (sĩ số, bài chờ chấm, điểm TB, tiến độ TB) để đánh giá lớp | `GET /classes/:id/stats` | ✅ |

### 2.2 Ngân hàng câu hỏi (`/questions`)

| ID | User Story | Tiêu chí chấp nhận | Trạng thái |
|----|-----------|-------------------|-----------|
| TE-05 | Là giáo viên, tôi muốn tạo/sửa/xóa câu hỏi (trắc nghiệm 1 đáp án, nhiều đáp án, tự luận ngắn) để xây dựng ngân hàng đề | CRUD `POST/PATCH/DELETE /question-bank`, kèm options + đáp án đúng | ✅ |
| TE-06 | Là giáo viên, tôi muốn lọc câu hỏi theo môn/loại/độ khó và tìm kiếm để chọn câu hỏi nhanh | Query `subject,type,difficulty,q` + debounce 300ms | ✅ |

### 2.3 Soạn bài / đề cương (`/curriculum`)

| ID | User Story | Tiêu chí chấp nhận | Trạng thái |
|----|-----------|-------------------|-----------|
| TE-07 | Là giáo viên, tôi muốn tạo đề cương dạng cây chương → bài → câu hỏi để tổ chức giáo trình | `POST /curriculum`, `PUT /curriculum/:id/structure` ghi lại toàn bộ cây trong 1 transaction | ✅ |
| TE-08 | Là giáo viên, tôi muốn sửa inline tiêu đề đề cương/chương/bài và chọn câu hỏi từ ngân hàng | Icon bút chì, Enter/blur commit vào draft, Esc hủy | ✅ |
| TE-09 | Là giáo viên, tôi muốn bản nháp lưu cục bộ và chỉ ghi API khi bấm "Lưu" để tránh mất/sửa nhầm | Draft giữ trong `localStorage`, trạng thái `Đã lưu`/`Chưa lưu`, `Hủy thay đổi` revert, Ctrl+S lưu | ✅ |
| TE-10 | Là giáo viên, tôi muốn chọn nhiều đề cương để lưu hàng loạt hoặc xóa hàng loạt | Checkbox → thanh hành động `Lưu`/`Xóa đã chọn`; delete cascade chương → bài → câu hỏi | ✅ |

### 2.4 Giao & quản lý bài tập (`/assignments`)

| ID | User Story | Tiêu chí chấp nhận | Trạng thái |
|----|-----------|-------------------|-----------|
| TE-11 | Là giáo viên, tôi muốn tạo bài tập từ câu hỏi trong ngân hàng hoặc đề cương để chuẩn bị đề | `POST /assignments` kèm danh sách câu hỏi; builder từ cây outline | ✅ |
| TE-12 | Là giáo viên, tôi muốn giao bài cho cả lớp hoặc học sinh cụ thể kèm ngày mở và hạn nộp | `POST /assignments/:id/targets` (classId hoặc studentId, unlockDate, dueDate); chuyển type → QUIZ | ✅ |
| TE-13 | Là giáo viên, tôi muốn lưu bài tập dạng nháp/lưu trữ (DRAFT/SAVED) trước khi giao | Trường `type` trên assignment | ✅ |
| TE-14 | Là giáo viên, tôi muốn sửa tên bài và gia hạn hạn nộp của bài đã giao khi lớp cần thêm thời gian | `PATCH /assignments/:id`, `PATCH /assignments/:id/targets/:targetId` | ✅ |
| TE-15 | Là giáo viên, tôi muốn theo dõi tiến độ nộp (đã nộp/tổng HS, %) ngay trên danh sách bài | List trả `targets` kèm `_count.students` và trạng thái submissions | ✅ |
| TE-16 | Là giáo viên, tôi muốn xem bài tập kèm roster lớp để biết ai được giao kể cả khi chưa nộp | Detail trả `targets.class.students` (ENROLLED) merge với submissions | ✅ |
| TE-17 | Là giáo viên, tôi muốn xóa bài tập chưa có bài nộp để dọn đề sai | `DELETE /assignments/:id`; còn bài nộp (FK) → từ chối rõ ràng | ✅ |

### 2.5 Chấm bài (`/submissions`)

| ID | User Story | Tiêu chí chấp nhận | Trạng thái |
|----|-----------|-------------------|-----------|
| TE-18 | Là giáo viên, tôi muốn xem toàn bộ bài nộp của một bài tập kèm học sinh/lớp để chấm | `GET /assignments/:id/submissions` | ✅ |
| TE-19 | Là giáo viên, tôi muốn chấm từng câu (đúng/sai + điểm) và ghi nhận xét để trả kết quả cho HS | `POST /submissions/:id/grade` → GRADED, `totalScore` = tổng điểm | ⚠️ payload web chưa khớp |
| TE-20 | Là giáo viên, tôi muốn trắc nghiệm được chấm tự động để tiết kiệm thời gian | — | ❌ chưa auto-grade |
| TE-21 | Là giáo viên, tôi muốn gửi feedback riêng cho một bài nộp | `POST /feedback { submissionId, teacherNote }` | ⚠️ |

### 2.6 Góp ý học sinh (`/feedback`)

| ID | User Story | Tiêu chí chấp nhận | Trạng thái |
|----|-----------|-------------------|-----------|
| TE-22 | Là giáo viên, tôi muốn đọc hộp thư góp ý của học sinh theo lớp | `GET /feedback/inbox` | ⚠️ chưa lọc theo GV đang đăng nhập |
| TE-23 | Là giáo viên, tôi muốn trả lời góp ý để học sinh đọc được phản hồi | `POST /feedback/:id/reply` | ✅ |
| TE-24 | Là giáo viên, tôi muốn đánh dấu đã đọc góp ý | `PATCH /feedback/:id/read` | ❌ API có, chưa có UI |

### 2.7 Tiến độ học sinh (`/progress`)

| ID | User Story | Tiêu chí chấp nhận | Trạng thái |
|----|-----------|-------------------|-----------|
| TE-25 | Là giáo viên, tôi muốn xem tiến độ học tập từng học sinh theo giáo trình để kèm sát | `/progress` | ❌ UI mock; backend `LearningSession` chưa được ghi |

---

## 3. STUDENT — Học sinh

> Học sinh xem lớp đã ghi danh, làm và nộp bài tập, nhận điểm, gửi góp ý. Mọi dữ liệu qua `/students/me/*` — không truy cập được dữ liệu bạn khác.

### 3.1 Lớp học (`/student/classes`)

| ID | User Story | Tiêu chí chấp nhận | Trạng thái |
|----|-----------|-------------------|-----------|
| ST-01 | Là học sinh, tôi muốn thấy các lớp mình đang học kèm GV, % hoàn thành, số bài chờ làm để biết phải làm gì | `GET /students/me/classes` (chỉ lớp ENROLLED) | ✅ |
| ST-02 | Là học sinh, tôi muốn xem đề cương lớp (chương → bài) kèm trạng thái/điểm/thời gian từng bài | `GET /students/me/classes/:id` trả cây `curriculum` + trạng thái submission | ✅ |
| ST-03 | Là học sinh, tôi muốn bị chặn khi mở lớp không phải của mình | Truy cập lớp chưa ghi danh → 403 | ✅ |

### 3.2 Bài tập (`/student/assignments`)

| ID | User Story | Tiêu chí chấp nhận | Trạng thái |
|----|-----------|-------------------|-----------|
| ST-04 | Là học sinh, tôi muốn danh sách bài được giao (qua lớp hoặc trực tiếp) với hạn nộp và số ngày còn lại | `GET /students/me/assignments`, lọc `status=pending\|done`, `classId` | ✅ |
| ST-05 | Là học sinh, tôi muốn chỉ thấy bài đã đến giờ mở và chưa quá hạn hiển thị đúng trạng thái | Trạng thái suy từ `unlockDate`/`dueDate` + submission mới nhất | ✅ |

### 3.3 Làm bài & kết quả (`/student/assignments/:id/quiz`)

| ID | User Story | Tiêu chí chấp nhận | Trạng thái |
|----|-----------|-------------------|-----------|
| ST-06 | Là học sinh, tôi muốn mở đề chỉ khi thực sự được giao và không nhìn thấy đáp án đúng | `GET /students/me/assignments/:id/quiz` kiểm tra target, ẩn đáp án | ✅ |
| ST-07 | Là học sinh, tôi muốn bắt đầu làm bài và làm tiếp nếu thoát giữa chừng | `POST /submissions/start` idempotent — trả lại submission IN_PROGRESS cũ | ✅ |
| ST-08 | Là học sinh, tôi muốn nộp bài và được ghi nhận TRỄ nếu quá hạn | `POST /submissions/:id/submit` ghi đè đáp án trong transaction, đánh dấu LATE | ✅ |
| ST-09 | Là học sinh, tôi muốn xem điểm và nhận xét sau khi giáo viên chấm | Submission GRADED → `totalScore` + `teacherNote` | ✅ |
| ST-10 | Là học sinh, tôi muốn thời gian làm bài được ghi lại thành phiên học | `LearningSession` mở/đóng theo start/submit | ⚠️ API ghi, chưa hiển thị |

### 3.4 Góp ý (`/student/feedback`)

| ID | User Story | Tiêu chí chấp nhận | Trạng thái |
|----|-----------|-------------------|-----------|
| ST-11 | Là học sinh, tôi muốn gửi góp ý (câu hỏi/đề xuất/báo lỗi) cho giáo viên lớp mình đang học | `POST /students/me/feedbacks`, kiểm tra ghi danh trước | ✅ |
| ST-12 | Là học sinh, tôi muốn xem lịch sử góp ý và phản hồi của giáo viên | `GET /students/me/feedbacks` kèm tên lớp/GV + reply | ✅ |

### 3.5 Thống kê cá nhân

| ID | User Story | Tiêu chí chấp nhận | Trạng thái |
|----|-----------|-------------------|-----------|
| ST-13 | Là học sinh, tôi muốn xem điểm TB, số bài chờ làm/quá hạn, tiến độ chung để tự đánh giá | `GET /students/me/stats`, `GET /statistics/student` | ✅ |

---

## Ma trận phân quyền

| Nhóm chức năng | ADMIN | TEACHER | STUDENT |
|---------------|:-----:|:-------:|:-------:|
| Đăng nhập / đổi mật khẩu / đăng xuất | ✅ | ✅ | ✅ |
| Quản lý người dùng (tạo/sửa/khóa/reset MK) | ✅ | — | — |
| Tạo lớp, gán GV, ghi danh học sinh | ✅ | — | — |
| Dashboard + thống kê toàn hệ thống, insights | ✅ | — | — |
| Xem lớp phụ trách, roster, thống kê lớp | ✅ | ✅ (lớp mình) | — |
| CRUD ngân hàng câu hỏi | ✅ | ✅ | — |
| Soạn/sửa/xóa đề cương (curriculum builder) | ✅ | ✅ | — |
| Tạo/giao/sửa hạn/xóa bài tập | ✅ | ✅ | — |
| Chấm bài nộp, nhận xét | ✅ | ✅ | — |
| Đọc + trả lời góp ý học sinh | ✅ | ✅ | — |
| Xem lớp đã ghi danh + đề cương | — | — | ✅ |
| Làm và nộp bài tập (quiz) | — | — | ✅ |
| Xem điểm, thống kê cá nhân | — | — | ✅ |
| Gửi góp ý cho giáo viên | — | — | ✅ |

> Lưu ý: không có trang đăng ký công khai — mọi tài khoản đều do ADMIN tạo.
