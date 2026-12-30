/**
 * EMERGICON — Contact Query Handler (Google Apps Script Web App)
 *
 * Setup (one-time, ~2 minutes):
 * 1. Open your Google Sheet:
 *    https://docs.google.com/spreadsheets/d/1Rw7UQuzk2cokhuxMfaJxroNant1ezDfgFVCRGsHgiX8/edit
 * 2. Click Extensions -> Apps Script.
 * 3. Delete any code in Code.gs and paste this entire file.
 * 4. Click Save (Ctrl+S).
 * 5. Click Deploy -> New deployment -> Select type: Web app.
 *    - Description: EMERGICON Contact Form Handler
 *    - Execute as: Me
 *    - Who has access: Anyone
 * 6. Click Deploy, authorize Google Sheets & Email permissions, and copy the Web app URL (ends in /exec).
 * 7. Paste that URL into CONTACT_FORM_ENDPOINT inside assets/js/main.js.
 */

const CONFIG = {
  SHEET_NAME: 'Queries',
  NOTIFY_EMAIL: 'shravilkarotiya.ds24@sbjit.edu.in',
  EMAIL_SUBJECT_PREFIX: '[EMERGICON Query]',
  TIMEZONE: 'Asia/Kolkata'
};

/**
 * Health check endpoint (open the /exec URL in a browser to verify deployment).
 */
function doGet() {
  return createJsonResponse({
    ok: true,
    service: 'EMERGICON Contact Query API',
    timestamp: new Date().toISOString()
  });
}

/**
 * Handles contact form POST submissions from the website.
 * Saves a row to Google Sheets and sends a Gmail notification with Reply-To set to the sender.
 */
function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);

  try {
    const data = parseRequestData(e);

    // Silent honeypot check for basic bot/spam filtering
    if (data.website && String(data.website).trim() !== '') {
      return createJsonResponse({ ok: true, message: 'Received.' });
    }

    const name = cleanText(data.name, 120);
    const email = cleanText(data.email, 160);
    const subject = cleanText(data.subject, 160) || 'General Department Inquiry';
    const message = cleanText(data.message, 4000);

    if (!name || !email || !message) {
      return createJsonResponse({ ok: false, error: 'Missing required fields.' });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return createJsonResponse({ ok: false, error: 'Invalid email address.' });
    }

    const sheet = getOrCreateQueriesSheet();
    const formattedTimestamp = Utilities.formatDate(
      new Date(),
      CONFIG.TIMEZONE,
      'yyyy-MM-dd HH:mm:ss'
    );

    // Neutralize formula injection if user starts input with =, +, -, @
    sheet.appendRow([
      formattedTimestamp,
      safeCell(name),
      safeCell(email),
      safeCell(subject),
      safeCell(message),
      'New'
    ]);

    sendNotificationEmail({
      timestamp: formattedTimestamp,
      name: name,
      email: email,
      subject: subject,
      message: message
    });

    return createJsonResponse({ ok: true, message: 'Query saved and notification sent.' });
  } catch (err) {
    console.error('doPost error:', err);
    return createJsonResponse({ ok: false, error: err.message || 'Server error.' });
  } finally {
    lock.releaseLock();
  }
}

function parseRequestData(e) {
  if (!e) return {};

  // Handles form-encoded submissions (recommended for static sites to avoid CORS preflight)
  if (e.parameter && (e.parameter.name || e.parameter.email || e.parameter.message)) {
    return e.parameter;
  }

  // Fallback for JSON POST body
  if (e.postData && e.postData.contents) {
    try {
      return JSON.parse(e.postData.contents);
    } catch (_) {
      return e.parameter || {};
    }
  }

  return {};
}

function getOrCreateQueriesSheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(CONFIG.SHEET_NAME);

  if (!sheet) {
    sheet = ss.insertSheet(CONFIG.SHEET_NAME);
  }

  if (sheet.getLastRow() === 0) {
    sheet.appendRow([
      'Timestamp (IST)',
      'Full Name',
      'Email Address',
      'Inquiry Domain',
      'Message',
      'Status'
    ]);
    sheet.setFrozenRows(1);
  }

  return sheet;
}

function sendNotificationEmail(entry) {
  const sheetUrl = SpreadsheetApp.getActiveSpreadsheet().getUrl();
  const emailSubject = `${CONFIG.EMAIL_SUBJECT_PREFIX} ${entry.subject} — ${entry.name}`;

  const plainBody = [
    'A new query has been submitted on the EMERGICON website.',
    '',
    `Time (IST): ${entry.timestamp}`,
    `Name: ${entry.name}`,
    `Email: ${entry.email}`,
    `Domain: ${entry.subject}`,
    '',
    'Message:',
    entry.message,
    '',
    `View all queries in Google Sheets: ${sheetUrl}`
  ].join('\n');

  const htmlBody = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #05080E; color: #F4F6FB; border: 1px solid #1E293B; border-radius: 12px; overflow: hidden;">
      <div style="background: #071A36; padding: 18px 24px; border-bottom: 1px solid rgba(56, 189, 248, 0.35);">
        <div style="font-family: monospace; font-size: 11px; letter-spacing: 1.5px; color: #38BDF8; text-transform: uppercase;">// EMERGICON WEBSITE QUERY</div>
        <h2 style="margin: 6px 0 0; font-size: 20px; color: #FFFFFF;">New Contact Form Submission</h2>
      </div>
      <div style="padding: 20px 24px;">
        <table style="width: 100%; border-collapse: collapse; font-size: 14px;">
          <tr>
            <td style="padding: 8px 0; color: #94A3B8; width: 130px; vertical-align: top;">Time (IST)</td>
            <td style="padding: 8px 0; color: #F4F6FB;">${escapeHtml(entry.timestamp)}</td>
          </tr>
          <tr>
            <td style="padding: 8px 0; color: #94A3B8; vertical-align: top;">Full Name</td>
            <td style="padding: 8px 0; color: #FFFFFF; font-weight: bold;">${escapeHtml(entry.name)}</td>
          </tr>
          <tr>
            <td style="padding: 8px 0; color: #94A3B8; vertical-align: top;">Email</td>
            <td style="padding: 8px 0;"><a href="mailto:${escapeHtml(entry.email)}" style="color: #38BDF8; text-decoration: none;">${escapeHtml(entry.email)}</a></td>
          </tr>
          <tr>
            <td style="padding: 8px 0; color: #94A3B8; vertical-align: top;">Inquiry Domain</td>
            <td style="padding: 8px 0; color: #F4F6FB;">${escapeHtml(entry.subject)}</td>
          </tr>
        </table>
        <div style="margin-top: 16px; padding: 14px 16px; background: #0E1422; border-left: 3px solid #38BDF8; border-radius: 6px;">
          <div style="font-family: monospace; font-size: 11px; color: #94A3B8; margin-bottom: 6px; text-transform: uppercase;">Message / Dispatch</div>
          <div style="font-size: 14px; line-height: 1.6; color: #F4F6FB; white-space: pre-wrap;">${escapeHtml(entry.message)}</div>
        </div>
        <div style="margin-top: 20px;">
          <a href="${escapeHtml(sheetUrl)}" style="display: inline-block; background: #38BDF8; color: #05080E; text-decoration: none; font-weight: bold; font-size: 13px; padding: 10px 18px; border-radius: 8px;">Open Google Sheet &rarr;</a>
        </div>
        <p style="margin-top: 16px; font-size: 12px; color: #64748B;">Tip: Click Reply in Gmail to respond directly to ${escapeHtml(entry.email)}.</p>
      </div>
    </div>
  `;

  MailApp.sendEmail({
    to: CONFIG.NOTIFY_EMAIL,
    subject: emailSubject,
    body: plainBody,
    htmlBody: htmlBody,
    replyTo: entry.email,
    name: 'EMERGICON Website'
  });
}

function cleanText(val, maxLen) {
  if (val === undefined || val === null) return '';
  return String(val).trim().slice(0, maxLen);
}

function safeCell(val) {
  const s = String(val);
  return /^[=+\-@\t\r]/.test(s) ? "'" + s : s;
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function createJsonResponse(payload) {
  return ContentService
    .createTextOutput(JSON.stringify(payload))
    .setMimeType(ContentService.MimeType.JSON);
}
