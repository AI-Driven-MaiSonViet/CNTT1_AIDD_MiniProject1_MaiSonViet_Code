// Sổ chi tiêu cá nhân. Chạy: node src/app.js <lệnh> [tham số]
// Hợp đồng các lệnh (kết quả in ra, câu lỗi, mã thoát): docs/contract.md.
const { today, formatDate } = require('./dates');
const { readData } = require('./store');

const USAGE = [
  'Cách dùng:',
  '  node src/app.js add <ngày> <số tiền> <mã danh mục> [ghi chú]   ghi một khoản chi',
  '  node src/app.js list [YYYY-MM]                                 các khoản chi của tháng',
  '  node src/app.js total [YYYY-MM]                                tổng theo danh mục so với hạn mức',
  '  node src/app.js delete <mã khoản chi>                          xóa một khoản chi của tháng này',
];

function selectMonth(month = today().slice(0, 7)) {
  return /^\d{4}-(0[1-9]|1[0-2])$/.test(month) ? month : null;
}

function transactionsForMonth(month) {
  return readData('transactions').filter(item => item.date.startsWith(month + '-'));
}

function money(amount) {
  return amount.toLocaleString('vi-VN') + ' đ';
}

function list(input) {
  const month = selectMonth(input);
  if (!month) return { code: 1, errors: ['Tháng không hợp lệ: ' + input] };

  const items = transactionsForMonth(month);
  if (!items.length) {
    const label = month.split('-').reverse().join('/');
    return { code: 0, lines: [`Tháng ${label} chưa có khoản chi nào`] };
  }

  items.sort((a, b) => a.date.localeCompare(b.date) || a.code.localeCompare(b.code));
  const names = new Map(readData('categories').map(c => [c.code, c.name]));
  const lines = items.map(({ code, date, category, amount, note }) =>
    [code, formatDate(date).slice(0, 5), names.get(category), money(amount), note || '-'].join(' | ')
  );
  const total = items.reduce((sum, item) => sum + item.amount, 0);
  lines.push(`Tổng: ${money(total)} (${items.length} khoản)`);
  return { code: 0, lines };
}

// Chạy một lệnh. params: mảng chữ sau "node src/app.js", ví dụ ['list', '2026-12'].
// Trả { code: mã thoát, lines: các dòng in ra màn hình (console.log), errors: các dòng báo lỗi (console.error) }.
function run(params) {
  if (params[0] === 'list') return list(params[1]);
  return { code: 1, errors: USAGE };
}

if (require.main === module) {
  const result = run(process.argv.slice(2));
  if (result.lines) console.log(result.lines.join('\n'));
  if (result.errors) console.error(result.errors.join('\n'));
  process.exitCode = result.code;
}

module.exports = { run, USAGE };
