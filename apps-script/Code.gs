/**
 * CS2 Activation Leaderboard — Google Apps Script backend.
 * Paste this into the Apps Script editor bound to your Google Sheet
 * (Extensions > Apps Script), then deploy as a Web App.
 * See README.md for the full step-by-step setup.
 */

const SHEET_NAME = 'Players';
const HEADERS = ['ID', 'Timestamp', 'Full Name', 'Email', 'Phone', 'Telegram', 'Score'];

function doGet(e) {
  const action = (e.parameter && e.parameter.action) || 'leaderboard';
  if (action === 'leaderboard') {
    return respond(getLeaderboard());
  }
  return respond({ ok: false, error: 'Unknown action' });
}

function doPost(e) {
  let body;
  try {
    body = JSON.parse(e.postData.contents);
  } catch (err) {
    return respond({ ok: false, error: 'Invalid request body' });
  }

  if (body.action === 'register') return respond(registerPlayer(body));
  if (body.action === 'updateScore') return respond(updateScore(body));
  return respond({ ok: false, error: 'Unknown action' });
}

function getSheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
  }
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(HEADERS);
    sheet.getRange(1, 1, 1, HEADERS.length).setFontWeight('bold');
  }
  return sheet;
}

function registerPlayer(body) {
  const fullName = String(body.fullName || '').trim();
  const email = String(body.email || '').trim();
  const phone = String(body.phone || '').trim();
  const telegram = String(body.telegram || '').trim();

  if (!fullName || !email || !phone || !telegram) {
    return { ok: false, error: 'Missing required fields' };
  }

  const sheet = getSheet();
  const id = Utilities.getUuid();
  sheet.appendRow([id, new Date(), fullName, email, phone, telegram, '']);
  return { ok: true, id: id };
}

function updateScore(body) {
  const id = String(body.id || '');
  const score = Number(body.score);

  if (!id || isNaN(score)) {
    return { ok: false, error: 'Missing id or invalid score' };
  }

  const sheet = getSheet();
  const data = sheet.getDataRange().getValues();
  for (let i = 1; i < data.length; i++) {
    if (data[i][0] === id) {
      sheet.getRange(i + 1, 7).setValue(score);
      return { ok: true };
    }
  }
  return { ok: false, error: 'Player not found' };
}

function getLeaderboard() {
  const sheet = getSheet();
  const data = sheet.getDataRange().getValues();
  const rows = data
    .slice(1)
    .filter((r) => r[6] !== '' && r[6] !== null && !isNaN(r[6]))
    .map((r) => ({ fullName: String(r[2]), score: Number(r[6]) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 10);
  return { ok: true, leaderboard: rows };
}

function respond(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(
    ContentService.MimeType.JSON
  );
}
