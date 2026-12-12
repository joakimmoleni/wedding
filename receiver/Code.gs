// Standalone Apps Script. Only the HTTP entry point is public.
// Account binding, destination, status and reservations stay in Script Properties.
const MAX_BYTES = 20 * 1024 * 1024;
const MAX_TOTAL = 8000000000;
const MAX_FILES = 1200;

function doPost(e) {
  let status = 'unavailable';
  try {
    status = receive_(e);
  } catch (_) {
    // Do not return or log provider errors, identities, paths or payloads.
  }
  return ContentService.createTextOutput(JSON.stringify({status: status}))
    .setMimeType(ContentService.MimeType.JSON);
}

function receive_(e) {
  const part = e && e.postData;
  if (!part || !/^text\/plain(;|$)/i.test(part.type) ||
      !(e.contentLength > 32 && e.contentLength <= 32 + 4 * Math.ceil(MAX_BYTES / 3))) return 'format';
  const id = part.contents.slice(0, 32);
  if (!/^[a-f0-9]{32}$/.test(id)) return 'format';
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(5000)) return 'busy';
  try {
    const store = PropertiesService.getScriptProperties();
    const mode = store.getProperty('MODE');
    if (mode !== 'open' && mode !== 'test') return 'unavailable';
    if (mode === 'test' && id !== '00000000000000000000000000000001') return 'unavailable';
    const inbox = store.getProperty('INBOX');
    const bound = JSON.parse(store.getProperty('BOUND'));
    const ledger = JSON.parse(store.getProperty('LEDGER'));
    if (!inbox || !bound || !bound.owner || !bound.reader || !bound.parent ||
        !ledger || !['bytes','count','window','used'].every(k =>
          Number.isSafeInteger(ledger[k]) && ledger[k] >= 0)) return 'unavailable';

    const key = 'ticket_' + id;
    const previous = JSON.parse(store.getProperty(key));
    const now = Date.now();
    if (now - ledger.window >= 600000) {
      ledger.window = now;
      ledger.used = 0;
    }
    if (!previous && (ledger.used >= 45 || ledger.count >= MAX_FILES)) return 'busy';
    const bytes = Utilities.base64Decode(part.contents.slice(32));
    if (bytes.length < 24 || bytes.length > MAX_BYTES) return 'format';
    const kind = identify_(bytes);
    if (!kind) return 'format';
    const digest = Utilities.base64EncodeWebSafe(
      Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, bytes));
    if (mode === 'test' && digest !== 'Wk6uJoB1O9JtEGn3RWsMt6VsMiskFClePUwye8yq9VQ=') return 'unavailable';
    if (previous && (previous.digest !== digest || !previous.fileId)) return 'format';

    const f = Drive.Files.get(inbox, {fields:'ownedByMe,parents,mimeType,trashed,permissions(type,role,emailAddress)'});
    if (!privateFile_(f, bound, bound.parent) || f.mimeType !== 'application/vnd.google-apps.folder') return 'unavailable';
    const fields = 'ownedByMe,parents,trashed,size,permissions(type,role,emailAddress)';
    function verified(fileId) {
      const file = Drive.Files.get(fileId, {fields:fields});
      return privateFile_(file,bound,inbox) && Number(file.size) === bytes.length;
    }
    if (previous) {
      try {
        return verified(previous.fileId) ? 'ok' : 'unavailable';
      } catch (_) {
        // Retry with the reserved ID only. Drive rejects a second create for the same ID.
      }
    }

    const quota = Drive.About.get({fields:'storageQuota(limit,usage)'}).storageQuota;
    if (!(Number(quota.limit) - Number(quota.usage) >= bytes.length + 2000000000)) return 'unavailable';
    let fileId;
    if (!previous) {
      if (ledger.bytes + bytes.length > MAX_TOTAL) return 'unavailable';
      fileId = Drive.Files.generateIds({count:1,space:'drive'}).ids[0];
      if (!fileId) return 'unavailable';
      // Reserve before writing. An interrupted write can consume capacity, never exceed it.
      ledger.used++;
      ledger.count++;
      ledger.bytes += bytes.length;
      store.setProperty('LEDGER', JSON.stringify(ledger));
      store.setProperty(key, JSON.stringify({fileId:fileId,digest:digest}));
    } else {
      fileId = previous.fileId;
    }
    const filename = (mode === 'test' ? 'Test-moleni' : 'Brollop-' + Utilities.getUuid()) + '.' + kind[0];
    const blob = Utilities.newBlob(bytes, kind[1], filename);
    Drive.Files.create({id:fileId,name:filename,parents:[inbox]}, blob, {fields:'id'});
    return verified(fileId) ? 'ok' : 'unavailable';
  } finally {
    lock.releaseLock();
  }
}

function privateFile_(f,bound,parent) {
  return f.trashed === false && f.ownedByMe && f.parents.length === 1 && f.parents[0] === parent &&
    f.permissions.length === 2 && [['owner',bound.owner],['reader',bound.reader]].every(pair =>
      f.permissions.some(p => p.type === 'user' && p.role === pair[0] &&
        p.emailAddress.toLowerCase() === pair[1]));
}

function identify_(bytes) {
  const at = (offset, seq) => seq.every((v,i) => (bytes[offset+i] & 255) === v);
  const text = (offset,n) => String.fromCharCode(...bytes.slice(offset,offset+n).map(x => x & 255));
  if (at(0,[255,216,255]) && at(bytes.length-2,[255,217])) return ['jpg','image/jpeg'];
  if (at(0,[137,80,78,71,13,10,26,10]) && text(12,4)==='IHDR' &&
      text(bytes.length-8,4)==='IEND') return ['png','image/png'];
  if (text(0,4)==='RIFF' && text(8,4)==='WEBP') return ['webp','image/webp'];
  if (text(4,4)!=='ftyp') return null;
  const brand = text(8,4);
  if (['heic','heix','hevc','hevx','mif1','msf1'].includes(brand)) return ['heic','image/heic'];
  if (['avif','avis'].includes(brand)) return ['avif','image/avif'];
  if (brand==='qt  ') return ['mov','video/quicktime'];
  if (['isom','iso2','iso4','iso5','iso6','mp41','mp42','avc1','M4V '].includes(brand)) return ['mp4','video/mp4'];
  return null;
}
