# Club TV test site

A pretend club TV website for testing the RTMP Web Player's club TV API
(API mode). **For testing only, not for production:** anyone can "sign in"
as any member ID, and passes are "bought" for free with a click.

It does what a real club site would:

- lists the matches and creates new ones through the API;
- on a match page, checks the member has a pass, asks the API for a pass for
  them, and shows its player in an iframe;
- has a **Stop watching on other devices** button;
- shows the member's player link, so you can check it's refused elsewhere.

Built with Next.js 16. The API key is only used in server code (`lib/rwp.ts`).

## Set up the RTMP Web Player side (dev site)

1. On a test channel's page, switch **Your website** to **API**.
2. Open the **API** page, create a key and copy it.
3. Under **Club site**, add the domain this test site runs on (for example
   `your-test-site.vercel.app`) and its link, then **Save**.

The player only appears on domains listed there, over https, so it won't show
on `http://localhost`. The rest of the site works locally: sign-in, matches,
passes and the stop button.

## Run it

```
cp .env.example .env.local
```

Put the API base and key in `.env.local`:

```
RWP_API_BASE=https://dev.stream.rossmackenzie.co.uk/api/v1
RWP_API_KEY=rwp_...
```

```
npm install
```

```
npm run dev
```

Then open http://localhost:3000.

## See the player (deploy it)

The quickest way to get an https address is Vercel's free plan: import this
repository, add `RWP_API_BASE` and `RWP_API_KEY` under the project's
**Settings → Environment Variables**, and deploy. Add the `.vercel.app`
address to the API page's **Club site** domains.

## What to try

- **A member with a pass:** sign in, buy a pass, open the match, go live.
- **No pass:** another member without a pass gets "You need a pass".
- **One device:** sign in with the same member ID in a second browser and
  open the same match. It's refused. **Stop watching on other devices**, then
  reload, lets the second one in.
- **A copied link:** open the player link (under "Testing") in a new tab or
  another site. It's refused with the club's message.
- **The wrong time:** a match more than 2 hours away refuses the pass with the
  time it starts working.
