# Arjun on Google Play (founder, Dec 2026)

The Play Store app is the same website (coacharjun.in) inside a **Trusted Web
Activity (TWA)**: full screen, no browser bar, our Teer icon. One codebase —
every website deploy updates the app too.

**Payments stay on the website ("like Netflix").** Inside the Play app nothing
sells or points to a way to pay, so no Google Play fee applies.

## What the code does (built)

| Where | Website | Play app |
|---|---|---|
| Go Pro tags and buttons (Home, Coach, Train, Settings, tools) | shown | hidden |
| Lock messages ("Go Pro to …") | shown | say only what the free trial includes |
| `/pricing`, `/premium`, `/pro`, `/plans`, `/payment-success`, `/refund` | open | send the athlete Home |
| Website: "What's in Pro?" link, "Can I cancel?" question, Refund link | shown | hidden |
| Install-the-app pop-ups | shown | hidden (they already have the app) |

How the app knows it's the Play app (`client/src/utils/storeApp.js`): the app
opens **`/?src=play`**, or Android reports our package **`in.coacharjun.app`**.
It is remembered for that app session only (sessionStorage), so the athlete's
normal Chrome is never affected. Test it in any browser: open
`coacharjun.in/?src=play`.

## Founder steps

| # | Step | Notes |
|---|---|---|
| 1 | Create a **Google Play Console** developer account | $25 once. A personal account needs ID; an organization account needs a D-U-N-S number |
| 2 | Go to **pwabuilder.com**, enter `https://coacharjun.in`, choose **Android → Generate package** | Settings: **Package ID `in.coacharjun.app`** (must match the code), App name `Arjun`, **Start URL `/?src=play`**, Display `standalone`, status bar / splash color `#0D1026`. Keep the downloaded zip and its **signing key** file safe — losing it means you can't update the app |
| 3 | In Play Console: **Create app** → upload the `.aab` file from the zip to **Internal testing** first | |
| 4 | Send me the **SHA-256 fingerprint** from Play Console → *Setup → App signing* | I add `/.well-known/assetlinks.json` to the website. Without it the app shows a browser bar at the top |
| 5 | **Closed test: at least 12 testers for 14 days** | Required for new personal accounts before going public. Your pilot athletes are perfect testers (they need Android + a Gmail) |
| 6 | Fill in the store listing and forms (copy-ready texts, images and every form answer: `docs/PLAY-STORE-LISTING.md`) | Privacy policy `https://coacharjun.in/privacy` · Target age **13+** (not a children's app) · Data safety (account info, chats, app activity; encrypted; deletable) · Content rating questionnaire · Ads: none |
| 7 | **Account deletion link** (Play requires a web page to ask for deletion) | Done: `https://coacharjun.in/delete-account` — put this in Play Console's data-deletion field. Shows the in-app steps, and a form that emails a one-use link for people without the app |
| 8 | Apply for **Production** after the 14-day test | Google reviews it (a few days) |

## Rules to keep

- Never add a price, plan name with a price, "buy", "upgrade" button or a link to the website's payment pages to any screen without checking `isPlayApp()`.
- Google's payment rules for India have been changing; re-check the Play "Payments" policy before each big release.
