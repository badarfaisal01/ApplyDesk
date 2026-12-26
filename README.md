# ApplyDesk

A Chrome extension that fills job applications from a locally saved résumé profile. Review suggested answers, attach your CV and submit on your own terms.

## Getting started

1. Clone or download this repository. Extract the ZIP if you downloaded it.
2. Open `chrome://extensions` and enable **Developer mode**.
3. Click **Load unpacked** and select the `extension` directory containing `manifest.json`. Keep this directory in place.
4. Pin ApplyDesk, open it and choose **Edit profile**. Enter your details and optionally add a PDF up to 5 MB. Click **Save profile**.
5. Open a job application and click ApplyDesk. Review the suggested matches, change or uncheck any field, then choose **Fill**. Attachments require a separate check each time.
6. Check the results, answer any remaining questions and submit through the portal yourself. Use **Rescan** for new fields.

## What it handles

ApplyDesk matches common contact, education, employment, skill and project fields. It supports up to three roles in reverse chronological order. It leaves existing answers in place. You enter your profile once. It does not extract answers from the PDF.

Some custom controls, third-party embedded forms and protected file inputs require manual entry. Open the application in its own tab if you cannot see the fields. Review work authorization, salary, consent and other personal questions yourself.

## Privacy

Your answers and optional PDF are stored in the current browser profile using `chrome.storage.local`. The extension uses `activeTab` and `scripting` to scan the page you invoke it on. It has no backend, analytics or permanent host permissions.

Only fill forms on sites you trust. The site can read filled answers and may upload a selected file immediately, even before you submit. To remove the saved PDF, use **Edit profile → Remove saved PDF**. To clear all extension data, remove the extension from Chrome.

## Local practice

From the repository root, run the following command with Python 3.

```sh
python -m http.server 9161 --bind 127.0.0.1 --directory practice
```

Open [the practice form](http://127.0.0.1:9161/) and try filling it. Check that existing answers and the manual review fields stay unchanged. The practice form has no submit action. Stop the server with Ctrl+C.

## Development

The extension uses Manifest V3, JavaScript, HTML and CSS. No build step is required. After editing files under `extension/`, reload ApplyDesk from `chrome://extensions`. Keep personal details and documents out of the repository.

Run the profile and field-matching tests with Node.js 20 or newer. No package installation is needed.

```sh
node --test tests/profile.test.cjs
```
