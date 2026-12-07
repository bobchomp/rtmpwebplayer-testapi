# Club TV test site

A pretend club TV website for testing the RTMP Web Player's **Signed Tokens**
mode. **For testing only, not for production:** anyone can "sign in" as any
member ID, and passes are "bought" for free with a click.

It does what a real club site would:

- keeps its own list of matches (here, in a cookie in each browser; **Add
  sample matches** adds three around now);
- on a match page, checks the member has a pass, signs a token for them and
  shows the player with it in an iframe;
- never calls the RTMP Web Player to make a token: it's made here, with the
  shared secret, in server code only (`lib/token.ts`).

Built for testing:

- **Setup** page: checks the three settings and runs a live check against the
  player (site reachable, channel in Signed Tokens mode, token accepted, this
  site on the allowed domains), and says what to fix.
- **Match page** side panel:
  - **Open as a second device** opens the match in a new tab, which takes
    over from this one (each page load counts as a device);
  - **Try a different token**: ends in 1 minute, already expired, wrong
    secret, lasts 13 hours, another channel, each with what to expect;
  - **This token**: what's in it, with a countdown to its expiry.

Built with Next.js 16.

## Set up the RTMP Web Player side (dev site)

1. On a test channel's page, switch **Your website** to **Signed Tokens**.
2. Open the **Signed Tokens** page in the header. Copy the channel's ID, and
   create a signing secret (shown once: copy it).
3. Under **Club site**, add the domain this test site runs on (for example
   `your-test-site.vercel.app`) and its link, then **Save**.

The player only appears on domains listed there, over https, so it won't show
on `http://localhost`. The rest of the site works locally.

## Run it

```
cp .env.example .env.local
```

Fill in `.env.local`:

```
RWP_PLAYER_BASE=https://dev.stream.rossmackenzie.co.uk
RWP_CHANNEL_ID=the-channel-id
RWP_TOKEN_SECRET=the-secret
```

```
npm install
```

```
npm run dev
```

Then open http://localhost:3000.

## See the player (deploy it)

Import this repository into Vercel (free plan), add the three variables above
under the project's **Settings → Environment Variables**, and deploy. Add the
`.vercel.app` address to the Signed Tokens page's **Club site** domains.

## What to try

- **A member with a pass:** sign in, add sample matches, buy a pass, open the
  match that's on now. The player shows the offline thumbnail until you go
  live, then goes live.
- **No pass:** another member without a pass gets "You need a pass".
- **One device at a time:** **Open as a second device** on the match page. The
  first tab stops and offers **Watch here instead**, which takes it back. Two
  browsers signed in as the same member work too.
- **A token running out:** **Ends in 1 minute**, then watch the countdown. The
  player stops about a minute after it reaches zero (it allows a minute for
  clocks being slightly out).
- **Broken tokens:** the other options under **Try a different token**.
- **A copied link:** open the player link (under **This token**) in a new tab
  or another site. It's refused.
