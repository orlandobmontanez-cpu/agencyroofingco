/**
 * Consultation scheduler for Agency of Understanding.
 *
 * Runs as a Google Apps Script web app under the business Google account. The page at
 * /agency-of-understanding/schedule/ asks it for open times, holds the one the customer picks
 * while they pay, and books it on the calendar once Stripe confirms the payment.
 *
 * Nothing private lives in this file. These go in Project Settings > Script Properties:
 *   STRIPE_KEY   restricted key, read-only, Checkout Sessions only
 *   PAYMENT_LINK the active payment link id (plink_...)
 *   CALENDARS    JSON list: [{"id":"...","jobs":true}, {"id":"..."}]
 *                "jobs": true also blocks unlabeled job visits on that calendar (see blocks_)
 *   BLOCK_WORDS  comma list of names whose events always block time
 *   BOOK_ON      id of the calendar that visits are booked on
 *   NOTIFY       email address told about each booking
 * If any is missing, no times are offered: better no times than a double booking.
 *
 * The page never receives event titles, names or addresses, only open start times.
 */

var CFG = {
  tz: 'America/Denver',
  starts: ['08:00', '09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00'],
  visitMin: 90,          // time at the home
  travelMin: 30,         // kept free before the visit, and after it for the next job
  noticeHours: 24,       // earliest visit
  daysAhead: 14,         // work shifts are only posted about two weeks out
  weekdays: [1, 2, 3, 4, 5, 6],   // Monday to Saturday
  holdMin: 35,           // how long a picked time is kept while the customer pays
  maxHolds: 6            // past this, times are not held, only rechecked after payment
};
var TITLE = 'Agency of Understanding';
var NEEDED = ['STRIPE_KEY', 'PAYMENT_LINK', 'CALENDARS', 'BLOCK_WORDS', 'BOOK_ON', 'NOTIFY'];
var MIN = 60000;

/* ---------- web entry points ---------- */

function doGet(e) {
  var p = (e && e.parameter) || {};
  return json_(run_(function () {
    if (p.a === 'times') return { ok: true, days: openDays_(Date.now(), String(p.ref || '')) };
    if (p.a === 'status') return status_(String(p.session_id || ''));
    return { ok: false, why: 'unknown' };
  }));
}

function doPost(e) {
  return json_(run_(function () {
    var p = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    if (p.a === 'hold') return hold_(String(p.start || ''), String(p.old || ''));
    if (p.a === 'pick') return pick_(String(p.session_id || ''), String(p.start || ''));
    return { ok: false, why: 'unknown' };
  }));
}

function run_(fn) {
  try { return fn(); }
  catch (err) { console.error(err && err.stack || err); return { ok: false, why: 'error' }; }
}
function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

/* ---------- settings ---------- */

function props_() { return PropertiesService.getScriptProperties(); }
function settings_() {
  var all = props_().getProperties();
  NEEDED.forEach(function (k) { if (!all[k]) throw new Error('Missing setting: ' + k); });
  return {
    key: all.STRIPE_KEY, link: all.PAYMENT_LINK, calendars: JSON.parse(all.CALENDARS),
    words: all.BLOCK_WORDS.split(',').map(function (w) { return w.trim().toLowerCase(); }).filter(String),
    bookOn: all.BOOK_ON, notify: all.NOTIFY
  };
}

/* ---------- what counts as busy ---------- */

// Some job visits carry no company name ("Water test - Smith"), so on the work calendar a job word
// blocks too. When unsure this blocks: a hidden opening costs little, a double booking costs trust.
var JOB_WORDS = /\b(inspect\w*|repairs?|leaks?|water test|re-?roof\w*|tear-?off|install\w*|estimate|maintenance|follow[- ]?up|collect|adjuster|canales?|skylights?|coating|flashing|site survey|roof walk)\b/i;
var NOT_WORK = /\b(payday|party|bill|birthday)\b/i;

function blocks_(ev, cal, words) {
  if (ev.free) return false;
  var t = ev.title.toLowerCase();
  if (t.indexOf(TITLE.toLowerCase()) > -1 || t.indexOf('booking closed') > -1) return true;
  if (ev.allDay || NOT_WORK.test(t)) return false;
  if (words.some(function (w) { return t.indexOf(w) > -1; })) return true;
  return !!cal.jobs && JOB_WORDS.test(t);
}

function busy_(from, to) {
  var s = settings_(), out = [];
  s.calendars.forEach(function (c) {
    var cal = CalendarApp.getCalendarById(c.id);
    if (!cal) throw new Error('Calendar not found');   // never offer times from a partial view
    cal.getEvents(new Date(from), new Date(to)).forEach(function (e) {
      var ev = {
        title: e.getTitle() || '', allDay: e.isAllDayEvent(),
        free: String(e.getTransparency()) === 'TRANSPARENT'
      };
      if (blocks_(ev, c, s.words)) out.push([e.getStartTime().getTime(), e.getEndTime().getTime()]);
    });
  });
  return out;
}

/* ---------- open times ---------- */

function localStart_(ymd, hm) {
  return Utilities.parseDate(ymd + ' ' + hm, CFG.tz, 'yyyy-MM-dd HH:mm').getTime();
}
function fmt_(ms, f) { return Utilities.formatDate(new Date(ms), CFG.tz, f); }
function clash_(start, list) {
  var a = start - CFG.travelMin * MIN, b = start + (CFG.visitMin + CFG.travelMin) * MIN;
  return list.some(function (x) { return x[0] < b && x[1] > a; });
}

// Every start the schedule allows, before looking at the calendar
function slots_(now, noticeHours) {
  var out = [], noon = localStart_(fmt_(now, 'yyyy-MM-dd'), '12:00');
  for (var d = 0; d <= CFG.daysAhead; d++) {
    var day = noon + d * 1440 * MIN;    // noon plus whole days stays on the right date over clock changes
    if (CFG.weekdays.indexOf(Number(fmt_(day, 'u')) % 7) < 0) continue;
    var ymd = fmt_(day, 'yyyy-MM-dd');
    CFG.starts.forEach(function (hm) {
      var t = localStart_(ymd, hm);
      if (t >= now + noticeHours * 60 * MIN) out.push(t);
    });
  }
  return out;
}

function openStarts_(now, ownHold, noticeHours) {
  var all = slots_(now, noticeHours === undefined ? CFG.noticeHours : noticeHours);
  if (!all.length) return [];
  var pad = 1440 * MIN;
  var taken = busy_(all[0] - pad, all[all.length - 1] + pad);
  holds_(now).forEach(function (h) {
    if (h.id !== ownHold) taken.push([h.start, h.start + CFG.visitMin * MIN]);
  });
  return all.filter(function (t) { return !clash_(t, taken); });
}

function openDays_(now, ownHold) {
  var days = [], by = {};
  openStarts_(now, ownHold).forEach(function (t) {
    var ymd = fmt_(t, 'yyyy-MM-dd');
    if (!by[ymd]) { by[ymd] = { date: ymd, label: fmt_(t, 'EEEE, MMMM d'), times: [] }; days.push(by[ymd]); }
    by[ymd].times.push({ start: new Date(t).toISOString(), label: fmt_(t, 'h:mm a') });
  });
  return days;
}

/* ---------- holds ---------- */

function holds_(now) {
  var all = props_().getProperties();
  return Object.keys(all).filter(function (k) { return k.indexOf('h_') === 0; })
    .map(function (k) { var h = JSON.parse(all[k]); h.id = k.slice(2); return h; })
    .filter(function (h) { return h.until > now; });
}

function locked_(fn) {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return { ok: false, why: 'busy' };
  try { return fn(); } finally { lock.releaseLock(); }
}

function hold_(iso, old) {
  var start = Date.parse(iso), now = Date.now();
  if (!start) return { ok: false, why: 'time' };
  return locked_(function () {
    // Changing their mind: their earlier pick goes back on the list
    if (/^[0-9a-f-]{36}$/.test(old)) props_().deleteProperty('h_' + old);
    if (openStarts_(now).indexOf(start) < 0) return { ok: false, why: 'taken' };
    var id = Utilities.getUuid(), full = holds_(now).length >= CFG.maxHolds;
    // The pick is remembered for a day even after the hold ends, so a slow payer still gets that time if it is open
    props_().setProperty('h_' + id, JSON.stringify({ start: start, until: full ? 0 : now + CFG.holdMin * MIN, made: now }));
    return { ok: true, ref: id, minutes: CFG.holdMin, when: when_(start) };
  });
}

/* ---------- payments and booking ---------- */

function stripe_(path) {
  var r = UrlFetchApp.fetch('https://api.stripe.com/v1/' + path, {
    headers: { Authorization: 'Bearer ' + settings_().key }, muteHttpExceptions: true
  });
  if (r.getResponseCode() === 404) return null;
  if (r.getResponseCode() !== 200) throw new Error('Stripe answered ' + r.getResponseCode());
  return JSON.parse(r.getContentText());
}
function paid_(s) {
  return !!s && s.livemode === true && s.status === 'complete' && s.payment_status === 'paid' && s.payment_link === settings_().link;
}
function when_(t) { return fmt_(t, "EEEE, MMMM d 'at' h:mm a"); }
function booked_(id) { var b = props_().getProperty('b_' + id); return b ? JSON.parse(b) : null; }

function session_(id) {
  if (!/^cs_live_[A-Za-z0-9]{20,}$/.test(id)) return null;
  var s = stripe_('checkout/sessions/' + id);
  return paid_(s) ? s : null;
}

// The customer is back from Stripe: confirm the time they held, or say it needs picking again
function status_(id) {
  var b = booked_(id);
  if (b) return { ok: true, booked: true, when: when_(b.start) };
  var s = session_(id);
  if (!s) return { ok: false, why: 'unpaid' };
  return settle_(s, null);
}

function pick_(id, iso) {
  var start = Date.parse(iso), s = session_(id);
  if (!s) return { ok: false, why: 'unpaid' };
  if (!start) return { ok: false, why: 'time' };
  return settle_(s, start);
}

function settle_(s, chosen) {
  return locked_(function () {
    var b = booked_(s.id);
    if (b) return { ok: true, booked: true, when: when_(b.start) };
    var ref = String(s.client_reference_id || ''), now = Date.now(), start = chosen;
    if (!start) {
      var h = /^[0-9a-f-]{36}$/.test(ref) && props_().getProperty('h_' + ref);
      if (!h) return { ok: true, booked: false };
      start = JSON.parse(h).start;
    }
    // A few hours' slack on notice: time spent paying must not cost them the time they picked
    if (openStarts_(now, ref, CFG.noticeHours - 6).indexOf(start) < 0) return { ok: true, booked: false, why: 'taken' };
    book_(s, start);
    if (ref) props_().deleteProperty('h_' + ref);
    return { ok: true, booked: true, when: when_(start) };
  });
}

function buyer_(s) {
  var c = s.customer_details || {};
  var ship = s.shipping_details || (s.collected_information || {}).shipping_details || {};
  var a = ship.address || c.address || {};
  return {
    name: c.name || ship.name || 'Customer', email: c.email || '', phone: c.phone || '',
    address: [a.line1, a.line2, a.city, [a.state, a.postal_code].filter(String).join(' ')].filter(String).join(', ')
  };
}

function book_(s, start) {
  var cfg = settings_(), who = buyer_(s), cal = CalendarApp.getCalendarById(cfg.bookOn);
  var end = start + CFG.visitMin * MIN;
  // Recorded first. If anything below fails, a retry cannot book the visit twice.
  props_().setProperty('b_' + s.id, JSON.stringify({ start: start, at: Date.now() }));
  try {
    // Private: the customer is not on this one
    cal.createEvent(TITLE + ': drive to ' + who.name, new Date(start - CFG.travelMin * MIN), new Date(start), {
      location: who.address,
      description: 'Phone: ' + who.phone + '\nEmail: ' + who.email + '\nPaid online.\nStripe session: ' + s.id
    });
    // The customer gets this one as an invitation, so it holds only what they should see
    var opts = {
      location: who.address,
      description: 'Orlando will walk your roof and go through your quotes with you.\n\n' +
        'Please send your quotes before the visit: text (505) 273-8880 or email orlando.montanez@agencyroofingco.com.\n\n' +
        'Need a different time? Call or text (505) 273-8880.'
    };
    if (who.email) { opts.guests = who.email; opts.sendInvites = true; }
    cal.createEvent(TITLE + ': ' + who.name, new Date(start), new Date(end), opts);
  } catch (err) {
    MailApp.sendEmail(cfg.notify, 'CHECK CALENDAR: paid visit for ' + who.name,
      'Paid and set for ' + when_(start) + ', but the calendar gave an error. Please check that the visit is on it.\n\n' +
      who.phone + '\n' + who.email + '\n' + who.address);
    throw err;
  }
  MailApp.sendEmail(cfg.notify, 'New visit booked: ' + who.name + ', ' + when_(start),
    who.name + ' paid and picked ' + when_(start) + '.\n\n' + who.phone + '\n' + who.email + '\n' + who.address +
    '\n\nIt is on your calendar with 30 minutes to drive before it.');
}

/* ---------- every 10 minutes ---------- */

// Catches customers who paid and closed the page before coming back, and clears old picks
function sweep() {
  var now = Date.now(), all = props_().getProperties();
  Object.keys(all).forEach(function (k) {
    if (k.indexOf('h_') === 0 && JSON.parse(all[k]).made < now - 1500 * MIN) props_().deleteProperty(k);
  });
  var since = Math.floor(now / 1000) - 2 * 86400;
  var list = stripe_('checkout/sessions?limit=100&status=complete&payment_link=' + encodeURIComponent(settings_().link) +
    '&created%5Bgte%5D=' + since);
  ((list && list.data) || []).forEach(function (s) {
    if (!paid_(s) || all['b_' + s.id]) return;
    var r = settle_(s, null);
    if (r.booked || r.why === 'busy' || all['n_' + s.id]) return;
    if (now / 1000 - s.created < 45 * 60) return;     // they may still be picking
    var who = buyer_(s);
    props_().setProperty('n_' + s.id, '1');
    MailApp.sendEmail(settings_().notify, 'Paid, no time picked yet: ' + who.name,
      who.name + ' paid but has no visit time. Please reach out.\n\n' + who.phone + '\n' + who.email + '\n' + who.address);
  });
}

/* ---------- run once by hand ---------- */

function setup() {
  settings_();
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === 'sweep') ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger('sweep').timeBased().everyMinutes(10).create();
  console.log(JSON.stringify(openDays_(Date.now()), null, 1));
}
