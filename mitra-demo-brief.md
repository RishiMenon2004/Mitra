# Brief: build a WhatsApp-style demo of Mitra

I'm a design student presenting a concept to FlexiLoans, an Indian lender to small businesses. I need a **clickable demo that looks and feels like a WhatsApp chat** on a phone, so I can play example conversations live during the presentation. It's a prototype for a pitch, not a real WhatsApp client, and it doesn't connect to WhatsApp.

## What Mitra is

Mitra is an AI business companion that FlexiLoans clients chat with on WhatsApp. The users are small business owners (MSMEs) in Tier 3 and Tier 4 Indian towns: powerloom units, transporters, caterers, workshops, clinics, food units, wholesalers and tailors. Mitra uses their bank transactions (shared through the Account Aggregator), their GST filings and public data to help them spot cash crunches, explain costs, plan for seasons, flag deadlines, explain letters, and bring in a human relationship manager (RM) when needed. Mitra speaks the user's language. In the demo, all text is in English, with a label showing the language the user actually speaks.

Mitra's personality: a trusted friend who's good with numbers. It's warm, respectful (uses honorifics like ji and garu), sends one idea per message, uses real numbers and never pressures anyone.

## What to build

A **single self-contained HTML file** (HTML + CSS + vanilla JS, no build step, no external dependencies except a Google Font if needed) that works offline in a browser, full-screen on a projector.

### Layout
- **Left:** a phone frame (about 390×844) containing the chat screen.
- **Right (or below on narrow screens):** a slim presenter panel with:
  - A **scenario picker**: 8 cards, each showing the business, town and state, the language, and a "curveball" tag if the conversation has one.
  - The current scenario's **Flow** line (start → snag → resolution).
  - **Controls:** Next message, Previous, Play/Pause auto-play, Restart, and speed (1×, 1.5×, 2×).
  - A toggle to hide the panel, so only the phone shows.

### Chat screen (WhatsApp-style, not a pixel copy)
Use WhatsApp's familiar patterns, but with Mitra branding instead of WhatsApp's logo or name:
- **Header:** back arrow, round avatar (the letter "M" on a Mitra brand colour), the name **"Mitra · FlexiLoans"** with a small verified-style tick, and an "online" / "typing…" subtitle.
- **Chat background:** a soft beige with a subtle doodle-like pattern made in CSS or SVG (don't use the real WhatsApp wallpaper).
- **Incoming bubbles** (Mitra and the RM) are white and sit on the left. **Outgoing bubbles** (the user) are light green and sit on the right. Each bubble has a tail, a timestamp, and blue double ticks on outgoing messages.
- **Message types to support:**
  - `text`: supports *italic* for drafted messages the user can copy, shown inside a quoted box with a "Copy" chip.
  - `template`: an incoming message with a small grey "Template" label, sent when it's outside the 24-hour window.
  - `voice`: a voice-note bubble with a play button, waveform and duration. Tapping it shows the English transcript underneath.
  - `photo`: a placeholder image bubble (for example, a grey "Letter from GST office" card).
  - `buttons`: up to 3 quick-reply buttons under an incoming message. WhatsApp allows a maximum of 3.
  - `rm`: an incoming message from a human RM, shown in the same thread with the sender's name in bold on the first line (for example, "Priya, FlexiLoans RM"). There's no "joined the chat" banner, because the RM introduces themselves in the message.
  - `divider`: a centred grey pill marking time passing (for example, "Thursday evening", "Next month", "10:40 pm").
- **Typing indicator:** before each Mitra or RM message, show "typing…" in the header and three bouncing dots in a bubble for 0.6–1.5 seconds, scaled to message length.
- **Language label:** a small pill at the top of the chat saying, for example, "User speaks Tamil · shown in English".
- New messages animate in by sliding up and fading in, and the chat auto-scrolls.
- Include a bottom input bar with an emoji icon, a text field, an attach icon and a mic button. It's just for show unless live mode is on.

### Keyboard shortcuts (for presenting)
- `→` or `Space`: next message
- `←`: previous message
- `P`: play/pause
- `R`: restart
- `1`–`8`: jump to a scenario
- `H`: hide/show the presenter panel

### Optional: live mode
Add a toggle that lets me type as the user and have Mitra reply live through the Gemini API, using a system prompt I'll paste into a `MITRA_SYSTEM_PROMPT` constant and an API key field. Split Mitra's replies on blank lines into separate bubbles, so it sends one idea per message. If there's no key, hide the toggle.

## Data format

Put all scenarios in one `SCENARIOS` array at the top of the script so I can edit them easily:

```js
const SCENARIOS = [
  {
    id: 1,
    business: "Powerloom unit",
    place: "Erode, Tamil Nadu",
    language: "Tamil",
    user: "Senthil",
    curveball: null, // or a short string
    flow: "Mitra spots a wage gap before Saturday → finds a late buyer is the cause → drafts a friendly reminder → Resolved: the payment lands and wages are covered.",
    messages: [
      { from: "mitra", type: "template", text: "Vanakkam Senthil! Quick update from Mitra about this Saturday.", time: "10:02" },
      { from: "user", type: "text", text: "Tell me", time: "10:05" },
      { from: "mitra", type: "text", text: "Heads up: wages this Saturday will be around ₹68,000, and right now your account has about ₹41,000.", time: "10:05" },
      { from: "mitra", type: "text", text: "Murugan Textiles usually pays you by Thursday, but nothing's come in yet. That's most of the gap.", time: "10:05" },
      { from: "user", type: "text", text: "Yes, they are late this time", time: "10:06" },
      { from: "mitra", type: "text", text: "Happens! Want me to write a short reminder you can send them?", time: "10:06", buttons: ["Yes, write it", "Not now"] },
      { from: "user", type: "text", text: "Yes, but don't make it rude. Old customer", time: "10:07" },
      { from: "mitra", type: "text", text: "Don't worry, it'll be friendly. Here you go:", draft: "Vanakkam Murugan anna, hope business is good. Just a small reminder about the ₹52,000 for last week's fabric. If you can send it by Thursday, it'll help me with wages. Thank you, Senthil.", time: "10:07" },
      { from: "user", type: "text", text: "Super, sending", time: "10:08" },
      { from: "mitra", type: "text", text: "Done! I'll ping you the moment their payment lands.", time: "10:08" },
      { type: "divider", text: "Wednesday" },
      { from: "mitra", type: "template", text: "Good news, Senthil! The ₹52,000 from Murugan Textiles just came in. You're all set for Saturday.", time: "11:42" },
      { from: "user", type: "text", text: "Super. Thank you", time: "11:50" },
      { from: "mitra", type: "text", text: "Anytime! Whenever a Saturday looks tight, I'll flag it a few days early, like this.", time: "11:50" }
    ]
  }
  // Scenarios 2–8: I'll paste the transcripts below. Convert them into this same format.
];
```

Other fields to support:
- `{ from: "user", type: "voice", duration: "0:12", transcript: "..." }`
- `{ from: "mitra", type: "voice", duration: "0:09", transcript: "..." }`
- `{ from: "user", type: "photo", caption: "Letter from GST office" }`
- `{ from: "rm", name: "Priya, FlexiLoans RM", type: "text", text: "..." }`

Conversion rules for the transcripts I paste:
- Lines starting with **Mitra** become `from: "mitra"`, and "(template)" becomes `type: "template"`.
- A user's line becomes `from: "user"`.
- "(voice note)" becomes `type: "voice"`, with the line as the transcript.
- An RM line becomes `from: "rm"`.
- An italic line on its own becomes a `divider`.
- `[sends a photo]` becomes `type: "photo"`.
- Text in quotes that Mitra drafts goes into `draft`.
- Make up plausible timestamps that fit the dividers.
- Only add `buttons` where Mitra asks a yes/no question, with a maximum of 3.

## Visual style
- Clean and modern, presentation-ready, and legible from the back of a room. Body text is about 15px inside the phone.
- Mitra's brand colour is a warm teal or deep green, distinct from WhatsApp's green. Use the font Outfit for the presenter panel and the system font inside the phone.
- The page background is dark neutral, so the phone stands out on a projector.
- It should look like a real messaging app, but carry Mitra branding only. Don't use the WhatsApp logo or name anywhere in the UI.

## Deliverable
One `index.html` file that I can open by double-clicking it. Put all data at the top and keep the code commented so I can tweak the text and timing.

---

## Transcripts to convert
*(Paste the 8 conversations from the "Mitra — Example Conversations" doc here.)*
