# Sổ chi tiêu cá nhân
Người duyệt: Codex · Trạng thái: đã duyệt

## User story

Là Minh, mình muốn ghi lại các khoản chi, xem chi tiêu theo tháng, so sánh với hạn mức từng danh mục và biết số tiền còn được tiêu mỗi ngày, để chủ động điều chỉnh chi tiêu và tránh vượt ngân sách cuối tháng.

## Tiêu chí chấp nhận

Giữ nguyên toàn bộ hợp đồng `add`, `list`, `total`, `delete` trong [docs/contract.md](../contract.md). Bổ sung `remaining [mã danh mục]` vào phần cách dùng. Lệnh này chỉ đọc dữ liệu tháng hiện tại theo `today()`. Không truyền mã thì in mọi danh mục theo thứ tự trong tệp, kể cả mục chưa chi, rồi in tổng. Có mã thì chỉ in mục được chọn. Bỏ khoảng trắng hai đầu và so mã không phân biệt hoa thường. Kiểm tra thừa tham số trước khi tra mã. Khi không tìm thấy, giữ nguyên kiểu chữ người dùng nhập sau khi bỏ khoảng trắng hai đầu.

Số tiền còn lại bằng hạn mức trừ số đã chi. Tổng còn lại bằng tổng hạn mức trừ toàn bộ chi tiêu tháng, kể cả phần vượt. Số âm in là `vượt` kèm giá trị tuyệt đối, số không in là `còn 0 đ`. Tính số ngày từ hôm nay đến hết tháng, gồm cả hôm nay. Với từng mục và tổng, chia số tiền còn lại cho số ngày này rồi làm tròn xuống bội số 1.000 đ. Khi hết hoặc vượt hạn mức, gợi ý 0 đ/ngày.

Mỗi ca dùng bản sao mới với ngày mẫu 18/12/2026. Thành công in ra stdout. Lỗi chỉ in một câu ra stderr, stdout rỗng và dữ liệu giữ nguyên. Mỗi dòng kết quả được trích nguyên văn và in theo thứ tự đã ghi. Với lệnh nối, các bước dùng chung bản sao. Mã thoát cuối là của bước cuối.

1. `node scripts/try.js add 2026-12-18 35000 an-uong Cơm trưa` → `Đã thêm GD017: 18/12/2026, Ăn uống, 35.000 đ` → mã thoát 0.

2. `node scripts/try.js list 2026-11` → `GD001 | 25/11 | Ăn uống | 45.000 đ | Cơm trưa`, `GD002 | 28/11 | Học tập | 120.000 đ | Sách tiếng Anh`, `GD003 | 30/11 | Đi lại | 30.000 đ | Xe buýt`, `Tổng: 195.000 đ (3 khoản)` → mã thoát 0.

3. `node scripts/try.js total 2026-12` → `Ăn uống: 330.000 / 1.500.000 đ (22%)`, `Đi lại: 310.000 / 300.000 đ (103%) vượt hạn mức`, `Học tập: 350.000 / 500.000 đ (70%)`, `Giải trí: 430.000 / 400.000 đ (108%) vượt hạn mức`, `Khác: 90.000 / 200.000 đ (45%)`, `Tổng: 1.510.000 đ` → mã thoát 0.

4. `node scripts/try.js delete GD016` → `Đã xóa GD016` → mã thoát 0.

5. `node scripts/try.js remaining` → `Tháng 12/2026, còn 14 ngày`, `Ăn uống: còn 1.170.000 đ | Gợi ý: 83.000 đ/ngày`, `Đi lại: vượt 10.000 đ | Gợi ý: 0 đ/ngày`, `Học tập: còn 150.000 đ | Gợi ý: 10.000 đ/ngày`, `Giải trí: vượt 30.000 đ | Gợi ý: 0 đ/ngày`, `Khác: còn 110.000 đ | Gợi ý: 7.000 đ/ngày`, `Tổng: còn 1.390.000 đ | Gợi ý: 99.000 đ/ngày` → mã thoát 0.

6. `node scripts/try.js remaining an-uong` → `Tháng 12/2026, còn 14 ngày`, `Ăn uống: còn 1.170.000 đ | Gợi ý: 83.000 đ/ngày` → mã thoát 0.

7. `node scripts/try.js remaining " AN-UONG "` → `Tháng 12/2026, còn 14 ngày`, `Ăn uống: còn 1.170.000 đ | Gợi ý: 83.000 đ/ngày` → mã thoát 0.

8. `node scripts/try.js remaining di-lai` → `Tháng 12/2026, còn 14 ngày`, `Đi lại: vượt 10.000 đ | Gợi ý: 0 đ/ngày` → mã thoát 0.

9. `node scripts/try.js remaining an-vat` → `Không có danh mục an-vat` → mã thoát 1.

10. `node scripts/try.js remaining " AN-VAT "` → `Không có danh mục AN-VAT` → mã thoát 1.

11. `node scripts/try.js remaining an-uong di-lai` → `Cách dùng: node src/app.js remaining [mã danh mục]` → mã thoát 1.

12. `node scripts/try.js add 2026-12-18 150000 hoc-tap + remaining hoc-tap` → `$ node src/app.js add 2026-12-18 150000 hoc-tap`, `Đã thêm GD017: 18/12/2026, Học tập, 150.000 đ`, `mã thoát 0`, `$ node src/app.js remaining hoc-tap`, `Tháng 12/2026, còn 14 ngày`, `Học tập: còn 0 đ | Gợi ý: 0 đ/ngày`, `mã thoát 0` → mã thoát 0.

13. `node scripts/try.js list 2026-11 + delete GD002 + list 2026-11` → `$ node src/app.js list 2026-11`, `GD001 | 25/11 | Ăn uống | 45.000 đ | Cơm trưa`, `GD002 | 28/11 | Học tập | 120.000 đ | Sách tiếng Anh`, `GD003 | 30/11 | Đi lại | 30.000 đ | Xe buýt`, `Tổng: 195.000 đ (3 khoản)`, `mã thoát 0`, `$ node src/app.js delete GD002`, `Không xóa được GD002: khoản chi tháng 11/2026 đã chốt`, `mã thoát 1`, `$ node src/app.js list 2026-11`, `GD001 | 25/11 | Ăn uống | 45.000 đ | Cơm trưa`, `GD002 | 28/11 | Học tập | 120.000 đ | Sách tiếng Anh`, `GD003 | 30/11 | Đi lại | 30.000 đ | Xe buýt`, `Tổng: 195.000 đ (3 khoản)`, `mã thoát 0` → mã thoát 0.

14. `node scripts/try.js delete gd002` → `Không xóa được GD002: khoản chi tháng 11/2026 đã chốt` → mã thoát 1.
15. `node scripts/try.js add 2026-12-19 35k an-vat` → `Không ghi khoản chi cho ngày sau hôm nay: 19/12/2026` → mã thoát 1.
16. `node scripts/try.js add 2026-02-30 35k an-vat` → `Ngày không hợp lệ: 2026-02-30` → mã thoát 1.
17. `node scripts/try.js add 2026-12-18 35k an-vat` → `Số tiền không hợp lệ: 35k` → mã thoát 1.
18. `node scripts/try.js add 2026-12-18 35000 " AN-VAT "` → `Không có danh mục AN-VAT` → mã thoát 1.
19. `node scripts/try.js list 2027-01` → `Tháng 01/2027 chưa có khoản chi nào` → mã thoát 0.
20. `node scripts/try.js total 2026-13` → `Tháng không hợp lệ: 2026-13` → mã thoát 1.
21. `node scripts/try.js add 2026-12-18 35000` → `Cách dùng: node src/app.js add <ngày> <số tiền> <mã danh mục> [ghi chú]` → mã thoát 1.
22. `node scripts/try.js delete " gD999 "` → `Không có khoản chi gD999` → mã thoát 1.

## Ngoài phạm vi

- Xem tháng khác bằng `remaining`. Dùng `list` hoặc `total` để xem các tháng khác.
- Thêm, sửa, xóa danh mục hoặc thay đổi hạn mức.
- Chuyển ngân sách dư sang tháng sau hoặc tự phân bổ lại hạn mức giữa các danh mục.
- Quản lý thu nhập và số dư tài khoản.
- Giao diện đồ họa, biểu đồ, xuất Excel, đồng bộ điện thoại và thông báo tự động.
- Thay đổi hợp đồng bốn lệnh gốc.
