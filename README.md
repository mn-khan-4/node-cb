# nodecb

A lightweight, embeddable AI chatbot widget built with **Node.js + Express** and powered by **OpenRouter**. Drop a single `<script>` tag into any website to add a fully functional chat bubble — no build tools required.

---

## Features

- Single `<script>` tag integration
- Dark automotive-themed UI (cyan accent, dark glass aesthetic)
- Powered by OpenRouter — works with 200+ models
- Low-cost default model (`mistral-7b-instruct:free`)
- Fully configurable via `.env` and HTML `data-` attributes
- Conversation history per session (auto-capped at 20 turns)
- Auto-resize textarea, typing indicator, timestamps
- CORS-enabled — host the server separately from your frontend
- Zero frontend dependencies

---

## Project Structure

```
nodecb/
├── server.js            Express entry point
├── routes/
│   └── chat.js          POST /api/chat — OpenRouter proxy
├── public/
│   ├── widget.js        The embeddable widget script
│   └── index.html       Demo/preview page
├── .env                 Your secrets and config (git-ignored)
├── .env.example         Template for .env
├── package.json
└── README.md
```

---

## Quick Start

### 1. Clone and install

```bash
git clone https://github.com/YOUR_USERNAME/nodecb.git
cd nodecb
npm install
```

### 2. Configure environment

```bash
cp .env.example .env
```

Open `.env` and fill in:

```env
OPENROUTER_API_KEY=your_key_here       # from https://openrouter.ai/keys
SYSTEM_PROMPT=You are a helpful assistant for AutoZone Car Rental...
OPENROUTER_MODEL=mistralai/mistral-7b-instruct:free
SITE_URL=http://localhost:5000
SITE_NAME=AutoZone Car Rental
PORT=3500
```

### 3. Run

```bash
npm start
# or for development with auto-reload:
npm run dev
```

Visit `http://localhost:3500` to see the demo page with the widget active.

---

## Embedding in Your Website

Add this single line just before `</body>` in any HTML page:

```html
<script
  src="http://YOUR_SERVER:3500/widget.js"
  data-server="http://YOUR_SERVER:3500"
  data-title="Chat with us"
  data-greeting="Hi! How can I help you today?"
  data-accent="#00d4d4"
  data-position="right"
></script>
```

### data-* Attributes

| Attribute       | Default                          | Description                         |
|-----------------|----------------------------------|-------------------------------------|
| `data-server`   | auto-detected from script src    | Base URL of your nodecb server      |
| `data-title`    | `"Chat with us"`                 | Title shown in the chat header      |
| `data-greeting` | `"Hi! How can I help you today?"` | First message the bot sends        |
| `data-accent`   | `"#00d4d4"`                      | Accent color (hex)                  |
| `data-position` | `"right"`                        | `"right"` or `"left"`              |

---

## Where to Set the System Prompt

The system prompt controls your bot's **persona, knowledge, tone, and restrictions**.

### Option A — `.env` file (recommended)

```env
SYSTEM_PROMPT=You are a helpful assistant for AutoZone Car Rental. \
Help customers with bookings, vehicle availability, and pricing. \
Be friendly, concise, and professional. Never discuss competitors.
```

### Option B — Hardcode in `routes/chat.js`

Open `routes/chat.js` and find this comment block:

```js
// ── SYSTEM PROMPT ─────────────────────────────────────────────────────
// To change the bot's behaviour, edit SYSTEM_PROMPT in your .env file.
// You can also hardcode it here if you prefer:
//   const systemPrompt = "You are a helpful assistant for...";
// ─────────────────────────────────────────────────────────────────────
const systemPrompt = process.env.SYSTEM_PROMPT || "You are a helpful assistant.";
```

Replace the last line with your own string:

```js
const systemPrompt = `
  You are AutoZone's virtual assistant. You know all available vehicles,
  pricing plans, and booking policies. When a user asks about a car, always
  mention fuel type and daily rate. Respond in English only.
`;
```

---

## Choosing a Model

Edit `OPENROUTER_MODEL` in `.env`. Low-cost options:

| Model                                | Cost       | Notes                         |
|--------------------------------------|------------|-------------------------------|
| `mistralai/mistral-7b-instruct:free` | Free       | Default — fast, good quality  |
| `google/gemma-2-9b-it:free`          | Free       | Google's Gemma 2              |
| `meta-llama/llama-3-8b-instruct:free`| Free       | Meta Llama 3                  |
| `openai/gpt-4o-mini`                 | ~$0.15/1M  | Best quality/cost ratio       |

Browse all models at [openrouter.ai/models](https://openrouter.ai/models).

---

## API Reference

### `POST /api/chat`

Request body:

```json
{
  "messages": [
    { "role": "user", "content": "What cars do you have?" }
  ]
}
```

Response:

```json
{
  "reply": "We currently have sedans, SUVs, and luxury vehicles available..."
}
```

The widget handles history automatically. If calling the API directly, include the full conversation as an array of `{role, content}` objects.

---

## Production Deployment

1. Deploy to any Node.js host (Railway, Render, VPS, etc.)
2. Set all env vars on your hosting platform — **do not commit `.env`**
3. Update `SITE_URL` to your live domain
4. Update the `data-server` attribute on your `<script>` tag to point to your live server
5. Add HTTPS in front of the server (nginx/Caddy reverse proxy or platform SSL)

---

## CORS

The server allows all origins by default (`cors()`). For production, restrict to your domain by editing `server.js`:

```js
app.use(cors({ origin: "https://yourdomain.com" }));
```

---

## License

MIT
