/**
 * Coach onboarding: checklist builder and reminder emails.
 *
 * Paste this whole file into Extensions > Apps Script in the Coach onboarding
 * sheet, save, then reload the sheet. A "Coach onboarding" menu appears.
 *
 * Tabs it uses (names must match): Coaches, Tasks, Checklist template, Team,
 * Settings, Email log.
 */

var TAB = {coaches: 'Coaches', tasks: 'Tasks', tpl: 'Checklist template', team: 'Team', settings: 'Settings', log: 'Email log'};

// Tasks columns (1-based)
var T = {coach: 1, section: 2, task: 3, notes: 4, owner: 5, due: 6, status: 7, completed: 8, renew: 9, expires: 10, days: 11, reminder: 12};
// Coaches columns (1-based)
var C = {name: 1, title: 2, role: 3, start: 4, owner: 5, created: 6};

function onOpen() {
  SpreadsheetApp.getUi().createMenu('Coach onboarding')
    .addItem('Create checklists for new coaches', 'createChecklists')
    .addSeparator()
    .addItem('Preview reminder emails (sends nothing)', 'previewReminders')
    .addItem('Send reminder emails now', 'sendRemindersNow')
    .addSeparator()
    .addItem('Turn on daily reminder emails', 'turnOnDailyReminders')
    .addItem('Turn off daily reminder emails', 'turnOffDailyReminders')
    .addToUi();
}

/* ---------- Completed-on date when a task is marked Done ---------- */
function onEdit(e) {
  var sh = e.range.getSheet();
  if (sh.getName() !== TAB.tasks) return;
  var r0 = e.range.getRow(), c0 = e.range.getColumn();
  var c1 = c0 + e.range.getNumColumns() - 1;
  if (T.status < c0 || T.status > c1 || r0 < 2) return;
  var n = e.range.getNumRows();
  var status = sh.getRange(r0, T.status, n, 1).getValues();
  var done = sh.getRange(r0, T.completed, n, 1).getValues();
  var today = startOfDay(new Date());
  for (var i = 0; i < n; i++) {
    if (status[i][0] === 'Done' && !done[i][0]) done[i][0] = today;
    else if (status[i][0] !== 'Done' && done[i][0]) done[i][0] = '';
  }
  sh.getRange(r0, T.completed, n, 1).setValues(done);
}

/* ---------- Build checklists ---------- */
function createChecklists() {
  var ss = SpreadsheetApp.getActive(), ui = SpreadsheetApp.getUi();
  var coaches = ss.getSheetByName(TAB.coaches), tasks = ss.getSheetByName(TAB.tasks);
  var tpl = ss.getSheetByName(TAB.tpl).getDataRange().getValues().slice(1)
    .filter(function (r) { return r[1]; });
  var rows = coaches.getDataRange().getValues();
  var made = [], skipped = [];
  for (var i = 1; i < rows.length; i++) {
    var c = rows[i], name = String(c[C.name - 1]).trim();
    if (!name || c[C.created - 1]) continue;
    var start = c[C.start - 1];
    if (!(start instanceof Date)) { skipped.push(name + ' (no start date)'); continue; }
    var role = String(c[C.role - 1]).toLowerCase().indexOf('assistant') >= 0 ? 'assistant' : 'head';
    var out = [];
    tpl.forEach(function (t) {
      var applies = String(t[3]).toLowerCase();
      if (role === 'assistant' && applies.indexOf('assistant') < 0 && applies.indexOf('both') < 0) return;
      var due = new Date(start); due.setDate(due.getDate() + (Number(t[4]) || 0));
      out.push([name, t[0], t[1], t[2], t[6] || c[C.owner - 1] || '', due, 'Not started', '', Number(t[5]) || 0]);
    });
    if (!out.length) { skipped.push(name + ' (no template tasks apply)'); continue; }
    var first = tasks.getLastRow() + 1;
    tasks.getRange(first, 1, out.length, 9).setValues(out);
    setTaskFormulas(tasks, first, out.length);
    coaches.getRange(i + 1, C.created).setValue(startOfDay(new Date()));
    made.push(name + ' (' + out.length + ' tasks)');
  }
  ui.alert(made.length ? 'Checklists created:\n' + made.join('\n') + (skipped.length ? '\n\nSkipped:\n' + skipped.join('\n') : '')
    : 'No new coaches to set up. Add a row on the Coaches tab with a name and start date, and leave "Checklist created" blank.' + (skipped.length ? '\n\nSkipped:\n' + skipped.join('\n') : ''));
}

function setTaskFormulas(sh, first, n) {
  var f = [];
  for (var r = first; r < first + n; r++) {
    f.push([
      '=IF(AND(I' + r + '>0,ISNUMBER(H' + r + ')),EDATE(H' + r + ',I' + r + '),"")',
      '=IF(OR(G' + r + '="Done",G' + r + '="N/A",F' + r + '=""),"",F' + r + '-TODAY())',
      reminderFormula(r)
    ]);
  }
  sh.getRange(first, T.expires, n, 3).setFormulas(f);
}

function reminderFormula(r) {
  return '=IF(G' + r + '="N/A","",IF(G' + r + '="Done",IF(J' + r + '="","",IF(J' + r + '<TODAY(),"Expired",IF(J' + r + '-TODAY()<=Settings!$B$4,"Renew soon",""))),' +
    'IF(F' + r + '="","",IF(F' + r + '<TODAY(),"Overdue",IF(F' + r + '=TODAY(),"Due today",IF(F' + r + '-TODAY()<=Settings!$B$3,"Due soon",""))))))';
}

/* ---------- Reminders ---------- */
function settings_() {
  var v = SpreadsheetApp.getActive().getSheetByName(TAB.settings).getRange('B3:B8').getValues();
  return {lead: Number(v[0][0]) || 0, warn: Number(v[1][0]) || 60, hour: Number(v[2][0]) || 7,
    summary: String(v[3][0]).trim(), test: String(v[4][0]).trim(), subject: String(v[5][0]).trim() || 'Coach onboarding reminders'};
}

/** Works out who gets which tasks. Returns {byEmail: {email: {name, items}}, settings}. */
function collectReminders_() {
  var ss = SpreadsheetApp.getActive(), s = settings_();
  var today = startOfDay(new Date());
  var team = {};
  ss.getSheetByName(TAB.team).getDataRange().getValues().slice(1).forEach(function (r) {
    var name = String(r[0]).trim(), email = String(r[1]).trim(), on = String(r[2]).trim().toLowerCase() !== 'no';
    if (name) team[name.toLowerCase()] = {name: name, email: on ? email : '', off: !on};
  });
  var fallback = s.summary || Session.getEffectiveUser().getEmail();
  var rows = ss.getSheetByName(TAB.tasks).getDataRange().getValues().slice(1);
  var byEmail = {}, all = [];
  rows.forEach(function (r) {
    var status = r[T.status - 1], due = r[T.due - 1], exp = r[T.expires - 1], kind = '', date = null;
    if (!r[T.task - 1] || status === 'N/A') return;
    if (status === 'Done') {
      if (!(exp instanceof Date)) return;
      var de = days(exp, today);
      if (de < 0) kind = 'Expired'; else if (de <= s.warn) kind = 'Renew soon'; else return;
      date = exp;
    } else {
      if (!(due instanceof Date)) return;
      var dd = days(due, today);
      if (dd < 0) kind = 'Overdue'; else if (dd === 0) kind = 'Due today'; else if (dd <= s.lead) kind = 'Due soon'; else return;
      date = due;
    }
    var owner = String(r[T.owner - 1]).trim(), m = team[owner.toLowerCase()];
    if (m && m.off) return;
    var item = {coach: r[T.coach - 1], task: r[T.task - 1], section: r[T.section - 1], owner: owner || 'Unassigned', kind: kind, date: date,
      noEmail: !(m && m.email)};
    all.push(item);
    var to = m && m.email ? m.email : fallback;
    if (!to) return;
    (byEmail[to] = byEmail[to] || {name: m && m.email ? m.name : 'Unassigned or no email on the Team tab', items: []}).items.push(item);
  });
  var order = {'Overdue': 0, 'Expired': 1, 'Due today': 2, 'Due soon': 3, 'Renew soon': 4};
  Object.keys(byEmail).forEach(function (k) { byEmail[k].items.sort(function (a, b) { return order[a.kind] - order[b.kind] || a.date - b.date; }); });
  return {byEmail: byEmail, all: all, settings: s, fallback: fallback};
}

function emailHtml_(name, items) {
  var tz = SpreadsheetApp.getActive().getSpreadsheetTimeZone();
  var rows = items.map(function (x) {
    var hot = x.kind === 'Overdue' || x.kind === 'Expired';
    return '<tr><td style="padding:6px 10px;border-bottom:1px solid #ddd;color:' + (hot ? '#c23c00' : '#000') + ';font-weight:' + (hot ? '600' : '400') + '">' + esc(x.kind) + '</td>' +
      '<td style="padding:6px 10px;border-bottom:1px solid #ddd">' + esc(x.task) + '</td>' +
      '<td style="padding:6px 10px;border-bottom:1px solid #ddd">' + esc(x.coach) + '</td>' +
      '<td style="padding:6px 10px;border-bottom:1px solid #ddd">' + esc(x.owner) + '</td>' +
      '<td style="padding:6px 10px;border-bottom:1px solid #ddd">' + Utilities.formatDate(x.date, tz, 'EEE, MMM d') + '</td></tr>';
  }).join('');
  return '<div style="font-family:Arial,sans-serif;font-size:14px;color:#000">' +
    '<p>Hi ' + esc(name) + ', these coach onboarding tasks need attention:</p>' +
    '<table style="border-collapse:collapse;font-size:14px"><tr style="text-align:left;background:#f0f0f0">' +
    '<th style="padding:6px 10px">Status</th><th style="padding:6px 10px">Task</th><th style="padding:6px 10px">Coach</th><th style="padding:6px 10px">Owner</th><th style="padding:6px 10px">Date</th></tr>' +
    rows + '</table>' +
    '<p>Mark tasks Done on the <a href="' + SpreadsheetApp.getActive().getUrl() + '">Coach onboarding sheet</a>.</p></div>';
}

function previewReminders() {
  var r = collectReminders_(), keys = Object.keys(r.byEmail);
  var html = keys.length ? keys.map(function (k) {
    var to = r.settings.test ? r.settings.test + ' (test mode, meant for ' + k + ')' : k;
    return '<h3 style="font-family:Arial">To: ' + esc(to) + '</h3>' + emailHtml_(r.byEmail[k].name, r.byEmail[k].items);
  }).join('<hr>') : '<p style="font-family:Arial">No reminders today. Nothing is overdue, due soon or expiring.</p>';
  if (r.settings.summary && keys.length) html += '<hr><p style="font-family:Arial">A summary of all ' + r.all.length + ' tasks also goes to ' + esc(r.settings.test || r.settings.summary) + '.</p>';
  log_('Preview', keys.join(', ') || '(none)', r.all.length);
  SpreadsheetApp.getUi().showModalDialog(HtmlService.createHtmlOutput(html).setWidth(760).setHeight(560), 'Reminder emails preview');
}

function sendRemindersNow() {
  var n = sendReminders();
  SpreadsheetApp.getUi().alert(n ? 'Sent ' + n + ' reminder email' + (n === 1 ? '' : 's') + '. See the Email log tab.' : 'No reminders to send today.');
}

/** Runs every morning once daily reminders are on. Returns the number of emails sent. */
function sendReminders() {
  var r = collectReminders_(), s = r.settings, sent = 0;
  Object.keys(r.byEmail).forEach(function (to) {
    var g = r.byEmail[to];
    MailApp.sendEmail({to: s.test || to, subject: (s.test ? '[TEST for ' + to + '] ' : '') + s.subject + ': ' + g.items.length + ' task' + (g.items.length === 1 ? '' : 's'),
      htmlBody: emailHtml_(g.name, g.items), name: 'Coach onboarding'});
    log_(s.test ? 'Test' : 'Sent', (s.test ? s.test + ' (for ' + to + ')' : to), g.items.length); sent++;
  });
  if (s.summary && r.all.length && !r.byEmail[s.summary]) {
    MailApp.sendEmail({to: s.test || s.summary, subject: (s.test ? '[TEST summary] ' : '') + s.subject + ': team summary, ' + r.all.length + ' tasks',
      htmlBody: emailHtml_('team', r.all), name: 'Coach onboarding'});
    log_(s.test ? 'Test' : 'Sent', (s.test || s.summary) + ' (summary)', r.all.length); sent++;
  }
  return sent;
}

function turnOnDailyReminders() {
  turnOffDailyReminders(true);
  var s = settings_();
  ScriptApp.newTrigger('sendReminders').timeBased().everyDays(1).atHour(Math.max(0, Math.min(23, s.hour))).create();
  SpreadsheetApp.getUi().alert('Daily reminder emails are on. They go out each day between ' + s.hour + ':00 and ' + (s.hour + 1) + ':00 (' +
    SpreadsheetApp.getActive().getSpreadsheetTimeZone() + ').' + (s.test ? '\n\nTest mode is on: every email goes to ' + s.test + '. Clear Settings B7 to send to owners.' : ''));
}

function turnOffDailyReminders(quiet) {
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'sendReminders') ScriptApp.deleteTrigger(t); });
  if (quiet !== true) SpreadsheetApp.getUi().alert('Daily reminder emails are off.');
}

/* ---------- helpers ---------- */
function log_(mode, to, count) {
  var sh = SpreadsheetApp.getActive().getSheetByName(TAB.log);
  if (sh) sh.appendRow([new Date(), mode, to, count]);
}
function startOfDay(d) { var x = new Date(d); x.setHours(0, 0, 0, 0); return x; }
function days(a, b) { return Math.round((startOfDay(a) - startOfDay(b)) / 864e5); }
function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]; }); }
