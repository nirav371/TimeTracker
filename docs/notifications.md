# Notifications: one-time setup

TimeTracker sends a few nudges to your phone and computer with Web Push, even when the app is closed: each routine at its start time, new habits at their time, a couple of "still open" digests, and the reminders you set on notes. Settings › Notifications explains what you'll get and sets the daily limit.

Push needs three things, set up once:

1. a **key pair** (VAPID), so push services know the messages come from your app
2. a **secret** for the dispatcher endpoint
3. a **schedule** that calls the dispatcher every 5 minutes

Without them the app works as before; Settings › Notifications says push isn't set up yet.

## 1. Keys and secret

Generate a key pair (once, on your computer):

```bash
npx web-push generate-vapid-keys
```

Make a long random secret for the dispatcher:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"
```

Add these environment variables in Vercel (Project → Settings → Environment Variables), then redeploy:

| Variable | Value |
|---|---|
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY` | the public key |
| `VAPID_PRIVATE_KEY` | the private key (never share it) |
| `VAPID_SUBJECT` | a contact address for push services, as `mailto:you@example.com` or your app's `https://` URL |
| `CRON_SECRET` | the random secret |

Changing the key pair later stops every device until it is turned on again in Settings › Notifications.

## 2. The schedule (Supabase cron)

The dispatcher is `POST /api/notifications/dispatch`. Each call works out what is due right now and sends it, so nothing needs to be queued. It must be called every few minutes; Vercel's free plan only runs cron jobs once a day, so the schedule lives in Supabase instead.

1. In Supabase, open **Database → Extensions** and enable **pg_cron** and **pg_net**.
2. In the **SQL editor**, store your app's address and the secret in Vault (fill in your values):

   ```sql
   select vault.create_secret('https://your-app.vercel.app', 'timetracker_url');
   select vault.create_secret('<CRON_SECRET>', 'timetracker_cron_secret');
   ```

3. Schedule the call every 5 minutes:

   ```sql
   select cron.schedule(
     'timetracker-nudges',
     '*/5 * * * *',
     $$
     select net.http_post(
       url := (select decrypted_secret from vault.decrypted_secrets where name = 'timetracker_url') || '/api/notifications/dispatch',
       headers := jsonb_build_object(
         'Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'timetracker_cron_secret')
       )
     );
     $$
   );
   ```

To stop it: `select cron.unschedule('timetracker-nudges');`. Recent runs are in `cron.job_run_details`, and the responses in `net._http_response`.

On a paid Vercel plan you can use Vercel Cron instead: it calls the same endpoint with `GET` and sends `Authorization: Bearer <CRON_SECRET>` by itself.

## 3. Turn it on for each device

Open Settings › Notifications on the device and tap **Send nudges to this device**. The browser asks first. Then **Send a test**.

- **iPhone and iPad:** push only works for an installed app. In Safari, tap Share → Add to Home Screen, open TimeTracker from the home screen, then turn notifications on there.
- **Android, Windows, Mac, Linux:** Chrome, Edge, Firefox and Safari all work, installed or in a tab.

## Check it

See what the dispatcher would send right now, without sending:

```bash
curl -X POST -H "Authorization: Bearer <CRON_SECRET>" "https://your-app.vercel.app/api/notifications/dispatch?dry=1"
```

Every notification sent, or held back by the daily limit, is recorded in the `notification_log` table. The Today widget **Nudges today** shows the day's plan and what became of each nudge.

## How it decides

The rules live in [`src/lib/nudges.ts`](../src/lib/nudges.ts) (pure, with tests):

- A routine is **one** nudge at its start time, and it covers the habits inside it. Each routine has a "Remind me when it starts" switch.
- A habit with a time is nudged at that time while it's new. With **Reminders that fade** on, it steps back into a digest once the habit is "getting easier" and stops once it's "nearly automatic".
- Up to three **digests** a day gather what's still open: habits, Top 3, inbox.
- Nudges due in the same run share one notification. A nudge more than 30 minutes late is skipped, and push services drop one not delivered within 30 minutes.
- The app's own nudges stop at your **daily limit**. Reminders you set on notes always arrive and never count toward it.
