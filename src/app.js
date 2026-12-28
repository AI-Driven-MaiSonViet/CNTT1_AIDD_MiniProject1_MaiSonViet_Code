// Sổ chi tiêu cá nhân. Chạy: node src/app.js <lệnh> [tham số]
// Hợp đồng các lệnh (kết quả in ra, câu lỗi, mã thoát): docs/contract.md.
const { today, formatDate, isDate, daysBetween } = require('./dates');
const { readData, writeData } = require('./store');

const USAGE = [
  'Cách dùng:',
  '  node src/app.js add <ngày> <số tiền> <mã danh mục> [ghi chú]   ghi một khoản chi',
  '  node src/app.js list [YYYY-MM]                                 các khoản chi của tháng',
  '  node src/app.js total [YYYY-MM]                                tổng theo danh mục so với hạn mức',
  '  node src/app.js delete <mã khoản chi>                          xóa một khoản chi của tháng này',
  '  node src/app.js remaining [mã danh mục]                        ngân sách còn lại và gợi ý mỗi ngày',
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

function normalizeCode(input) {
  const text = input.trim();
  return { text, key: text.toLowerCase() };
}

function add(args) {
  if (args.length < 3) {
    return { code: 1, errors: ['Cách dùng: node src/app.js add <ngày> <số tiền> <mã danh mục> [ghi chú]'] };
  }
  const [date, rawAmount, input, ...notes] = args;
  if (!isDate(date)) return { code: 1, errors: ['Ngày không hợp lệ: ' + date] };
  if (date > today()) {
    return { code: 1, errors: ['Không ghi khoản chi cho ngày sau hôm nay: ' + formatDate(date)] };
  }
  const amount = Number(rawAmount);
  if (!/^\d+$/.test(rawAmount) || !Number.isInteger(amount) || amount <= 0) {
    return { code: 1, errors: ['Số tiền không hợp lệ: ' + rawAmount] };
  }
  const { text, key } = normalizeCode(input);
  const category = readData('categories').find(item => normalizeCode(item.code).key === key);
  if (!category) return { code: 1, errors: ['Không có danh mục ' + text] };

  const items = readData('transactions');
  const maxId = items.reduce((max, item) => Math.max(max, Number(item.code.trim().slice(2))), 0);
  const code = 'GD' + String(maxId + 1).padStart(3, '0');
  items.push({ code, date, category: category.code, amount, note: notes.join(' ') });
  writeData('transactions', items);
  return { code: 0, lines: [`Đã thêm ${code}: ${formatDate(date)}, ${category.name}, ${money(amount)}`] };
}

function deleteExpense(input = '') {
  const { text, key } = normalizeCode(input);
  if (!text) return { code: 1, errors: ['Cách dùng: node src/app.js delete <mã khoản chi>'] };

  const items = readData('transactions');
  const index = items.findIndex(item => normalizeCode(item.code).key === key);
  if (index === -1) return { code: 1, errors: ['Không có khoản chi ' + text] };

  const { code, date } = items[index];
  const month = date.slice(0, 7);
  if (month !== selectMonth()) {
    const label = month.split('-').reverse().join('/');
    return { code: 1, errors: [`Không xóa được ${code}: khoản chi tháng ${label} đã chốt`] };
  }

  items.splice(index, 1);
  writeData('transactions', items);
  return { code: 0, lines: [`Đã xóa ${code}`] };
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

function summarizeMonth(month) {
  const rows = readData('categories').map(category => ({ ...category, spent: 0 }));
  const byCode = new Map(rows.map(row => [row.code.trim().toLowerCase(), row]));
  let totalSpent = 0;
  for (const { category, amount } of transactionsForMonth(month)) {
    byCode.get(category.trim().toLowerCase()).spent += amount;
    totalSpent += amount;
  }
  const totalLimit = rows.reduce((sum, row) => sum + row.limit, 0);
  return { rows, totalSpent, totalLimit };
}

function remainingLine(name, balance, days) {
  const status = balance < 0 ? 'vượt' : 'còn';
  const daily = Math.floor(Math.max(0, balance) / days / 1000) * 1000;
  return `${name}: ${status} ${money(Math.abs(balance))} | Gợi ý: ${money(daily)}/ngày`;
}

function remaining(args) {
  if (args.length > 1) {
    return { code: 1, errors: ['Cách dùng: node src/app.js remaining [mã danh mục]'] };
  }

  const date = today();
  const month = date.slice(0, 7);
  const { rows, totalSpent, totalLimit } = summarizeMonth(month);
  let selected = rows;
  if (args.length === 1) {
    const { text, key } = normalizeCode(args[0]);
    selected = rows.filter(row => normalizeCode(row.code).key === key);
    if (!selected.length) return { code: 1, errors: ['Không có danh mục ' + text] };
  }

  const nextMonth = new Date(date + 'T00:00:00Z');
  nextMonth.setUTCMonth(nextMonth.getUTCMonth() + 1, 1);
  const days = daysBetween(date, nextMonth.toISOString().slice(0, 10));
  const lines = [`Tháng ${formatDate(date).slice(3)}, còn ${days} ngày`];
  for (const { name, limit, spent } of selected) {
    lines.push(remainingLine(name, limit - spent, days));
  }
  if (!args.length) lines.push(remainingLine('Tổng', totalLimit - totalSpent, days));
  return { code: 0, lines };
}

function total(input) {
  const month = selectMonth(input);
  if (!month) return { code: 1, errors: ['Tháng không hợp lệ: ' + input] };

  const { rows, totalSpent } = summarizeMonth(month);
  const lines = rows.map(({ name, spent, limit }) => {
    const percent = Math.round(spent * 100 / limit);
    const warning = spent > limit ? ' vượt hạn mức' : '';
    return `${name}: ${spent.toLocaleString('vi-VN')} / ${money(limit)} (${percent}%)${warning}`;
  });
  lines.push(`Tổng: ${money(totalSpent)}`);
  return { code: 0, lines };
}

// Chạy một lệnh. params: mảng chữ sau "node src/app.js", ví dụ ['list', '2026-12'].
// Trả { code: mã thoát, lines: các dòng in ra màn hình (console.log), errors: các dòng báo lỗi (console.error) }.
function run(params) {
  if (params[0] === 'add') return add(params.slice(1));
  if (params[0] === 'list') return list(params[1]);
  if (params[0] === 'total') return total(params[1]);
  if (params[0] === 'delete') return deleteExpense(params[1]);
  if (params[0] === 'remaining') return remaining(params.slice(1));
  return { code: 1, errors: USAGE };
}

if (require.main === module) {
  const result = run(process.argv.slice(2));
  if (result.lines) console.log(result.lines.join('\n'));
  if (result.errors) console.error(result.errors.join('\n'));
  process.exitCode = result.code;
}

module.exports = { run, USAGE };
