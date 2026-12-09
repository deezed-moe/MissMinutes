const json = (status, body) => ({
  statusCode: status,
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body)
});

const validTime = value => typeof value === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(value);

async function readAppsScriptJson(response) {
  const text = await response.text();
  try {
    return JSON.parse(text);
  } catch (_) {
    throw new Error('Google Apps Script returned a non-JSON page. Check APPS_SCRIPT_URL and the web app deployment access.');
  }
}

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') return json(405, { error: 'Method not allowed.' });

  try {
    const { warden, date, time, place, notes, pdfBase64, reportOnly = false, endTime, participants } = JSON.parse(event.body || '{}');
    if (typeof reportOnly !== 'boolean') return json(400, { error: 'Pilihan penghantaran tidak sah.' });

    const fieldLimit = reportOnly ? 160 : 120;
    if (typeof warden !== 'string' || !warden.trim() || warden.length > fieldLimit) {
      return json(400, { error: `Nama mesyuarat diperlukan (maksimum ${fieldLimit} aksara).` });
    }
    if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
        Number.isNaN(Date.parse(date + 'T00:00:00Z')) ||
        new Date(date + 'T00:00:00Z').toISOString().slice(0, 10) !== date) {
      return json(400, { error: 'Tarikh tidak sah.' });
    }
    if (!validTime(time)) {
      return json(400, { error: 'Masa tidak sah.' });
    }
    if (typeof place !== 'string' || !place.trim() || place.length > fieldLimit) {
      return json(400, { error: `Tempat diperlukan (maksimum ${fieldLimit} aksara).` });
    }
    if (typeof notes !== 'string' || !notes.trim() || notes.length > 1800) {
      return json(400, { error: 'Catatan diperlukan (maksimum 1,800 aksara).' });
    }
    let submission;
    if (reportOnly) {
      if (!validTime(endTime) || endTime < time) {
        return json(400, { error: 'Masa tamat tidak sah atau sebelum masa mula.' });
      }
      if (typeof participants !== 'string' || !participants.trim() || participants.length > 500) {
        return json(400, { error: 'Pihak terlibat diperlukan (maksimum 500 aksara).' });
      }
      submission = { action: 'report', endTime, participants: participants.trim() };
    } else {
      if (typeof pdfBase64 !== 'string' || pdfBase64.length > 6_000_000) {
        return json(413, { error: 'Saiz PDF terlalu besar. Pilih gambar lebih kecil.' });
      }
      const pdf = Buffer.from(pdfBase64, 'base64');
      if (pdf.length < 100 || pdf.length > 4_400_000 || pdf.subarray(0, 5).toString() !== '%PDF-') {
        return json(400, { error: 'Fail PDF tidak sah atau terlalu besar.' });
      }
      submission = { action: 'upload', pdfBase64 };
    }

    const appScriptUrl = process.env.APPS_SCRIPT_URL;
    const sharedToken = process.env.APPS_SCRIPT_SHARED_TOKEN;
    if (!appScriptUrl || !sharedToken) {
      return json(503, { error: 'Pentadbir perlu melengkapkan tetapan Apps Script di Netlify.' });
    }

    const response = await fetch(appScriptUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...submission, token: sharedToken, warden: warden.trim(), date,
        time, place: place.trim(), notes: notes.trim()
      })
    });
    const uploaded = await readAppsScriptJson(response);
    if (!response.ok || !uploaded.ok || (reportOnly ? uploaded.reportSaved !== true : !uploaded.fileId)) {
      throw new Error(uploaded.error || 'Laporan tidak dapat disimpan.');
    }

    if (reportOnly) return json(200, { ok: true });

    return json(200, {
      ok: true,
      monthFolder: uploaded.monthFolder,
      driveLink: uploaded.driveLink || null
    });
  } catch (error) {
    console.error(error);
    return json(500, { error: error.message || 'Ralat pelayan semasa menyimpan OPR.' });
  }
};
