# ApplyDesk

Import a PDF résumé locally, review suggested answers and fill job applications in Chrome. Tailor individual answers for each employer, undo a fill, and submit the application yourself.

**[Download ZIP](https://github.com/badarfaisal01/ApplyDesk/archive/refs/heads/main.zip)** · [Install in Chrome](#1-install-in-chrome) · [Set up your profile](#2-set-up-your-profile) · [Try the practice form](#try-the-practice-form)

<p align="center">
  <img src="docs/images/review.png" width="34%" alt="ApplyDesk preview with 20 fields selected and a dropdown for correcting each match">
  <img src="docs/images/practice.png" width="60%" alt="The practice form after filling Sam Taylor’s sample contact details and attaching a PDF">
</p>

*The screenshots use fictional applicant details on the included practice form.*

**Updating an existing installation?** Keep the same folder path. Pull the latest changes or replace the contents of your existing `extension` directory with the new version. Go to `chrome://extensions`, click the reload icon on ApplyDesk, then refresh any open job portals. Removing the extension deletes the saved profile.

## 1. Install in Chrome

You need desktop Chrome. No build step, account or API key is required.

1. [Download ApplyDesk](https://github.com/badarfaisal01/ApplyDesk/archive/refs/heads/main.zip) and extract the ZIP to a folder you plan to keep. On Windows, right-click the ZIP and choose **Extract All**.
2. Copy `chrome://extensions` into Chrome’s address bar and press **Enter**.
3. Switch on **Developer mode** in the top right. Click **Load unpacked** on the left.

![Chrome Extensions page with Developer mode enabled and Load unpacked visible](docs/images/chrome-setup.png)

4. Open the extracted `ApplyDesk-main` folder, select the **`extension`** subfolder, and click **Select Folder**. This is the folder that contains [manifest.json](extension/manifest.json).
5. Confirm that **ApplyDesk** appears on the Extensions page and is enabled. Click the puzzle-piece icon in Chrome’s toolbar, then the pin next to **ApplyDesk**.

```text
ApplyDesk-main/
├── extension/          ← Select this folder in Chrome
│   ├── manifest.json
│   └── …
├── practice/
├── docs/
└── README.md
```

Keep the extracted folder in place. Chrome loads the extension directly from it. For more help, see [Chrome’s guide to loading and pinning an extension](https://developer.chrome.com/docs/extensions/get-started/tutorial/hello-world#load-unpacked).

## 2. Set up your profile

Click the ApplyDesk icon in the toolbar, then **Edit profile**. The first time you open ApplyDesk, the profile is empty.

<img src="docs/images/first-run.png" width="405" alt="First-run popup with Edit profile in the upper right">

1. Choose a PDF up to **5 MB** and click **Import from PDF**, or enter your details manually. You can also import from a PDF you already saved.
2. Check the suggestions and select **Use selected**. Existing answers are unchecked by default. Selecting an unchecked replacement explicitly replaces that answer in the editor.
3. Review contact details, school, dates and up to three roles, starting with your most recent. Leave the end date blank for an ongoing role. The section links jump to each part of the profile.
4. Click **Save profile** to store the answers and any chosen PDF. Saving a PDF makes it available as an optional attachment. Use **Remove saved PDF** to keep only the answers. Return to the application tab and reopen ApplyDesk.

The reader checks up to six pages of selectable text. Standard English headings and date ranges such as `Jan 2024 – May 2025` work best. Scanned images, complex columns and password-protected files may need manual entry. Always check the suggested values.

<p align="center">
  <img src="docs/images/import.png" width="48%" alt="Choose the résumé suggestions to copy into your profile">
  <img src="docs/images/profile.png" width="48%" alt="Profile sections and local PDF import controls">
</p>

## 3. Fill an application

1. Open the application form on a trusted job portal. Click ApplyDesk and check the site name at the top of the popup.
2. Search by field label or answer. **Select matches**, **Clear selection** and **Fill** apply to the visible rows. Clear the search to see all fields again. Select matches always leaves CV attachments unchecked.
3. Choose a different profile field from the dropdown, or click **Edit** to tailor a text answer for this application only. **Reset** restores the saved answer. Closing the popup or rescanning discards unsaved one-time edits.
4. If you want to share your PDF, check **Upload CV** and verify the filename. This option starts unchecked on each scan.
5. Click **Fill**. The number on the button shows how many fields you selected.
6. Review the form on the portal. Complete salary, work authorization, consent and any other unanswered questions yourself. On a new step, reopen ApplyDesk or click **Rescan**.

**Undo fill** restores unchanged text fields and dropdowns from the last fill on the same page. You can reopen the popup to undo. It skips fields you edited, replaced controls and file attachments. Navigating or refreshing can clear this option. Undo cannot retract data the website already received.

> [!IMPORTANT]
> Some portals save answers or upload a PDF as soon as a field changes. Only select information you are ready to share. ApplyDesk never clicks **Next** or **Submit**.

<details>
<summary>See the optional CV attachment and questions left for manual review</summary>

After filling the other fields, you can rescan and select just the CV. In this example the applicant left the unrelated question unchecked.

<img src="docs/images/attach.png" width="405" alt="Upload CV selected by itself and the Complete on the portal list expanded">

</details>

## Try the practice form

The included form stays on your computer and has no submit action. Python 3 is only needed for this optional exercise.

1. Open a terminal in the extracted folder that contains `practice` and `extension`.
2. Start the local server using the command for your system.

**Windows PowerShell**

```powershell
py -m http.server 9161 --bind 127.0.0.1 --directory practice
```

**macOS or Linux**

```sh
python3 -m http.server 9161 --bind 127.0.0.1 --directory practice
```

3. Open [the local practice form](http://127.0.0.1:9161/) in Chrome. Use ApplyDesk to fill a few fields.
4. Check that the prefilled city in **Manual review** still says **Do not overwrite** and the consent box stays unchecked. Refresh to try again.
5. Press **Ctrl+C** in the terminal to stop the server.

## Troubleshooting

| What you see | What to do |
| --- | --- |
| Chrome cannot find the manifest | Extract the ZIP and select the inner `extension` folder. Check that `manifest.json` is directly inside it. |
| ApplyDesk is missing from the toolbar | Open Chrome’s puzzle-piece menu and pin ApplyDesk. Check that it is enabled at `chrome://extensions`. |
| The popup shows **Fill 0 fields** | Save your profile, open a page with empty application fields, then reopen ApplyDesk. |
| A field is missing or skipped | Wait for the form to finish loading and click **Rescan**. Open embedded applications in their own tab when possible. Some custom controls require manual input. |
| The CV did not attach | Check the saved filename in **Edit profile** and tick the attachment on this scan. If the portal blocks it, use the portal’s upload control. |
| The practice page will not open | Keep the server running in the folder containing `practice`. If `py` is unavailable on Windows, try `python` with the same arguments. |

## Privacy and removal

ApplyDesk stores your profile and optional PDF in the current Chrome profile using `chrome.storage.local`. It uses `activeTab` and `scripting` when you open it on a page. There is no backend, analytics service or permanent host permission.

Use **Edit profile → Remove saved PDF** to delete the saved attachment. To clear all extension data, go to `chrome://extensions`, find ApplyDesk and click **Remove**. Removing local data does not withdraw information already shared with an employer.

## Development

ApplyDesk uses Manifest V3, JavaScript, HTML and CSS. After editing files in `extension/`, click the reload icon on the ApplyDesk card at `chrome://extensions`, then refresh the application page. Keep personal documents and answers out of the repository.

Run the profile and matching tests from the repository root with Node.js 20 or newer. No package installation is needed.

```sh
node --test tests/profile.test.cjs tests/import.test.cjs
```


### Local PDF reader

ApplyDesk loads the bundled [PDF.js distribution](https://www.npmjs.com/package/pdfjs-dist/v/6.5.438) only when you request import. The extension uses the unmodified `build/pdf.min.mjs` and `build/pdf.worker.min.mjs` from `pdfjs-dist@6.5.438`, distributed under [Apache 2.0](extension/vendor/pdfjs/LICENSE). No remote script or document service is required.
