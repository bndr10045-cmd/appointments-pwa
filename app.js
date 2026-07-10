/* بيانات التطبيق تبقى على هذا الجهاز فقط داخل localStorage. */
const STORAGE_KEY = 'mawaeedi-appointments-v1';
const categories = {
  'شخصي': '#176b5b',
  'عمل': '#4268b4',
  'صحة': '#b84f75',
  'عائلة': '#a26d20',
  'أخرى': '#6b7280'
};

const elements = {
  list: document.querySelector('#appointments'),
  count: document.querySelector('#appointment-count'),
  today: document.querySelector('#today-date'),
  dialog: document.querySelector('#appointment-dialog'),
  form: document.querySelector('#appointment-form'),
  title: document.querySelector('#title'),
  description: document.querySelector('#description'),
  date: document.querySelector('#date'),
  time: document.querySelector('#time'),
  category: document.querySelector('#category'),
  id: document.querySelector('#appointment-id'),
  error: document.querySelector('#form-error'),
  deleteButton: document.querySelector('#delete-button'),
  dialogTitle: document.querySelector('#dialog-title'),
  template: document.querySelector('#appointment-template')
};

let appointments = loadAppointments();

function loadAppointments() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return Array.isArray(saved) ? saved : [];
  } catch { return []; }
}

function saveAppointments() { localStorage.setItem(STORAGE_KEY, JSON.stringify(appointments)); }

function appointmentDate(item) { return new Date(`${item.date}T${item.time}:00`); }
function sortAppointments(items = appointments) { return [...items].sort((a, b) => appointmentDate(a) - appointmentDate(b)); }

function arabicDate(date) {
  return new Intl.DateTimeFormat('ar-SA-u-nu-latn', { calendar: 'gregory', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(date);
}

function arabicDateTime(item) {
  return new Intl.DateTimeFormat('ar-SA-u-nu-latn', { calendar: 'gregory', day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true }).format(appointmentDate(item));
}

function countdown(date) {
  const difference = date - new Date();
  if (difference <= 0) return 'موعد منتهٍ';
  const minutes = Math.floor(difference / 60000);
  const days = Math.floor(minutes / 1440);
  const hours = Math.floor((minutes % 1440) / 60);
  const remainingMinutes = minutes % 60;
  const plural = (number, word) => `${number} ${word}`;
  if (days > 0) return `باقي ${plural(days, 'يوم')} و${plural(hours, 'ساعة')}`;
  if (hours > 0) return `باقي ${plural(hours, 'ساعة')} و${plural(remainingMinutes, 'دقيقة')}`;
  return `باقي ${plural(Math.max(1, remainingMinutes), 'دقيقة')}`;
}

function render() {
  elements.today.textContent = arabicDate(new Date());
  elements.list.replaceChildren();
  const now = new Date();
  const upcoming = sortAppointments(appointments.filter((item) => appointmentDate(item) >= now));
  const past = sortAppointments(appointments.filter((item) => appointmentDate(item) < now)).reverse();
  elements.count.textContent = upcoming.length ? `${upcoming.length} ${upcoming.length === 1 ? 'موعد قادم' : 'مواعيد قادمة'}` : '';
  if (!upcoming.length && !past.length) {
    const empty = document.createElement('div');
    empty.className = 'empty-state';
    empty.innerHTML = '<strong>لا توجد مواعيد بعد</strong><span>أضف موعدك الأول ليظهر هنا.</span>';
    elements.list.append(empty);
    return;
  }
  const appendCards = (items) => items.forEach((item) => {
    const card = elements.template.content.cloneNode(true);
    const root = card.querySelector('.appointment-card');
    card.querySelector('h3').textContent = item.title;
    card.querySelector('.category').textContent = item.category;
    card.querySelector('.category-dot').style.background = categories[item.category] || categories['أخرى'];
    card.querySelector('.date-time').textContent = arabicDateTime(item);
    const description = card.querySelector('.description');
    if (item.description) { description.hidden = false; description.textContent = item.description; }
    card.querySelector('.countdown').textContent = countdown(appointmentDate(item));
    card.querySelector('.edit-button').addEventListener('click', () => openDialog(item));
    elements.list.append(root);
  });
  appendCards(upcoming);
  if (past.length) {
    const pastHeading = document.createElement('h3');
    pastHeading.className = 'past-heading';
    pastHeading.textContent = 'مواعيد سابقة';
    elements.list.append(pastHeading);
    appendCards(past);
  }
}

function localToday() {
  const now = new Date();
  const offset = now.getTimezoneOffset();
  return new Date(now - offset * 60000).toISOString().slice(0, 10);
}

function openDialog(item = null) {
  elements.form.reset();
  elements.error.textContent = '';
  elements.id.value = item?.id || '';
  elements.dialogTitle.textContent = item ? 'تعديل الموعد' : 'إضافة موعد';
  elements.deleteButton.hidden = !item;
  elements.title.value = item?.title || '';
  elements.description.value = item?.description || '';
  elements.date.value = item?.date || localToday();
  elements.time.value = item?.time || '09:00';
  elements.category.value = item?.category || 'شخصي';
  elements.dialog.showModal();
  elements.title.focus();
}

function closeDialog() { elements.dialog.close(); }

document.querySelector('#open-add').addEventListener('click', () => openDialog());
document.querySelector('#close-dialog').addEventListener('click', closeDialog);
document.querySelector('#cancel-button').addEventListener('click', closeDialog);
elements.dialog.addEventListener('click', (event) => { if (event.target === elements.dialog) closeDialog(); });

elements.form.addEventListener('submit', (event) => {
  event.preventDefault();
  const title = elements.title.value.trim();
  const date = elements.date.value;
  const time = elements.time.value;
  if (!title || !date || !time) { elements.error.textContent = 'يرجى تعبئة العنوان والتاريخ والوقت.'; return; }
  const newId = () => (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`);
  const entry = { id: elements.id.value || newId(), title, description: elements.description.value.trim(), date, time, category: elements.category.value };
  const index = appointments.findIndex((item) => item.id === entry.id);
  if (index === -1) appointments.push(entry); else appointments[index] = entry;
  saveAppointments();
  closeDialog();
  render();
});

elements.deleteButton.addEventListener('click', () => {
  const id = elements.id.value;
  if (id && confirm('هل تريد حذف هذا الموعد؟')) {
    appointments = appointments.filter((item) => item.id !== id);
    saveAppointments();
    closeDialog();
    render();
  }
});

render();
setInterval(render, 30000);

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('./service-worker.js'));
}
