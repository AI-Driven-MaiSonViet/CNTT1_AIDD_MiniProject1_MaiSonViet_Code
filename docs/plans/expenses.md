**Spec:** `docs/specs/expenses.md`

# Kế hoạch triển khai sổ chi tiêu

Dùng Node thuần, CommonJS, thụt hai khoảng trắng. Chỉ thao tác dữ liệu qua `readData` và `writeData`. Giữ nguyên `data/`, bộ kiểm gốc, hợp đồng, script thử và package.json.

Mỗi Run dùng bản sao mới với `TODAY=2026-12-18` trừ ca đổi ngày được ghi riêng. Các bước nối bằng `+` dùng chung bản sao. Đọc các chuỗi Expected từ trái sang phải, mỗi chuỗi là một dòng. Với lệnh đơn, script in thêm dòng mã thoát tương ứng. Với chuỗi lệnh, đối chiếu cả tiêu đề và mã từng bước, lấy mã bước cuối làm mã thoát chung. Script gộp hai luồng. Khi kiểm các ca báo lỗi, đối chiếu stderr và stdout riêng bằng bộ kiểm hợp đồng có sẵn.

### Task 1: Liệt kê khoản chi theo tháng

**Files:**
- Modify: `src/app.js`

**Interfaces:**
- Consumes: Không phụ thuộc task trước. Dùng `run(params)`, `USAGE`, `today()` và `readData` có sẵn.
- Produces: Kết quả `{code, lines}` hoặc `{code, errors}`, hàm chọn và kiểm tháng, lọc giao dịch theo tháng, định dạng tiền và xử lý `list`.

1. Phân luồng trong `run`, giữ phần in và khối cách dùng cho lệnh trống hoặc lạ. Thành công trả mã 0, lỗi trả mã 1 kèm một câu riêng cho lệnh.
2. Mặc định tháng từ `today()`. Kiểm đúng YYYY-MM và tháng 01–12, dùng nguyên đầu vào trong lỗi. Lọc trước khi sắp ngày rồi mã tăng dần.
3. Tra tên danh mục, in ngày dd/mm, tiền có dấu chấm hàng nghìn và đ, ghi chú rỗng thành `-`. In tổng và số khoản hoặc duy nhất câu tháng trống.
4. Kiểm các ca sau.

Ca 2

Run: `node scripts/try.js list 2026-11`

Expected: `GD001 | 25/11 | Ăn uống | 45.000 đ | Cơm trưa`, `GD002 | 28/11 | Học tập | 120.000 đ | Sách tiếng Anh`, `GD003 | 30/11 | Đi lại | 30.000 đ | Xe buýt`, `Tổng: 195.000 đ (3 khoản)` → mã thoát 0.

Ca 19

Run: `node scripts/try.js list 2027-01`

Expected: `Tháng 01/2027 chưa có khoản chi nào` → mã thoát 0.

Run: `node scripts/try.js list 12-2026`
Expected: `Tháng không hợp lệ: 12-2026` → mã thoát 1.

5. Dừng để bạn đọc diff.

### Task 2: Tổng hợp chi tiêu và hạn mức

**Files:**
- Modify: `src/app.js`

**Interfaces:**
- Consumes: Task 1 cung cấp kiểm tháng, lọc giao dịch, định dạng tiền và kết quả CLI.
- Produces: Bảng theo thứ tự danh mục gồm mã, tên, hạn mức, đã chi cùng tổng chi toàn tháng và tổng hạn mức. Lệnh `total` dùng bảng này.

1. Khởi tạo mọi mục với số chi 0, cộng giao dịch của tháng đã chọn. Giữ số nguyên đồng cho các phép tính.
2. In số đã chi không kèm đ trước dấu gạch chéo. Làm tròn phần trăm tới số nguyên gần nhất, nửa đơn vị làm tròn lên. So số tiền thực với hạn mức để thêm cảnh báo khi lớn hơn. Kết thúc bằng tổng chi.
3. Kiểm các ca sau.

Ca 3

Run: `node scripts/try.js total 2026-12`

Expected: `Ăn uống: 330.000 / 1.500.000 đ (22%)`, `Đi lại: 310.000 / 300.000 đ (103%) vượt hạn mức`, `Học tập: 350.000 / 500.000 đ (70%)`, `Giải trí: 430.000 / 400.000 đ (108%) vượt hạn mức`, `Khác: 90.000 / 200.000 đ (45%)`, `Tổng: 1.510.000 đ` → mã thoát 0.

Ca 20

Run: `node scripts/try.js total 2026-13`

Expected: `Tháng không hợp lệ: 2026-13` → mã thoát 1.

Run: `node scripts/try.js total 2027-01`
Expected: Năm dòng theo thứ tự Ăn uống, Đi lại, Học tập, Giải trí, Khác đều chi 0 và 0%, cuối là `Tổng: 0 đ`, mã thoát 0.

4. Dừng để bạn đọc diff.

### Task 3: Ghi khoản chi và kiểm thứ tự lỗi

**Files:**
- Modify: `src/app.js`

**Interfaces:**
- Consumes: Task 1 cung cấp định dạng tiền và kết quả CLI.
- Produces: Hàm tra mã dùng chung với hai giá trị là chữ đã trim và khóa so không phân biệt hoa thường. Lệnh `add` lưu một giao dịch hợp lệ.

1. Kiểm lần lượt đủ đối số, ngày thật bằng `isDate`, ngày không sau `today()`, tiền chỉ gồm chữ số và lớn hơn 0, rồi danh mục. Dừng ngay lỗi đầu, giữ kiểu chữ mã đã trim khi không tìm thấy.
2. Lấy phần số lớn nhất của mã hiện có cộng một, thêm GD và đệm đủ ba chữ số. Lưu mã danh mục gốc, ngày ISO, tiền nguyên và ghi chú nối bằng một khoảng trắng hoặc chuỗi rỗng.
3. Chỉ gọi `writeData` cho transactions sau khi hợp lệ. Dùng `formatDate` cho ngày hiển thị.
4. Kiểm các ca sau.

Ca 1

Run: `node scripts/try.js add 2026-12-18 35000 an-uong Cơm trưa`

Expected: `Đã thêm GD017: 18/12/2026, Ăn uống, 35.000 đ` → mã thoát 0.

Ca 21

Run: `node scripts/try.js add 2026-12-18 35000`

Expected: `Cách dùng: node src/app.js add <ngày> <số tiền> <mã danh mục> [ghi chú]` → mã thoát 1.

Ca 16

Run: `node scripts/try.js add 2026-02-30 35k an-vat`

Expected: `Ngày không hợp lệ: 2026-02-30` → mã thoát 1.

Ca 15

Run: `node scripts/try.js add 2026-12-19 35k an-vat`

Expected: `Không ghi khoản chi cho ngày sau hôm nay: 19/12/2026` → mã thoát 1.

Ca 17

Run: `node scripts/try.js add 2026-12-18 35k an-vat`

Expected: `Số tiền không hợp lệ: 35k` → mã thoát 1.

Ca 18

Run: `node scripts/try.js add 2026-12-18 35000 " AN-VAT "`

Expected: `Không có danh mục AN-VAT` → mã thoát 1.

5. Dừng để bạn đọc diff.

### Task 4: Xóa khoản chi trong tháng hiện tại

**Files:**
- Modify: `src/app.js`

**Interfaces:**
- Consumes: Task 1 cung cấp tháng hiện tại và `list`. Task 3 cung cấp tra mã.
- Produces: Lệnh `delete` chỉ ghi khi tìm được khoản thuộc tháng hiện tại.

1. Kiểm thiếu mã, mã không tồn tại rồi tháng đã chốt theo thứ tự. Với khoản tìm thấy, dùng mã trong dữ liệu và tháng của giao dịch khi báo đã chốt.
2. Chỉ bỏ khoản được chọn rồi ghi transactions một lần nếu tháng và năm trùng `today()`.
3. Kiểm các ca sau.

Ca 4

Run: `node scripts/try.js delete GD016`

Expected: `Đã xóa GD016` → mã thoát 0.

Ca 13

Run: `node scripts/try.js list 2026-11 + delete GD002 + list 2026-11`

Expected: `$ node src/app.js list 2026-11`, `GD001 | 25/11 | Ăn uống | 45.000 đ | Cơm trưa`, `GD002 | 28/11 | Học tập | 120.000 đ | Sách tiếng Anh`, `GD003 | 30/11 | Đi lại | 30.000 đ | Xe buýt`, `Tổng: 195.000 đ (3 khoản)`, `mã thoát 0`, `$ node src/app.js delete GD002`, `Không xóa được GD002: khoản chi tháng 11/2026 đã chốt`, `mã thoát 1`, `$ node src/app.js list 2026-11`, `GD001 | 25/11 | Ăn uống | 45.000 đ | Cơm trưa`, `GD002 | 28/11 | Học tập | 120.000 đ | Sách tiếng Anh`, `GD003 | 30/11 | Đi lại | 30.000 đ | Xe buýt`, `Tổng: 195.000 đ (3 khoản)`, `mã thoát 0` → mã thoát 0.

Ca 14

Run: `node scripts/try.js delete gd002`

Expected: `Không xóa được GD002: khoản chi tháng 11/2026 đã chốt` → mã thoát 1.

Ca 22

Run: `node scripts/try.js delete " gD999 "`

Expected: `Không có khoản chi gD999` → mã thoát 1.

Run: `node scripts/try.js delete`
Expected: `Cách dùng: node src/app.js delete <mã khoản chi>` → mã thoát 1.

4. Dừng để bạn đọc diff.

### Task 5: Hiển thị ngân sách còn lại và gợi ý mỗi ngày

**Files:**
- Modify: `src/app.js`

**Interfaces:**
- Consumes: Task 1 cung cấp định dạng và kết quả CLI, Task 2 cung cấp bảng tổng hợp, Task 3 cung cấp tra mã và `add` cho ca nối.
- Produces: Dòng hướng dẫn và lệnh chỉ đọc `remaining [mã danh mục]`.

1. Thêm dòng vào `USAGE`. Kiểm thừa đối số trước tra mã. Phân biệt không truyền mã với truyền một mã. Chỉ in tiêu đề sau khi kiểm xong.
2. Lấy ngày từ `today()`, chỉ tổng hợp tháng đó. Tính số ngày theo UTC từ hôm nay đến đầu tháng sau bằng `daysBetween`, tính cả hôm nay, kể cả khi sang năm.
3. Trừ chi khỏi hạn mức từng mục. Tính riêng tổng hạn mức trừ toàn bộ chi tháng, giữ cả phần vượt. Số âm in vượt với trị tuyệt đối, số không in còn 0 đ. Với từng dòng kể cả tổng, chia phần dư dương cho số ngày rồi làm tròn xuống bội 1.000 đ, còn lại gợi ý 0.
4. In tiêu đề rồi mọi mục theo thứ tự tệp kể cả mục chưa chi và dòng tổng. Khi lọc chỉ in tiêu đề và mục khớp. Không ghi dữ liệu.
5. Kiểm các ca sau.

Ca 5

Run: `node scripts/try.js remaining`

Expected: `Tháng 12/2026, còn 14 ngày`, `Ăn uống: còn 1.170.000 đ | Gợi ý: 83.000 đ/ngày`, `Đi lại: vượt 10.000 đ | Gợi ý: 0 đ/ngày`, `Học tập: còn 150.000 đ | Gợi ý: 10.000 đ/ngày`, `Giải trí: vượt 30.000 đ | Gợi ý: 0 đ/ngày`, `Khác: còn 110.000 đ | Gợi ý: 7.000 đ/ngày`, `Tổng: còn 1.390.000 đ | Gợi ý: 99.000 đ/ngày` → mã thoát 0.

Ca 6

Run: `node scripts/try.js remaining an-uong`

Expected: `Tháng 12/2026, còn 14 ngày`, `Ăn uống: còn 1.170.000 đ | Gợi ý: 83.000 đ/ngày` → mã thoát 0.

Ca 7

Run: `node scripts/try.js remaining " AN-UONG "`

Expected: `Tháng 12/2026, còn 14 ngày`, `Ăn uống: còn 1.170.000 đ | Gợi ý: 83.000 đ/ngày` → mã thoát 0.

Ca 8

Run: `node scripts/try.js remaining di-lai`

Expected: `Tháng 12/2026, còn 14 ngày`, `Đi lại: vượt 10.000 đ | Gợi ý: 0 đ/ngày` → mã thoát 0.

Ca 9

Run: `node scripts/try.js remaining an-vat`

Expected: `Không có danh mục an-vat` → mã thoát 1.

Ca 10

Run: `node scripts/try.js remaining " AN-VAT "`

Expected: `Không có danh mục AN-VAT` → mã thoát 1.

Ca 11

Run: `node scripts/try.js remaining an-uong di-lai`

Expected: `Cách dùng: node src/app.js remaining [mã danh mục]` → mã thoát 1.

Ca 12

Run: `node scripts/try.js add 2026-12-18 150000 hoc-tap + remaining hoc-tap`

Expected: `$ node src/app.js add 2026-12-18 150000 hoc-tap`, `Đã thêm GD017: 18/12/2026, Học tập, 150.000 đ`, `mã thoát 0`, `$ node src/app.js remaining hoc-tap`, `Tháng 12/2026, còn 14 ngày`, `Học tập: còn 0 đ | Gợi ý: 0 đ/ngày`, `mã thoát 0` → mã thoát 0.

Run: `node scripts/try.js remaining an-vat di-lai`
Expected: `Cách dùng: node src/app.js remaining [mã danh mục]` → mã thoát 1.

Run: `node src/app.js`
Expected: stderr bắt đầu bằng `Cách dùng:`, giữ bốn dòng cũ và thêm dòng chứa `node src/app.js remaining [mã danh mục]`. stdout rỗng, mã thoát 1.

6. Dừng để bạn đọc diff.
