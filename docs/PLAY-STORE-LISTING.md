# Google Play — store listing pack and form answers

Made Dec 2026 for the founder, to copy into Play Console. Images live in
`docs/play-store/` and are made by `node client/scripts/play-store-assets.cjs`
(see the top of that file). Re-run it when the app screens change.

---

## 1. Main store listing (Play Console → Grow → Store presence → Main store listing)

**App name** (30 max)
```
Arjun: Mental Coach for Sport
```

**Short description** (80 max)
```
AI mental coach for young athletes. Stay calm, focused and confident in matches.
```

**Full description** (4,000 max)
```
Arjun is a mental coach in your pocket for young athletes in India.

Talent gets you selected. Your mind decides how you play when it matters. Arjun helps you handle nerves before a big match, stay focused under pressure and bounce back after mistakes, with short practices you can use in training and in the game.

TALK TO ARJUN, ANY TIME
Tell Arjun what is happening: shaking hands before the first over, a bad pass you can't forget, selection-trial nerves. Arjun listens, asks one clear question and gives you one small thing to try. Write in English or Hinglish.

YOUR OWN TRAINING PLAN
Answer a few questions about your sport and how pressure shows up for you. Arjun builds a step-by-step plan: learn a skill, practice it, use it in play, then reflect. Each chapter has three levels, from the basics to big-pressure moments.

TOOLS FOR EVERY MOMENT
• Pressure Reset: calm your body with slow breathing before big moments
• Mental Routines: build your own pre-match and between-points routines
• Mind Warm-up: a short mental rep before you play
• Self-Talk Cards: your own focus words for when it gets tough
• Mind Journal: reflect after training and matches, and see what helps

MIND CHALLENGE
Answer a few quick questions and play a short focus game to see your mind strengths: calm, focus, confidence, routines, bouncing back and picturing success. Take it again later to see how you have grown.

MATCH DAY READY
Add your next match. Arjun helps you prepare the day before and asks how it went afterwards, so every match teaches you something.

MADE FOR INDIAN ATHLETES
Cricket, football, badminton, hockey, kabaddi, tennis, athletics and more. Examples in your own sport, written the way you talk.

SAFE AND PRIVATE
• Arjun is a coaching app, not therapy or medical care. If you are going through something serious, Arjun shows you helplines straight away.
• Athletes under 18 need a parent or guardian to agree before coaching starts.
• We never sell your data or show ads. Delete your chats or your whole account any time.

Built by a sport and exercise psychology consultant who has worked with athletes for 7 years.
```

**Graphics**

| Field | File |
|---|---|
| App icon (512 × 512) | `docs/play-store/icon-512.png` |
| Feature graphic (1024 × 500) | `docs/play-store/feature-graphic.png` |
| Phone screenshots (1080 × 1920, upload in this order) | `docs/play-store/screenshot-1-coach.png` … `screenshot-6-challenge.png` |

Tablet screenshots are optional; skip them.

---

## 2. Store settings (Store presence → Store settings)

| Question | Answer |
|---|---|
| App or game | App |
| Category | Health & Fitness |
| Tags | Fitness, Sports, Wellness (pick what Play offers closest to these) |
| Email | An inbox the founder reads every day (shown publicly on the store) |
| Website | `https://coacharjun.in` |
| Phone | Leave empty |

---

## 3. App content forms (Policy → App content)

### Privacy policy
```
https://coacharjun.in/privacy
```

### Ads
**No**, the app does not contain ads.

### App access
**All or some functionality is restricted** → add instructions:

| Field | Answer |
|---|---|
| Name | Reviewer account |
| Username | the reviewer email (see below) |
| Password | its password |
| Any other information | `Sign in with the account above at the Sign in screen. Sign-up is invite-only during our pilot, so please use this account. It is an adult account with full access.` |

Before sending the app for review, make this account: apply on the website with a
spare email, accept it in the Founder Dashboard, sign up with an adult date of birth,
finish onboarding, and make sure it has pilot access. Never use a real athlete's account.

### Content rating (IARC questionnaire)
| Question | Answer |
|---|---|
| Category | All other app types (or "Reference, news or educational" if offered) |
| Violence, blood, fear | No |
| Sexual content, nudity | No |
| Bad language | No |
| Drugs, alcohol, tobacco | No |
| Gambling or simulated gambling | No |
| Users can talk to or share content with **other users** | No (athletes only talk to Arjun, the AI) |
| Shares the user's location | No |
| Lets users buy digital goods **in the app** | No (payments are on the website only) |
| AI chat / AI-generated content (if asked) | Yes, an AI coach writes replies, with safety checks |

Expected result: rated for everyone or teens. That is fine.

### Target audience and content
| Question | Answer |
|---|---|
| Target age groups | **13–15, 16–17, 18 and over** (do not tick anything under 13) |
| Could the app appeal to children by mistake? | No: it is for teen and adult athletes; under-13s are refused at sign-up |

### News app
No.

### Health apps declaration (if Play asks)
Tick the option closest to **stress management / relaxation / mental performance**.
Do **not** tick anything medical, disease, therapy or telehealth. Add, if there is a box:
```
Arjun is a sports mental-performance coaching app. It is not a medical device and does not diagnose or treat any condition. When a user mentions a crisis, it shows helplines (iCall, KIRAN, 112).
```

### Financial features, government app, COVID-19
None / No / No.

### Data safety
**Overview questions**

| Question | Answer |
|---|---|
| Does the app collect or share user data? | Yes |
| Is all data encrypted in transit? | Yes |
| Can users ask for their data to be deleted? | Yes |
| Delete-account link | `https://coacharjun.in/delete-account` |

**Data types** (all: Collected = Yes, Shared = No, Processed ephemerally = No)

"Shared = No" is correct because Google doesn't count service providers working for us
(AI replies, database hosting, email sending) as sharing.

| Play data type | What it is in Arjun | Required or optional | Purposes to tick |
|---|---|---|---|
| Personal info → Name | Athlete's name | Required | App functionality, Account management, Personalization |
| Personal info → Email address | Login email, guardian's email for under-18s | Required | App functionality, Account management, Developer communications |
| Personal info → User IDs | Account ID | Required | App functionality, Account management |
| Personal info → Other info | Date of birth (age check) | Required | App functionality, Account management |
| Health and fitness → Fitness info | Sport, role, level, training time, matches | Required | App functionality, Personalization |
| Health and fitness → Health info | How pressure feels (body, thoughts, feelings), stress levels in Pressure Reset | Optional | App functionality, Personalization |
| Messages → Other in-app messages | Chats with Arjun | Optional | App functionality, Personalization |
| App activity → App interactions | Practices done, training-plan steps, last active | Required | App functionality, Personalization, Analytics |
| App activity → Other user-generated content | Journal entries, routines, Self-Talk Cards | Optional | App functionality, Personalization |
| Device or other IDs | Push-notification ID (only if reminders are turned on) | Optional | App functionality |

Answer **No** for: location, financial info, contacts, photos and videos, audio, files,
calendar, web browsing, crash logs and diagnostics, other app performance data.

---

## 4. Before you submit: things to fix or decide

1. **Privacy policy needs a refresh.** Google compares it with the data safety form.
   Today it doesn't mention date of birth, guardian email, sport/onboarding answers,
   journal entries or the `/delete-account` page, and its delete path
   ("Settings → Account → Delete Account") is out of date.
2. **Invite-only sign-up.** People who find Arjun on Play can't sign up without an
   invite. That is fine for the closed test (invite the 12 testers first). Before the
   public release, either open sign-up (`PILOT_INVITE_ONLY=off`) or say "invite only" in
   the description.
3. **Reviewer account** (see App access) must work on the day you submit.
