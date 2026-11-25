# The assistant

Ask about your day, or tell it what to change, typed or spoken: "move the report to tomorrow", "what's left today?", "log 40 minutes of reading for yesterday evening". It runs on Claude and uses the app's own commands, the same ones the buttons use.

- **Nothing changes until you confirm.** Each change appears as a card with a plain description; Confirm or Cancel it. Several at once get a "Confirm all".
- **Every change can be undone**, exactly, for 30 days: Undo on the card restores every row the change touched (see "How undo works" below). Sending a test notification or removing a device are the only exceptions; they reach outside the database.
- **Looking things up needs no confirmation.** It reads your tasks, today's plan, habits, routines, inbox and time summaries to find what you mean.

## Turn it on

1. Create an API key in the [Claude Console](https://platform.claude.com) (Settings → API keys). Set a monthly spend limit there too if you like.
2. Add it as `ANTHROPIC_API_KEY`:
   - locally in `.env.local`, then restart `npm run dev`;
   - for the live app in Vercel (Project → Settings → Environment Variables), then redeploy.
3. Open **Assistant** in the sidebar, or use the **Ask the assistant** box on Today.

The **Assistant** and **Voice input** switches are in Settings › Features.

## What it costs

It uses Claude Opus 5.5 ($4 per million input tokens, $20 per million output). Each request sends the app's tool list (about 16,000 tokens). That list is cached for five minutes, so after the first request it costs a twentieth as much. A typical question or change takes one to three requests: a few cents, or around ten cents when it's the first after a five-minute pause (the tool list is written to the cache again). Effort is set to `medium` in `src/features/assistant/engine.ts` (`MODEL` and `output_config`) if you want to tune it.

If a safety check declines a request, the API retries it on another model on its own (`fallbacks: "default"`), so you get an answer instead of an error.

## Privacy

Your messages, and whatever it looks up to answer them (task titles, notes, habits), are sent to Anthropic. Conversations are kept in your own database (`assistant_conversations`, `assistant_log`); "New conversation" starts fresh.

Voice input uses your browser's own speech recognition. Chrome and Edge send the audio to their speech service to turn it into text; Safari may do it on the device. TimeTracker never records audio. A spoken question gets a spoken answer; "Read replies aloud" does that for typed ones too.

## How undo works

A confirmed change runs in one database transaction tagged with the action's id. Triggers on the data tables note the state of every row it touches (`undo_log`), and `tt_undo(id)` puts each one back: rows it created are removed, and rows it changed or deleted are restored to how they were. Ordinary use of the app isn't recorded.

A new data table needs one line in the migration's trigger list to be covered (see the `do $$` block in `supabase/migrations/20261204000000_assistant.sql`); write the trigger in the new table's own migration.
