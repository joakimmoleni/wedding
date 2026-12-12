'use strict';

const endpoint = 'https://script.google.com/macros/s/AKfycbxj9BoXE5WD9lGNVo2IhEz0pKN5WxB_jF7xpGjGetPmPHzjRL9JA5DM45DG8C8Wg-db/exec';
const input = document.getElementById('files');
const choose = document.getElementById('select');
const queue = document.getElementById('queue');
const message = document.getElementById('message');
const send = document.getElementById('send');
const clear = document.getElementById('clear');
let items = [];
let sending = false;

function fileId() {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return Array.from(bytes, n => n.toString(16).padStart(2, '0')).join('');
}

function payload(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result.split(',')[1]);
    reader.onerror = reader.onabort = () => reject(new Error('read'));
    reader.readAsDataURL(file);
  });
}

async function upload(item) {
  const body = item.id + await payload(item.file);
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 150000);
  try {
    const response = await fetch(endpoint, {
      method: 'POST', credentials: 'omit', referrerPolicy: 'no-referrer',
      body, signal: controller.signal
    });
    if (!response.ok) return 'unknown';
    return (await response.json()).status;
  } finally {
    clearTimeout(timeout);
  }
}

function status(item, text, error = false) {
  item.label.textContent = text;
  item.label.parentElement.classList.toggle('error', error);
}

function pending() {
  return items.filter(item => !item.done && !item.blocked);
}

function refresh(attempted) {
  const count = pending().length;
  const received = items.filter(item => item.done).length;
  const skipped = items.length - received - count;
  const summary = [];
  if (received) summary.push('Tack! Vi har fått ' + received + (received === 1 ? ' fil.' : ' filer.'));
  if (skipped) summary.push(skipped === 1 ? 'En fil kan inte skickas här.' : skipped + ' filer kan inte skickas här.');
  if (attempted && count) summary.push(count + (count === 1 ? ' fil återstår.' : ' filer återstår.') +
    ' Försök igen här om en stund så hoppar vi över det som redan kommit fram.');
  message.textContent = summary.join(' ');
  send.hidden = !count;
  send.disabled = false;
  send.textContent = attempted ? 'Försök igen' : 'Skicka ' + count + (count === 1 ? ' fil' : ' filer');
  clear.hidden = false;
  clear.textContent = received && !count ? 'Skicka fler' : 'Välj om';
  if (attempted) message.focus();
  else (count ? send : clear).focus();
}

function reset() {
  items = [];
  queue.replaceChildren();
  message.textContent = '';
  input.value = '';
  clear.hidden = send.hidden = true;
  choose.hidden = false;
}

choose.addEventListener('click', () => input.click());
clear.addEventListener('click', () => {
  if (sending) return;
  reset();
  choose.focus();
  input.click();
});

input.addEventListener('change', () => {
  if (sending || !input.files.length) return;
  if (input.files.length > 10) {
    reset();
    message.textContent = 'Välj högst 10 filer i taget. Inget har skickats.';
    return;
  }
  choose.hidden = true;
  items = Array.from(input.files, file => {
    const row = document.createElement('li');
    const name = document.createElement('span');
    const label = document.createElement('strong');
    name.dir = 'auto';
    name.textContent = file.name;
    row.append(name, label);
    queue.append(row);
    const item = {file, label, id: fileId()};
    const problem = file.size > 20 * 1024 * 1024 ? 'Över 20 MB' :
      !file.size ? 'Tom fil' :
      !/\.(jpe?g|hei[cf]|png|webp|avif|mov|mp4|m4v)$/i.test(file.name) &&
      !/^(image\/(jpeg|heic|heif|png|webp|avif)|video\/(mp4|quicktime))$/i.test(file.type) ? 'Fel format' : '';
    item.blocked = !!problem;
    status(item, problem || 'Vald', item.blocked);
    return item;
  });
  refresh(false);
});

send.addEventListener('click', async () => {
  if (sending || !pending().length) return;
  sending = true;
  send.disabled = true;
  clear.hidden = true;
  const batch = pending();
  for (const [index, item] of batch.entries()) {
    send.textContent = 'Skickar ' + (index + 1) + ' av ' + batch.length + ' …';
    message.textContent = send.textContent + ' Låt sidan vara öppen.';
    status(item, 'Skickar …');
    let result;
    try {
      result = await upload(item);
    } catch {
      result = 'unknown';
    }
    item.done = result === 'ok';
    item.blocked = result === 'format';
    status(item, item.done ? 'Mottagen' : item.blocked ? 'Fel format' :
      result === 'busy' ? 'Upptaget' : 'Ej bekräftad', !item.done);
    if (result === 'busy' || result === 'unavailable' || !navigator.onLine) break;
  }
  sending = false;
  refresh(true);
});

reset();
