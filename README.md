<div align="center">

<a href="https://streakwall.vercel.app/">streakwall.vercel.app</a> ·
<a href="https://streakwall.vercel.app/guide.html">Setup guide</a> ·
<a href="https://streakwall.vercel.app/vision">Vision board</a> ·
<a href="https://streakwall.vercel.app/quotes">Quote wallpapers</a> ·
<a href="#contribute-in-10-minutes">Contribute</a> ·
<a href="#privacy-and-security">Privacy and security</a> ·
<a href="#self-host">Self-host</a>

<br>

<img src="docs/social-preview.png" alt="Streakwall: your goal, on your lock screen" width="720">

</div>

# Streakwall

**Your goal, on your lock screen. Every day.**

Streakwall is a wallpaper that updates itself each morning. It draws a countdown, a streak grid and only the stats you choose, then your phone sets it as the lock screen. No account, no email, no ads. Works on iPhone (Shortcuts) and Android (MacroDroid or Tasker).

It is a small project: a few static pages, eight Node serverless functions on Vercel Hobby, and an SVG-to-PNG renderer.

> **Status: live.** The picture in this README is sample data only. Every wallpaper link is private to the person who made it.

## Contribute in 10 minutes

Anyone can help. Pick something small, fork the repo, make one change and open a pull request. Nothing is pushed straight to `main`.

1. Fork, then `git clone` your fork and run `npm ci`.
2. Make one small change. Run `node serve.js` and check the page and `/api/wallpaper?cfg=...` still render.
3. Open a pull request that says what you changed and why.

Good first changes: a new phone size, clearer guide wording, a new look, a new card.

## What works today

| Area | State |
| --- | --- |
| **Goal** | Countdown to a date, or a challenge of N days with a streak grid. The grid picks columns so the last row is never a lone dot. |
| **Looks** | Day grid, big countdown, ring, signboard and stride, with a green, red, blue, amber or violet accent. Any phone size, iPhone and Android presets. Optional filler (small quote or progress bar) for leftover space. |
| **Cards** | Daily rules, birthday, run goal, weekly plan, mileage, athlete stats (this or last week, this or last month, next week), nutrition, a list, weather, sun times, days since. Up to 6 per wallpaper. Progress reads as km left, percent or done of total. |
| **Stats** | Strava, WHOOP, Oura, COROS and Garmin, each off until you switch it on. No watch connected? Log run, ride and swim km by hand. |
| **Vision board** | Pick or type your lines, choose a shape per tile (small, wide, tall, big), and the board packs itself around them. Month, quarter, 6 month and year boards, four styles including Night blue. It lives in your browser and travels inside the wallpaper link. |
| **Quote wallpapers** | A quote of the day from a bank of sourced quotes, in four styles, with optional days-left lines. |
| **One link** | `/wallpaper.png` serves the streak, vision or quote wallpaper, or rotates a different one each day. |
| **Recovery** | A one-time recovery code and an optional secret word each issue a new edit link if you lose yours. |
| **Setup** | A step-by-step guide for iPhone Shortcuts and Android MacroDroid or Tasker. |

Weather data is free for non-commercial use only and needs attribution, which the card shows.

## How it works

1. **Make your link.** Pick a goal, a phone size and your cards on the home page. Tap save and you get two links: a private **wallpaper link** (a PNG) and a private **edit link**.
2. **Add it to your phone.** A daily automation downloads the wallpaper link and sets it as your lock screen.
3. **Forget it.** The image is drawn fresh on request, so the countdown and stats move on their own.

```mermaid
flowchart LR
  A["Home page builder"] -->|"save"| B[("Vercel Blob<br/>settings, encrypted keys")]
  C["Phone automation<br/>every morning"] -->|"GET /api/wallpaper?id="| D["Serverless renderer<br/>SVG to PNG"]
  B --> D
  D -->|"WHOOP, Strava, Oura,<br/>Open-Meteo"| E["Your stats"]
  D --> C
```

## iPhone setup

The full guide with pictures is at [streakwall.vercel.app/guide.html](https://streakwall.vercel.app/guide.html). The short version:

1. Open **Shortcuts**, tap **Automation**, then **+**, then **Time of Day**.
2. Set a time, choose **Daily**, and turn on **Run Immediately**.
3. Add the action **Get Contents of URL** and paste your wallpaper link.
4. Add **Set Wallpaper Photo**, pick **Lock Screen**, and use the result of the first action.
5. Open the action options and turn **Show Preview** and **Crop to Subject** off, or iOS crops the image and moves the cards.
6. Tap **Done**, run it once to test, and lock your phone.

Android works the same way with MacroDroid (recommended) or Tasker. Steps are in the guide.

## Privacy and security

- No account, no email, no ads, no tracking scripts.
- The server stores your settings, plus your Strava, WHOOP or Oura keys and tokens in AES-256-GCM encrypted form, only if you connect one. Integrations are off until you switch them on.
- Your **wallpaper link** only draws your wallpaper. Your **edit link** can change or delete it, so keep it private. The edit key lives in the part of the address after `#`, which browsers never send to the server, and the API takes it in a POST body, not in a URL.
- Delete and disconnect remove your record and the cached provider numbers too.
- OAuth state is sealed, expires after 15 minutes and only accepts known providers.
- Input is size-limited and malformed input is rejected.
- Response headers set a strict Content Security Policy, `nosniff`, frame protection and HSTS.
- API responses are `noindex`. Provider data is cached for one hour.

**Rate limiting** is best effort, in memory per instance (`lib/rate.js`). For a hard limit, add a Vercel Firewall rate-limit rule on `/api/save` and `/api/wallpaper?cfg=`.

Found a security problem? Please contact the repository owner privately instead of opening a public issue.

## Self-host

You need a recent Node.js (the Vercel default works) and a free Vercel account (Hobby plan).

```sh
git clone https://github.com/aakashkamdi/streakwall.git
cd streakwall
npm ci
node serve.js     # local dev, file store in /tmp
```

To deploy, import the repo in Vercel and set these environment variables:

| Variable | What it is |
| --- | --- |
| `ENC_KEY` | A long random string. It encrypts stored client ids, secrets and refresh tokens. Keep it. |
| `BLOB_READ_WRITE_TOKEN` | A Vercel Blob private store token (free tier). |
| `NASA_KEY` | Optional. Free key from api.nasa.gov for the Photo look's space pictures. Without it NASA's shared demo key is used, which is rate limited. |
| `UNSPLASH_KEY` | Optional. Free Access Key from unsplash.com/developers for the Photo look's themed photos. Without it the Unsplash themes fall back to a dark background. |
| `BASE_URL` | Optional. Set it if your origin is not the default. |

Strava, WHOOP and Oura use **your own** developer app keys, entered in the builder. Nothing is shared with anyone else. Strava allows one API app per athlete.

**Race card.** The Race calendar card reads `data/races.json`, a plain list you can edit. Add one entry per race with `name`, `date` (YYYY-MM-DD), `loc` and `dist`. The card shows the next race whose `loc` contains "Pune"; change the filter in `lib/races.js` for another city. Redeploy after editing.

## How it is put together

| Folder | What lives there |
| --- | --- |
| `public/` | The home page, the guide, fonts, sample images, `robots.txt` and `sitemap.xml`. |
| `api/` | Eight serverless functions: save, wallpaper, `w` (the one-link router), quote, connect, two OAuth callbacks, and `acct` (get, delete, disconnect, log, info, recover, setword). |
| `lib/` | Renderer (`render.js`), data fetchers, storage, crypto, rate limiting, weekly plan. |
| `data/` | `races.json`, the editable race list for the race card. |
| `fonts/` | Fonts used inside the wallpaper image. Licences included. |
| `vercel.json` | Headers, cache rules and function settings. |

## Credits

Weather, air quality and sun times by [Open-Meteo](https://open-meteo.com/). Fonts are open source under the SIL Open Font License.

Contributions are welcome. Please keep personal information, keys and tokens out of issues, pull requests and commits.
