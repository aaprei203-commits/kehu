'use strict';

const keys = {
  shoots: 'jianweizhizhu.shoots.v1',
  customers: 'jianweizhizhu.clients.v1',
  books: 'jianweizhizhu.books.v1',
};
const nav = {
  shoots: ['拍摄计划', 'M4 7h4l2-3h4l2 3h4v12H4zM15 13a3 3 0 1 1-6 0 3 3 0 0 1 6 0z', '添加拍摄'],
  books: ['新房楼书', 'M4 20V9l8-6 8 6v11zM9 20v-6h6v6M8 10h.01m8 0h.01', '添加新房'],
  customers: ['客户管理', 'M16 21v-2a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v2m17 0v-2a4 4 0 0 0-3-3.9M13.5 7a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0z', '新增客户'],
  settings: ['设置', 'M4 7h9m4 0h3M4 12h3m4 0h9M4 17h11m4 0h1M13 5v4m-6 1v4m8 1v4'],
};
const saleStatuses = ['待售', '在售', '售罄'];
const categories = ['二手售卖房', '二手流量房', '二手学区房', '新房', '新房流量房'];
const stages = { 初步了解: 14, 比较选房: 5, 带看结束: 1, 议价决策: 1, 暂缓买房: 0, 已成交: 0 };
const ages = ['年轻人', '中年', '老年'];
const bookFields = [
  ['name', '楼盘名称', '例如 滨江某项目', true],
  ['area', '区域或板块', '例如 岳麓区 · 滨江'],
  ['address', '项目地址', '例如 路名或售楼部位置'],
  ['developer', '开发商', '例如 开发商名称'],
  ['status', '销售状态', saleStatuses],
  ['price', '参考价格', '例如 总价 280–360 万'],
  ['size', '户型面积段', '例如 105–143㎡'],
  ['layout', '主力户型', '例如 三房、四房'],
  ['delivery', '预计交付', '例如 2028 年底 · 精装'],
  ['features', '配套与卖点', '例如 地铁、商业、小区公区'],
  ['notes', '实勘备注', '例如 采光、噪音、价格更新时间'],
];
const customerFields = [
  ['name', '客户称呼', '例如 陈姐', true],
  ['contact', '微信备注 / 手机号', ''],
  ['area', '意向板块或小区', ''],
  ['budget', '总价预算', ''],
  ['stage', '购房阶段', Object.keys(stages)],
  ['source', '客户来源', ''],
  ['age', '年龄段', ages],
  ['preferences', '个人喜好', '例如 喜欢树景、养花'],
  ['traits', '性格特征', '例如 重视细节、沟通直接'],
  ['note', '购房需求或当前卡点', ''],
  ['action', '下次要做什么', ''],
  ['due', '下次跟进时间', ''],
];

const main = document.querySelector('#main');
const dialog = document.querySelector('#sheet');
const add = document.querySelector('#add');
const toast = document.querySelector('#toast');
const state = {
  page: 'shoots', date: day(), customerTab: 'followups', followupFilter: '',
  bookSearch: '', customerSearch: '', stage: '', age: '',
};
const data = {
  books: load('books', []),
  shoots: load('shoots', [
    { id: 'shoot-demo-listing', date: day(), kind: 'listing', title: '卓越中寰', category: '二手售卖房', location: '滨江', size: '142', layout: '四房', notes: '拍低楼层树景和东边户采光。', done: false },
    { id: 'shoot-demo-topic', date: day(), kind: 'topic', title: '滨江买四房，老规二手和新规新房怎么选？', done: false },
  ]),
  customers: load('customers', [
    { id: 'demo-chen', name: '陈姐', area: '八方小区 / 钰龙天下', budget: '450–500万', stage: '比较选房', age: '中年', preferences: ['偏好安静'], traits: ['重视细节'], action: '确认周日能否全家一起复看', due: `${day()}T10:30`, history: [], note: '喜欢南向四房，家人还没一起看。' },
  ]),
};
let toastTimer;

function day(date = new Date()) {
  const pad = (value) => String(value).padStart(2, '0');
  return `${String(date.getFullYear()).padStart(4, '0')}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function shiftDay(value, offset) {
  const date = new Date(`${value}T12:00`);
  date.setDate(date.getDate() + offset);
  return day(date);
}

function formatDay(value) {
  return new Intl.DateTimeFormat('zh-CN', { month: 'long', day: 'numeric', weekday: 'long' }).format(new Date(`${value}T12:00`));
}

function escape(value = '') {
  return String(value ?? '').replace(/[&<>"']/g, (symbol) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[symbol]);
}

function load(group, seed) {
  try {
    const value = JSON.parse(localStorage.getItem(keys[group]));
    if (Array.isArray(value)) return value;
  } catch { /* Browser storage can be unavailable. */ }
  return seed;
}

function save(group, rows) {
  try {
    localStorage.setItem(keys[group], JSON.stringify(rows));
    data[group] = rows;
    return true;
  } catch {
    const message = dialog.open && dialog.querySelector('.form-alert');
    if (message) message.textContent = '当前浏览器无法保存，请检查浏览器的存储权限。';
    else notify('当前浏览器无法保存改动。');
    return false;
  }
}

function notify(message) {
  clearTimeout(toastTimer);
  toast.textContent = message;
  toast.classList.add('visible');
  toastTimer = setTimeout(() => toast.classList.remove('visible'), 2200);
}

function badge(label, tone = '') {
  return label ? `<span class="badge ${tone}">${escape(label)}</span>` : '';
}

function buttons(label, action, attributes = '', tone = 'outline') {
  return `<button type="button" class="button ${tone}" data-action="${action}" ${attributes}>${label}</button>`;
}

function hero(title, subtitle, date = '') {
  return `<section class="hero" aria-labelledby="page-title">
    ${date ? `<time datetime="${date}">${formatDay(date)}</time>` : ''}
    <h1 id="page-title">${title}</h1><p>${subtitle}</p>
  </section>`;
}

function optionList(choices, value, empty = '暂不标注') {
  return `<option value="">${empty}</option>`
    + choices.map((choice) => `<option ${choice === value ? 'selected' : ''}>${escape(choice)}</option>`).join('');
}

function label(text, element, wide = false) {
  return `<label class="field${wide ? ' wide' : ''}"><span>${text}</span>${element}</label>`;
}

function input(name, value, attrs = '') {
  return `<input name="${name}" value="${escape(value)}" ${attrs}>`;
}

function area(name, value, hint = '') {
  return `<textarea name="${name}" maxlength="1200" placeholder="${escape(hint)}">${escape(value)}</textarea>`;
}

function actions(labelText) {
  return `<p class="form-alert" role="alert"></p><div class="actions">${buttons('取消', 'close')}<button class="button primary" type="submit">${labelText}</button></div>`;
}

function showDialog(title, content) {
  dialog.innerHTML = `<header class="sheet-head"><h2 id="dialog-title">${escape(title)}</h2><button class="button soft" type="button" data-action="close" aria-label="关闭">×</button></header><div class="sheet-body">${content}</div>`;
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
}

function details(rows) {
  return `<dl>${rows.filter(([, v]) => v).map(([k, v]) => `<div><dt>${k}</dt><dd>${escape(v)}</dd></div>`).join('')}</dl>`;
}

function updateRecord(group, id, changes) {
  const existing = data[group].find((item) => item.id === id);
  const record = { ...existing, ...changes, id: existing?.id || crypto.randomUUID() };
  const rows = existing
    ? data[group].map((item) => item.id === id ? record : item)
    : [record, ...data[group]];
  return save(group, rows);
}

function shootingCard(item) {
  const listing = item.kind === 'listing';
  const info = listing ? [item.location, item.size && `${item.size}㎡`, item.layout, item.price].filter(Boolean).join(' · ') : '';
  return `<article class="card shoot-card${item.done ? ' is-done' : ''}">
    <label class="check"><input type="checkbox" data-shoot-check="${escape(item.id)}" aria-label="标记${escape(item.title)}为已拍" ${item.done ? 'checked' : ''}></label>
    <div><div class="badges">${badge(listing ? '房源' : '口播', listing ? '' : 'green')}${listing ? badge(item.category) : ''}${item.done ? badge('已拍', 'green') : ''}</div>
    <h3>${escape(item.title)}</h3>${info ? `<p>${escape(info)}</p>` : ''}${listing && item.notes ? `<p class="notes">${escape(item.notes)}</p>` : ''}</div>
    ${buttons('编辑', 'shoot-edit', `data-id="${escape(item.id)}" aria-label="编辑${escape(item.title)}"`)}
  </article>`;
}

function shooting() {
  const items = data.shoots.filter((item) => item.date === state.date);
  const pending = items.filter((item) => !item.done);
  const done = items.filter((item) => item.done);
  return `${hero('拍摄计划', `${pending.length} 项待拍，${done.length} 项已拍`, state.date)}
    <div class="bar date-bar">
      ${buttons('上一天', 'date-shift', 'data-value="-1"')}
      <input type="date" id="shoot-day" aria-label="拍摄日期" value="${state.date}">
      ${buttons('下一天', 'date-shift', 'data-value="1"')}${buttons('今天', 'date-today', '', 'soft')}
    </div>
    ${!items.length ? `<div class="empty">这天还没有拍摄安排。<br>${buttons('添加拍摄', 'shoot-edit', '', 'soft')}</div>`
      : [[pending, '待拍内容'], [done, '已拍内容']].map(([rows, title]) => rows.length ? `<section class="section"><h2>${title}</h2><div class="list">${rows.map(shootingCard).join('')}</div></section>` : '').join('')}`;
}

function shootingForm(item = {}) {
  const topic = item.kind === 'topic';
  showDialog(item.id ? '编辑拍摄' : '添加拍摄', `<form data-form="shoots" data-id="${escape(item.id)}">
    <fieldset class="form-group"><legend>拍摄类型</legend>
      <label class="choice"><input type="radio" name="kind" value="listing" ${topic ? '' : 'checked'}>房源</label>
      <label class="choice"><input type="radio" name="kind" value="topic" ${topic ? 'checked' : ''}>口播</label>
    </fieldset>
    <div class="fields">${label('拍摄日期', input('date', item.date || state.date, 'type="date" required'))}
    ${label(`<span id="shoot-name">${topic ? '口播主题' : '房源名称'}</span>`, input('title', item.title, 'required maxlength="100"'))}</div>
    <fieldset class="fields form-group" id="listing-fields" ${topic ? 'hidden disabled' : ''}><legend>房源信息</legend>
      ${label('房源类型', `<select name="category">${optionList(categories, item.category)}</select>`)}
      ${label('板块或位置', input('location', item.location, 'maxlength="70"'))}
      ${label('建筑面积（㎡）', input('size', item.size, 'type="number" min="0.01" step="0.01" inputmode="decimal"'))}
      ${label('户型', input('layout', item.layout, 'maxlength="40"'))}
      ${label('报价', input('price', item.price, 'maxlength="35"'))}
      ${label('拍摄重点', area('notes', item.notes), true)}
    </fieldset>${actions('保存拍摄')}</form>`);
}

function bookRows() {
  const query = state.bookSearch.trim().toLowerCase();
  const rows = data.books.filter((book) => [book.name, book.area, book.address, book.developer].join(' ').toLowerCase().includes(query));
  if (!rows.length) {
    return data.books.length
      ? '<p class="empty wide">没有找到符合条件的楼盘。</p>'
      : `<div class="empty wide">楼书里还没有新房项目。<br>${buttons('添加新房', 'book-edit', '', 'soft')}</div>`;
  }
  return rows.map((book) => `<button type="button" class="card card-button book-card" data-action="book-detail" data-id="${escape(book.id)}">
    <span class="card-title"><strong>${escape(book.name)}</strong>${badge(book.status, book.status === '在售' ? 'green' : '')}</span>
    ${book.area ? `<p>${escape(book.area)}</p>` : ''}${book.price || book.size ? `<p>${[book.price, book.size].filter(Boolean).map(escape).join(' · ')}</p>` : ''}
  </button>`).join('');
}

function books() {
  return `${hero('新房楼书', `已录入 ${data.books.length} 个项目`)}
    <div class="bar"><input type="search" id="book-search" aria-label="搜索楼盘" placeholder="搜索楼盘、板块或开发商" value="${escape(state.bookSearch)}"></div>
    <div class="list book-list" id="book-rows" aria-live="polite">${bookRows()}</div>`;
}

function bookForm(book = {}) {
  const fields = bookFields.map(([key, name, hint, required]) => {
    let field;
    if (Array.isArray(hint)) field = `<select name="${key}">${optionList(hint, book[key])}</select>`;
    else if (key === 'features' || key === 'notes') field = area(key, book[key], hint);
    else field = input(key, book[key], `maxlength="120" placeholder="${escape(hint)}" ${required ? 'required' : ''}`);
    return label(required ? `${name}（必填）` : name, field, ['name', 'features', 'notes'].includes(key));
  });
  showDialog(book.id ? '编辑新房' : '添加新房', `<form data-form="books" data-id="${escape(book.id)}"><div class="fields">${fields.join('')}</div>${actions('保存楼盘')}</form>`);
}

function bookDetail(book) {
  const sections = bookFields.slice(1).map(([key, labelText]) => [labelText, book[key]]);
  showDialog(book.name, `<div class="card details">${sections.some(([, value]) => value) ? details(sections) : '<p>可编辑补充楼盘信息。</p>'}</div>
    <div class="actions">${buttons('编辑楼盘', 'book-edit', `data-id="${escape(book.id)}"`, 'primary')}</div>`);
}


function customerCard(customer) {
  const summary = [customer.area, customer.budget].filter(Boolean).join(' · ');
  return `<button class="card card-button" type="button" data-action="customer-detail" data-id="${escape(customer.id)}">
    <span class="card-title"><strong>${escape(customer.name)}</strong><span>${badge(customer.age)} ${badge(customer.stage)}</span></span>
    ${summary ? `<p>${escape(summary)}</p>` : ''}</button>`;
}

function followupCard(customer) {
  const moment = customer.due.replace('T', ' ');
  const isLate = customer.due.slice(0, 10) < day();
  const attrs = `data-id="${escape(customer.id)}"`;
  return `<article class="card"><div class="card-title"><h3>${escape(customer.name)}</h3>${badge(moment, isLate ? 'alert' : '')}</div>
  <p>${escape(customer.action || '联系客户')}</p>
  <div class="actions">${buttons('看档案', 'customer-detail', attrs)}${buttons('改期', 'reschedule', attrs)}${buttons('记跟进', 'followup', attrs, 'soft')}</div></article>`;
}

function customerRows() {
  if (state.customerTab === 'directory') {
    const query = state.customerSearch.trim().toLowerCase();
    const rows = data.customers.filter((customer) => (!state.stage || customer.stage === state.stage)
      && (!state.age || customer.age === state.age)
      && [customer.name, customer.contact, customer.area, customer.preferences, customer.traits].join(' ').toLowerCase().includes(query));
    return rows.length ? rows.map(customerCard).join('') : '<div class="empty">没有找到符合条件的客户。</div>';
  }
  const today = day();
  const horizon = shiftDay(today, 7);
  const rows = data.customers.filter((customer) => {
    if (!customer.due || customer.stage === '已成交') return false;
    const when = customer.due.slice(0, 10);
    if (state.followupFilter === 'late') return when < today;
    if (state.followupFilter === 'today') return when === today;
    if (state.followupFilter === 'week') return when > today && when <= horizon;
    return true;
  }).sort((a, b) => a.due.localeCompare(b.due));
  return rows.length ? rows.map(followupCard).join('') : '<div class="empty">当前没有跟进待办。</div>';
}

function customers() {
  const directory = state.customerTab === 'directory';
  return `${hero('客户管理', '购房需求、跟进待办与沟通记录')}
    <div class="bar" aria-label="客户管理视图">
      ${buttons('跟进待办', 'customer-tab', `data-value="followups" aria-pressed="${!directory}"`)}
      ${buttons('客户档案', 'customer-tab', `data-value="directory" aria-pressed="${directory}"`)}
    </div>
    ${directory ? `<div class="bar customer-search">
      <input type="search" id="customer-search" aria-label="搜索客户" placeholder="搜索姓名、小区或客户标签" value="${escape(state.customerSearch)}">
      <select id="customer-stage" aria-label="按购房阶段筛选">${optionList(Object.keys(stages), state.stage, '全部阶段')}</select>
      <select id="customer-age" aria-label="按年龄段筛选">${optionList(ages, state.age, '全部年龄段')}</select>
    </div>` : `<div class="bar"><select id="followup-filter" aria-label="按跟进时间查看">
      ${[['', '全部待办'], ['late', '已逾期'], ['today', '今天到期'], ['week', '未来 7 天']].map(([key, title]) => `<option value="${key}" ${key === state.followupFilter ? 'selected' : ''}>${title}</option>`).join('')}
    </select></div>`}
    <div id="customer-rows" class="list" aria-live="polite">${customerRows()}</div>`;
}

function customerForm(customer = {}) {
  const fields = customerFields.map(([key, name, hint, required]) => {
    const value = Array.isArray(customer[key]) ? customer[key].join('、') : customer[key];
    let field;
    if (Array.isArray(hint)) field = `<select name="${key}">${optionList(hint, value || (key === 'stage' ? '初步了解' : ''))}</select>`;
    else if (key === 'note') field = area(key, value);
    else field = input(key, value, `maxlength="120" placeholder="${escape(hint)}" ${key === 'due' ? 'type="datetime-local"' : ''} ${required ? 'required' : ''}`);
    return label(required ? `${name}（必填）` : name, field, ['note', 'due', 'preferences', 'traits'].includes(key));
  });
  showDialog(customer.id ? '编辑客户' : '新增客户', `<form data-form="customers" data-id="${escape(customer.id)}"><div class="fields">${fields.join('')}</div>${actions('保存客户')}</form>`);
}

function customerDetail(customer) {
  const attrs = `data-id="${escape(customer.id)}"`;
  const values = customerFields.slice(1).map(([key, name]) => {
    let value = customer[key];
    if (Array.isArray(value)) value = value.join(' · ');
    if (key === 'due' && value) value = value.replace('T', ' ');
    return [name, value];
  });
  const history = customer.history || [];
  showDialog(customer.name, `<div class="card details">${details(values)}</div>
    <section class="section"><h3>沟通记录</h3><div class="list">${history.length ? history.map((entry) => `<div class="card"><strong>${escape((entry.at || '').replace('T', ' ').slice(0, 16))} ${escape(entry.outcome || '')}</strong><p class="notes">${escape(entry.note || '')}</p></div>`).join('') : '<p>暂无沟通记录。</p>'}</div></section>
    <div class="actions">${buttons('编辑档案', 'customer-edit', attrs)}${buttons('记跟进', 'followup', attrs, 'primary')}</div>`);
}

function followupForm(customer, reschedule) {
  const suggested = stages[customer.stage] ? `${shiftDay(day(), stages[customer.stage])}T10:00` : '';
  showDialog(reschedule ? '调整跟进时间' : '记录跟进', `<form data-form="${reschedule ? 'reschedule' : 'followup'}" data-id="${escape(customer.id)}">
  <div class="fields">${reschedule ? '' : label('沟通结果', `<select name="outcome">${optionList(['已沟通', '未接或未回', '已带看', '已约复看'], '已沟通')}</select>`)
    + label('购房阶段', `<select name="stage">${optionList(Object.keys(stages), customer.stage)}</select>`)
    + label('本次沟通记录', area('note', ''), true)}
  ${label('下次要做什么', input('action', customer.action, 'maxlength="120"'), true)}
  ${label('下次跟进时间', input('due', reschedule ? customer.due : suggested, 'type="datetime-local"'), true)}</div>
  ${actions(reschedule ? '保存改期' : '保存跟进')}</form>`);
}

function settings() {
  return `<div class="settings">${hero('设置', '使用与数据')}
    <section class="card"><h2>浏览器保存</h2><p>拍摄计划、楼书和客户档案保存在当前浏览器，暂未开通跨设备同步。电脑本地预览版里录入的数据需要另外迁移。</p></section>
    <section class="card"><h2>提醒方式</h2><p>打开客户管理可以查看跟进待办，暂未接入锁屏推送。</p></section>
    <section class="card"><h2>添加到 iPhone 主屏幕</h2><p>用 Safari 打开应用，点分享菜单里的「添加到主屏幕」。</p></section>
  </div>`;
}

function render() {
  const navButtons = Object.entries(nav).map(([key, [name, path]]) => `<button type="button" class="nav-button" data-action="navigate" data-value="${key}" ${state.page === key ? 'aria-current="page"' : ''}>
    <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="${path}"/></svg><span>${name}</span></button>`).join('');
  document.querySelector('#desktop-nav').innerHTML = navButtons;
  document.querySelector('#mobile-nav').innerHTML = navButtons;
  const [title, , action] = nav[state.page];
  document.querySelector('#breadcrumb').textContent = title;
  document.querySelector('#add-label').textContent = action || '';
  add.hidden = !action;
  main.innerHTML = ({ shoots: shooting, books, customers, settings })[state.page]();
}

function navigate(page) {
  if (!Object.hasOwn(nav, page)) return;
  state.page = page;
  render();
  main.focus({ preventScroll: true });
  window.scrollTo(0, 0);
}

document.addEventListener('click', (event) => {
  const button = event.target.closest('button');
  if (!button) return;
  if (button === add) {
    ({ shoots: shootingForm, books: bookForm, customers: customerForm })[state.page]?.();
    return;
  }
  const { action, value, id } = button.dataset;
  if (action === 'navigate') {
    navigate(value);
    return;
  }
  if (action === 'close') {
    dialog.close();
    return;
  }
  if (action === 'date-shift' || action === 'date-today') {
    state.date = action === 'date-today' ? day() : shiftDay(state.date, Number(value));
    render();
  }
  if (action === 'shoot-edit') shootingForm(data.shoots.find((item) => item.id === id));
  if (action === 'book-edit') bookForm(data.books.find((item) => item.id === id));
  if (action === 'book-detail') {
    const book = data.books.find((item) => item.id === id);
    if (book) bookDetail(book);
  }
  if (action === 'customer-tab') {
    state.customerTab = value;
    render();
  }
  if (['customer-edit', 'customer-detail', 'followup', 'reschedule'].includes(action)) {
    const customer = data.customers.find((item) => item.id === id);
    if (action === 'customer-edit') customerForm(customer);
    else if (customer && action === 'customer-detail') customerDetail(customer);
    else if (customer) followupForm(customer, action === 'reschedule');
  }
});

document.addEventListener('input', ({ target }) => {
  if (target.id === 'book-search') {
    state.bookSearch = target.value;
    document.querySelector('#book-rows').innerHTML = bookRows();
  }
  if (target.id === 'customer-search') {
    state.customerSearch = target.value;
    document.querySelector('#customer-rows').innerHTML = customerRows();
  }
});

document.addEventListener('change', ({ target }) => {
  if (target.id === 'shoot-day' && target.value) {
    state.date = target.value;
    render();
  }
  if (target.dataset.shootCheck) {
    const id = target.dataset.shootCheck;
    if (updateRecord('shoots', id, { done: target.checked })) {
      render();
      document.querySelector(`[data-shoot-check="${CSS.escape(id)}"]`)?.focus();
      notify(target.checked ? '已标记为拍完' : '已恢复为待拍');
    } else target.checked = !target.checked;
  }
  if (target.name === 'kind' && target.form?.dataset.form === 'shoots') {
    const topic = target.value === 'topic';
    const fields = document.querySelector('#listing-fields');
    fields.hidden = fields.disabled = topic;
    document.querySelector('#shoot-name').textContent = topic ? '口播主题' : '房源名称';
  }
  const filters = { 'customer-stage': 'stage', 'customer-age': 'age', 'followup-filter': 'followupFilter' };
  if (Object.hasOwn(filters, target.id)) {
    state[filters[target.id]] = target.value;
    document.querySelector('#customer-rows').innerHTML = customerRows();
  }
  if (target.form?.dataset.form === 'followup' && target.name === 'stage') {
    const interval = stages[target.value];
    target.form.elements.due.value = interval ? `${shiftDay(day(), interval)}T10:00` : '';
  }
});

function tags(value = '') {
  return [...new Set(value.split(/[,，、;；\n]/).map((tag) => tag.trim()).filter(Boolean))];
}

document.addEventListener('submit', (event) => {
  const form = event.target;
  const { form: operation, id } = form.dataset;
  if (!operation) return;
  event.preventDefault();
  const values = Object.fromEntries(Array.from(new FormData(form), ([key, value]) => [key, value.trim()]));
  const required = { books: ['name', '请输入楼盘名称。'], shoots: ['title', '请填写拍摄内容。'], customers: ['name', '请输入客户称呼。'] };
  if (required[operation] && !values[required[operation][0]]) {
    const [key, message] = required[operation];
    form.querySelector('.form-alert').textContent = message;
    form.elements[key].focus();
    return;
  }
  let group = operation;
  let changes = values;
  if (operation === 'books') {
    changes = Object.fromEntries(bookFields.map(([key]) => [key, values[key] || '']));
  } else if (operation === 'shoots') {
    // Clearing property-only fields also handles a task changed from 房源 to 口播.
    changes = { category: '', location: '', size: '', layout: '', price: '', notes: '', ...values };
  } else if (operation === 'customers') {
    changes = { ...values, preferences: tags(values.preferences), traits: tags(values.traits) };
    if (!id) changes.history = [];
    if (values.stage === '已成交') changes.due = '';
  } else {
    group = 'customers';
    const customer = data.customers.find((item) => item.id === id);
    if (!customer) return;
    changes = { action: values.action, due: values.due };
    if (operation === 'followup') {
      const stage = values.stage || customer.stage;
      const now = new Date();
      const at = `${day(now)}T${now.toTimeString().slice(0, 5)}`;
      changes.stage = stage;
      changes.history = [{ at, outcome: values.outcome, note: values.note }, ...(customer.history || [])];
      if (stage === '已成交') changes.due = '';
    }
  }
  if (!updateRecord(group, id, changes)) return;
  dialog.close();
  if (group === 'books') state.bookSearch = '';
  if (group === 'shoots') state.date = values.date;
  if (operation === 'customers' && !id) {
    state.customerTab = 'directory';
    state.stage = state.age = state.customerSearch = '';
  }
  render();
  notify(operation === 'books' ? '楼盘已保存' : operation === 'shoots' ? '拍摄安排已保存' : '客户记录已保存');
});

const initialPage = location.hash.slice(1);
if (Object.hasOwn(nav, initialPage)) state.page = initialPage;
render();

