# Quy ước sổ chi tiêu cá nhân

## Lệnh

- `npm test` chạy bộ kiểm hợp đồng.
- `node scripts/try.js list 2026-11` xem khoản chi mẫu trên bản sao.
- `node scripts/try.js total 2026-12` đối chiếu tổng chi và hạn mức trên bản sao.

## Cấu trúc thư mục

- `src/app.js` nhận đối số và in kết quả của CLI.
- `src/store.js` đọc ghi JSON. `src/dates.js` cung cấp hàm lấy và định dạng ngày.
- `data/` chứa danh mục, hạn mức và các khoản chi.
- `docs/contract.md` mô tả đầu ra, câu lỗi và thứ tự kiểm lỗi.
- `scripts/try.js` chạy trên bản sao dữ liệu. `test/contract.test.js` kiểm hợp đồng gốc.

## Quy ước code

- Dùng Node thuần, CommonJS, thụt lề hai khoảng trắng.
- Chỉ đọc ghi dữ liệu bằng `readData` và `writeData`. Lấy ngày hiện tại qua `today()`.
- Giữ đúng từng dòng in, mã thoát, luồng stdout và stderr, cùng thứ tự kiểm lỗi trong hợp đồng.
- Mã khoản chi và mã danh mục so không phân biệt hoa thường sau khi bỏ khoảng trắng hai đầu. Khi báo lỗi không tìm thấy, dùng giá trị người dùng gõ đã bỏ khoảng trắng.
- Kiểm đầu vào trước khi ghi. Lệnh lỗi phải giữ nguyên dữ liệu.

## Không được làm

- Không sửa tay `data/`. Thử lệnh ghi bằng `node scripts/try.js` trên bản sao.
- Không sửa `test/contract.test.js`, `docs/contract.md`, `scripts/try.js` hay `package.json`.
- Không cài gói npm, không tự commit. Khi xong task, dừng để đọc diff.
