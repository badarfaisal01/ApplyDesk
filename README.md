# ApplyDesk

Fill job applications in Chrome using a profile saved on your device. Review the suggested answers, choose whether to attach your CV, and submit the application yourself.

**[Download ZIP](https://github.com/badarfaisal01/ApplyDesk/archive/refs/heads/main.zip)** · [Install in Chrome](#1-install-in-chrome) · [Set up your profile](#2-set-up-your-profile) · [Try the practice form](#try-the-practice-form)

<p align="center">
  <img src="docs/images/review.png" width="34%" alt="ApplyDesk preview with 20 fields selected and a dropdown for correcting each match">
  <img src="docs/images/practice.png" width="60%" alt="The practice form after filling Sam Taylor’s sample contact details and attaching a PDF">
</p>

*The screenshots use fictional applicant details on the included practice form.*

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

1. Enter your contact details, professional summary, skills and education. Leave optional answers blank to skip them.
2. Add up to three roles, starting with your most recent. Use month and year for dates. Leave the end date blank for an ongoing role.
3. To save a CV, choose a PDF up to **5 MB** under **Résumé attachment**. The PDF is a separate attachment. ApplyDesk does not extract answers from it.
4. Click **Save profile** at the bottom. Return to the application tab and reopen ApplyDesk to use your saved answers.

<p align="center">
  <img src="docs/images/profile.png" width="620" alt="Profile editor showing a saved sample PDF, contact fields and the Save profile button">
</p>

## 3. Fill an application

1. Open the application form on a trusted job portal. Click ApplyDesk and check the site name at the top of the popup.
2. Review the checked fields. Use a dropdown to correct a match or uncheck a field to skip it. ApplyDesk leaves existing answers in place.
3. If you want to share your PDF, check **Upload CV** and verify the filename. This option starts unchecked on each scan.
4. Click **Fill**. The number on the button shows how many fields you selected.
5. Review the form on the portal. Complete salary, work authorization, consent and any other unanswered questions yourself. On a new step, reopen ApplyDesk or click **Rescan**.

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
node --test tests/profile.test.cjs
```
