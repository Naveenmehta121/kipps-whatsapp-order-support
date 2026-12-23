# Kipps Flowers: Autonomous WhatsApp Order-Support Workflow for Indian D2C Sellers

> Kipps.AI Developer Hackathon Season 2 · **Customer Support track**
> Team: Naveen Kumar · Khusi Kumari (Sharda University, B.Tech CSE)

![Architecture](docs/architecture.png)

## 1. The problem

Small Indian D2C brands (flowers, gifting, apparel, beauty) get almost all customer support on WhatsApp:
*"Where is my order?"*, *"Can I change the delivery address?"*, *"My bouquet arrived damaged"*.
Founders answer these by hand, late at night, in a mix of English, Hindi and Hinglish.
Angry customers (damaged item, refund) wait in the same queue as simple tracking questions,
nobody keeps a record of the tickets, and nobody checks back whether the problem was solved.

## 2. What we built

A WhatsApp agent for a demo D2C flower brand, **Kipps Flowers**, that:

1. **SAVES** every customer's order ID and intent (tracking / change / issue) on their Kipps **Contact** record.
2. **ACTS** on complaints: logs each ticket to a Google Sheet through an **n8n webhook**, detects angry or damaged-item
   messages (English, Hindi and Hinglish keywords), tags the contact `escalated`, marks the ticket urgent in the sheet
   and tells the customer the team will reply. The AI agent keeps helping, so the chat never goes silent.
3. **FOLLOWS UP** automatically: after a short delay it asks *"Was your issue resolved?"* and saves the answer
   to the contact and the ticket sheet.
4. Replies in the customer's own language: **English, Hindi or Hinglish**.

## 3. How the flow works

```
Customer (WhatsApp) → Conversation Start → welcome text → main menu (List)
 │
 ├─ Track My Delivery → "Online or store?" buttons → Text Input order_id
 │        → [SAVE] Update Contact (order_id, intent=tracking) → Jump to AI "Track my delivery"
 ├─ Change My Order  → Text Input order_id → [SAVE] Update Contact (intent=change) → Jump to AI "change order"
 ├─ Flower & Plant Care / Delivery Information / Visit Our Store
 │        → [SAVE] Update Contact (intent=care / faq / store) → matching Jump to AI agent
 │
 └─ Report an issue (new path)
          → Text "Sorry to hear that"
          → Text Input order_id → Text Input problem
          → [SAVE] Update Contact (order_id, intent=issue, issue_text)
          → [ACTION] API / Webhook POST n8n /kipps-ticket
                n8n: makes a ticket ID, checks EN / HI / Hinglish keywords, appends a Google Sheet row,
                returns {ticket_id, escalate}
          → Condition: problem contains damaged / broken / refund / angry,
            or escalate = yes (catches "toota", "paisa wapas", "टूट" ...)
              ├─ match → Tag Contact "escalated" → Text "your issue is marked urgent, our team will reply"
              │          → Jump to AI "Report an Issue" (the urgent row in the Sheet alerts the owner)
              └─ no match → Text "your ticket is logged"
                   → [FOLLOW-UP] Delay 2 min → Text Input "Was your issue resolved?"
                   → Update Contact (followup_answer) → API / Webhook POST n8n /kipps-followup
                     (updates the same Sheet row) → Jump to AI "Report an Issue"
```

### The three automated steps (rule check)

| Rule | Where it happens |
|---|---|
| **SAVE** | *Update Contact* before every *Jump to AI*: `order_id`, `intent` (tracking, change, issue, care, faq, store) |
| **ACTION** | *API / Webhook* → n8n `POST /kipps-ticket` → Google Sheet row; keyword *Conditions* → *Tag Contact* `escalated` + urgent message, AI agent keeps helping |
| **FOLLOW-UP** | *Delay / Nudge* (2 min for the demo) → "Was your issue resolved?" → answer saved to the Contact and sent to n8n `POST /kipps-followup` |
| Kipps Contacts (CMS) | order ID, intent, problem, `escalated` tag, follow-up answer per WhatsApp number |
| WhatsApp agent | Flow agent "Kipps Flowers" + 6 WhatsApp AI agents |
| Runs via API / n8n | Two *API / Webhook* nodes calling n8n webhooks |

## 4. Kipps.AI features used

| Feature | How we used it |
|---|---|
| WhatsApp **Flow Agent** (Flow Builder) | The whole support journey: menu, inputs, logic, hand-off |
| **Text Input** nodes | Collect `order_id` and `problem` on the "Report an Issue" path |
| **Contacts** (CMS) | Saved order ID, intent, follow-up answer; `escalated` tag |
| **Tag Contact** node | Adds `escalated` to angry / damaged-item customers |
| **Condition** nodes | Keyword checks on `problem` (damaged, broken, refund, angry) plus `escalate` returned by n8n |
| **API / Webhook** node | `POST` to n8n, response mapped to `{{ticket_id}}` and `{{escalate}}` |
| **Delay / Nudge** node | 2-minute wait before the follow-up (demo value) |
| **Text Input** (follow-up) | Asks "Was your issue resolved?" after the delay and stores the answer |
| **Jump to AI** node | Hands normal questions to the six WhatsApp AI agents |
| WhatsApp **AI agents** | Track my delivery, change order, Report an Issue, Delivery FAQs, Flower & plant care, Visit Our Store; prompts updated to reply in EN / HI / Hinglish |
| **Test WhatsApp Agent** | Opens WhatsApp to test the agent from a real phone |
| **WhatsApp Settings** | *End Conversation After Inactivity* set to 5 min so each test starts fresh |
| **Inbox** | The owner can read any chat and reply by hand when needed |

### Endpoints

| Endpoint | Method | Called by | Body |
|---|---|---|---|
| `https://<your-n8n>/webhook/kipps-ticket` | POST | Kipps API / Webhook node | `{ "name", "phone", "intent", "order_id", "problem" }` → returns `{ "ticket_id", "escalate", "status" }` |
| `https://<your-n8n>/webhook/kipps-followup` | POST | Kipps API / Webhook node after the follow-up | `{ "ticket_id", "resolved" }` → updates the sheet row |

Kipps developer API (for reference): base URL `https://backend.kipps.ai`, header `Authorization: Api-Key <key>`
(never commit the key).

## 5. Setup (reproduce it in ~20 minutes)

1. **Kipps:** create a WhatsApp agent from the *Customer Support for Ecommerce* template. This gives the flow agent
   "Kipps Flowers" and the six AI agents.
2. **Google Sheet:** create a sheet with this header row:
   `ticket_id, created_at, customer_name, whatsapp, intent, order_id, problem, escalate, matched_keywords, status, resolved, resolved_reply, followup_at`
3. **n8n:** import [`n8n/ticket-logger.workflow.json`](n8n/ticket-logger.workflow.json), connect your Google Sheets
   credential in the two Sheets nodes, point them at your sheet (replace `YOUR_GOOGLE_SHEET_ID`) and pick the tab by
   name, then **activate** the workflow. Copy the two
   production webhook URLs.
4. **Flow Builder** (Kipps Flowers → Flow Builder):
   - before each *Jump to AI* node, save `order_id` and `intent` to the contact;
   - on "Report an Issue": *Text Input* `order_id`, *Text Input* `problem`, *API / Webhook* (POST, the
     `/kipps-ticket` URL, body params `name={{name}}`, `phone`, `intent=issue`, `order_id={{order_id}}`,
     `problem={{problem}}`; save response `ticket_id`, `escalate`);
   - *Condition* nodes: `problem` contains `damaged`, `broken`, `refund`, `angry`, and `escalate` equals `yes`;
     any true → *Tag Contact* `escalated` → *Text* "your issue is marked urgent" → *Jump to AI* "Report an Issue".
     We do **not** use *Human Handoff*: it switches the contact to manual mode, and the bot then stays silent for
     that customer until someone disables manual reply in the Inbox;
   - all false → *Text* "your ticket is logged" → *Delay / Nudge* 2 min → *Text Input*
     "Was your issue resolved?" (`resolved`) → *Update Contact* → *API / Webhook* `/kipps-followup` → *Jump to AI*.
   - In **WhatsApp Settings**, set *End Conversation After Inactivity* (we use 5 minutes). If it is left
     empty, a chat that stops halfway never ends and the bot stops answering that number.
5. **AI agents:** add to every agent's prompt:
   `Reply in the customer's language: English, Hindi or Hinglish.`
6. **Save** and use **Test WhatsApp Agent** with the test script in [`docs/test-cases.md`](docs/test-cases.md).

## 6. Hindi / Hinglish support

- Every AI agent replies in the language the customer writes in.
- The n8n classifier first cleans the text (lowercase, no punctuation or emoji, stretched letters like
  "tooooota" shortened) and then checks four kinds of urgent problem in English, Hinglish and Hindi:
  - **damaged:** broken, toota / tut gya / tuta, phat gaya, kharab / khrab, murjha gaye, sad gaye, gila, टूट गया, खराब, मुरझा, गीला
  - **wrong item:** wrong item, galat, dusra, गलत, दूसरा
  - **refund:** refund, return, paise wapas, vapas chahiye, पैसे वापस, रिफंड
  - **angry:** worst, fraud, gussa, dhokha, ghatiya, गुस्सा, धोखा, शिकायत
- Late delivery or "kab aayega" questions are not escalated: they get a ticket and the follow-up.
- The follow-up accepts `yes / haan / ji / हाँ`.
- Tested on 36 real phrasings (English, Hinglish, Devanagari) classified correctly, including "Mera order tut gya".

## 7. Screenshots

| | |
|---|---|
| Real WhatsApp test: Hinglish damaged-item complaint ("Mera order tuta hua h") | ![WhatsApp test](docs/screenshots/whatsapp-escalated.jpg) |
| Kipps Inbox: the same chat, contact tagged `escalated` (taken before we removed Human Handoff, so it still shows MANUAL) | ![Inbox](docs/screenshots/inbox-escalated.jpg) |
| Kipps Flow Builder: the whole flow (template + our SAVE, ACTION and FOLLOW-UP steps) | ![Flow overview](docs/screenshots/flow_overview.jpg) |
| SAVE: *Update Contact* saves `order_id` and `intent` before each *Jump to AI* | ![SAVE step](docs/screenshots/flow_save.jpg) |
| ACTION and FOLLOW-UP: the "Report an issue" path with the n8n call, conditions, escalation and follow-up | ![Report path](docs/screenshots/flow_report.jpg) |
| n8n: ticket logger workflow (two webhooks) | ![n8n workflow](docs/screenshots/n8n_workflow.jpg) |
| Google Sheet: one row per ticket (rows named TEST are our own test calls) | ![Ticket sheet](docs/screenshots/sheet.jpg) |

## 8. What came from the template vs what we built

**From Kipps' "Customer Support for Ecommerce" template (not our work):**
- the flow agent "Kipps Flowers" with its start menu and the default *Jump to AI* routes;
- the six WhatsApp AI agents and their base prompts (change order, Report an Issue, Track my delivery,
  Delivery FAQs, Flower & plant care, Visit Our Store);
- default *Human Handoff* nodes on the sales enquiry paths (we removed it from our escalation path).

**Built by us this week (13–20 Dec 2026):**
- SAVE: contact updates with `order_id` and `intent` before each *Jump to AI*;
- the "Report an Issue" escalation path: two *Text Input* nodes, *API / Webhook* to n8n, five *Condition* nodes,
  *Tag Contact* `escalated`, an urgent message, and a hand-back to the AI agent;
- FOLLOW-UP: *Delay*, the "Was your issue resolved?" question, saving the reply to the contact and the sheet;
- SAVE nodes on the Track, Change, Care, FAQ and Store paths;
- the n8n workflow (two webhooks, ticket IDs, multilingual keyword check, Google Sheets log and update);
- the Hindi / Hinglish instruction in every AI agent prompt;
- the architecture diagram, test cases, demo video and this documentation.

## 9. Troubleshooting

- **Bot does not answer at all:** in Inbox, open the gear next to *Conversations* and make sure automatic replies
  are on for your number. A chat in *Manual* mode gets no bot replies.
- **Bot stops halfway:** a chat left waiting at a *Text Input* stays open until *End Conversation After
  Inactivity* passes. Set it in WhatsApp Settings, and only tap options on the newest menu.
- **Bot stops answering one customer:** a *Human Handoff* node puts that contact in manual mode. Open the chat
  in Inbox and press *Disable*, or avoid Human Handoff as we did.
- **Error #131037 / no replies at all:** a WhatsApp-provided number needs Meta to approve its display name
  (WhatsApp Manager → Phone numbers → Name status). Approval usually takes 24–72 hours.
- **Bot goes quiet right after the API / Webhook node:** keep the *Text* messages that follow it as plain text
  (the ticket ID lives in the sheet). If a chat is stuck, unlink and relink the number in WhatsApp Settings.
- **n8n "Sheet with ID 0 not found":** pick the sheet tab by name in both Google Sheets nodes.

## 10. What's next

- Look up real order status from Shopify / WooCommerce in n8n instead of the AI agent's answer.
- Daily summary of open and escalated tickets to the owner on WhatsApp.

## 11. Demo video

- **YouTube (1:57):** `<YouTube link>`
- **Same video in this repo:** [`docs/demo-video.mp4`](docs/demo-video.mp4)

It walks through the full setup: the Kipps Flow Builder (UI), the Kipps Contacts and Inbox, the n8n workflow and the Google Sheet (backend), and real WhatsApp chats in Hinglish.
