# OPR Mesyuarat — SMSTJ

An orange themed meeting OPR form for SMSTJ. The form collects meeting name, date, start and end time, venue, parties involved and summary. Four activity photos are required. The separate **CATATAN SETIAUSAHA AGUNG** area accepts any number of additional record photos; each is included in the PDF appendix. Three print-and-sign approval spaces are provided.

Select **Hantar Tanpa Jana OPR** next to **Jana PDF** to send the meeting details to the existing records spreadsheet without photos or a PDF. The end time, participants and summary appear in the existing Notes column. The Google Drive columns stay blank, so the report does not appear in the website's PDF archive.

## Deploy to the existing Netlify site

1. Upload the files in this package to the root of the connected GitHub repository.
2. Keep the existing Netlify build configuration and leave the Base directory blank.
3. In Netlify, keep `APPS_SCRIPT_URL` and `APPS_SCRIPT_SHARED_TOKEN` set for Functions.
4. Update the existing Apps Script web app deployment to a new version containing the matching `Code.gs`, keeping the same web app URL. This is required for **Hantar Tanpa Jana OPR** to work.
5. Open the site and try a sample meeting before using it for official records.

`Code.gs` stores the generated PDF and the meeting name, date, start time, place and summary in the existing records sheet fields. The full form details, end time, four mandatory photos, signatures and any added secretary-note photos are in the saved PDF. If the PDF exceeds the current 4.4 MB archive upload limit, it is still downloaded to the device but needs to be saved to Drive manually.

The four required images and optional secretary-note images accept JPG, PNG and WebP up to 12 MB each. Optional photos are laid out four per PDF appendix page.
