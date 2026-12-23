# Kipps Flowers: Autonomous WhatsApp Order Support for Indian D2C Sellers

> Kipps.AI Developer Hackathon Season 2 · **Customer Support track**
> Solo project by **Naveen Kumar** (B.Tech CSE, Galgotias University)

A WhatsApp support agent for a small Indian D2C brand that **saves** every customer's details, **acts** on
complaints by itself (logs a ticket, spots urgent ones in English, Hindi and Hinglish, escalates them) and
**follows up** to check the problem was solved. Built on the Kipps.AI WhatsApp Flow Builder, Kipps Contacts,
n8n and Google Sheets.

**Demo video (2:36):** https://youtu.be/QsJyzKi08Js · also in this repo: [`docs/demo-video.mp4`](docs/demo-video.mp4)

![Architecture](docs/architecture.png)

## Contents

1. [The problem](#1-the-problem)
2. [The solution in one minute](#2-the-solution-in-one-minute)
3. [Architecture](#3-architecture)
4. [The three automated steps: SAVE, ACTION, FOLLOW-UP](#4-the-three-automated-steps-save-action-follow-up)
5. [How I used Kipps.AI](#5-how-i-used-kippsai)
6. [Backend: n8n and Google Sheets](#6-backend-n8n-and-google-sheets)
7. [Hindi and Hinglish support](#7-hindi-and-hinglish-support)
8. [Data model](#8-data-model)
9. [Setup guide](#9-setup-guide)
10. [Testing](#10-testing)
11. [Screenshots](#11-screenshots)
12. [What came from the template and what I built](#12-what-came-from-the-template-and-what-i-built)
13. [Design decisions](#13-design-decisions)
14. [Troubleshooting](#14-troubleshooting)
15. [What's next](#15-whats-next)
16. [Demo video](#16-demo-video)
17. [Repository layout](#17-repository-layout)

Detailed docs: [Kipps flow, node by node](docs/kipps-flow.md) · [n8n workflow](docs/n8n-workflow.md) ·
[Test cases](docs/test-cases.md) · [Demo video script](docs/demo-script.md)

---

## 1. The problem

Small Indian D2C brands (flowers, gifting, apparel, beauty) handle almost all customer support on WhatsApp:

- *"Where is my order?"*, *"Can I change the delivery address?"*, *"Mera bouquet toota hua aaya."*
- The founder answers by hand, often late at night, in a mix of **English, Hindi and Hinglish**.
- An angry customer with a broken item waits in the same queue as a simple tracking question.
- Nobody writes the complaint down, so there is no record of open problems.
- Nobody checks back whether the problem was solved, and the customer quietly stops ordering.

## 2. The solution in one minute

The customer messages the store's WhatsApp number and gets a menu. On **Report an issue**:

1. The bot asks for the order number and what went wrong, in English or Hindi.
2. It **saves** both to the customer's Kipps Contact.
3. It sends the complaint to **n8n**, which gives it a ticket ID, checks it for urgent words in English, Hindi and
   Hinglish, writes a row to **Google Sheets** and answers Kipps with `escalate = yes / no`.
4. **Urgent** (damaged, wrong item, refund, angry): the contact is tagged `escalated`, the customer is told the
   issue is marked urgent, and the AI agent keeps helping. The store owner sees the urgent row in the sheet and
   the tag in the Kipps Inbox.
5. **Normal** (for example a late delivery): the customer is told the ticket is logged. After a short wait the bot
   **follows up** with *"Was your issue resolved? Yes / No"*. The answer goes back to the contact and to the same
   sheet row, which is closed if the answer is yes.

Every other menu option (track, change order, plant care, delivery info, store visit) also **saves** the order
number and intent before handing over to the matching Kipps AI agent, which replies in the customer's language.

## 3. Architecture

| Layer | What it does | Tool |
|---|---|---|
| Channel | Customer chats on WhatsApp | WhatsApp Business number linked in Kipps |
| Conversation (UI) | Menu, questions, logic, escalation, follow-up | Kipps.AI **WhatsApp Flow Builder** (flow agent "Kipps Flowers") |
| Customer memory | Order ID, intent, problem, tags, follow-up answer | Kipps **Contacts** (CMS) |
| Answers | Free-form replies in EN / HI / Hinglish | Six Kipps **WhatsApp AI agents** |
| Backend | Ticket ID, urgency check, logging, follow-up update | **n8n** (two webhooks) |
| Ticket store | One row per complaint, seen by the store owner | **Google Sheets** |
| Owner view | Read any chat, see tags, reply by hand | Kipps **Inbox** |

Request flow for a complaint:

```
WhatsApp ──► Kipps Flow Builder ──(API / Webhook node, HTTPS POST JSON)──► n8n /kipps-ticket
                 │                                                            │ classify + ticket ID
                 │◄──────────── { ticket_id, escalate, status } ◄─────────────┤ append Google Sheets row
                 ▼
     Condition nodes ──► escalate: Tag Contact "escalated" + urgent message + AI agent
                     └─► normal:  "ticket logged" → Delay → "Was it resolved?" ──► n8n /kipps-followup
                                                                                     └─► update same sheet row
```

## 4. The three automated steps: SAVE, ACTION, FOLLOW-UP

| Rule | Where it happens | Kipps nodes |
|---|---|---|
| **SAVE** | Before every hand-off to an AI agent, and on the issue path | *Update Contact*: `order_id`, `intent` (tracking, change, issue, care, faq, store), `issue_text` |
| **ACTION** | "Report an issue" path | *API / Webhook* → n8n `POST /kipps-ticket` → Google Sheets row; five *Condition* nodes; *Tag Contact* `escalated`; urgent *Text*; *Jump to AI* |
| **FOLLOW-UP** | Non-urgent tickets | *Delay / Nudge* (2 min in the demo) → *Text Input* "Was your issue resolved?" → *Update Contact* `followup_answer` → *API / Webhook* `POST /kipps-followup` |

Hackathon rule check:

| Requirement | How it is met |
|---|---|
| Uses Kipps Contacts (CMS) | Order ID, intent, problem, `escalated` tag and follow-up answer saved per WhatsApp number |
| Uses the WhatsApp agent | Flow agent "Kipps Flowers" plus six WhatsApp AI agents |
| At least 3 automated steps | SAVE → ACTION → FOLLOW-UP, all without a person |
| Runs via API / n8n / Zapier | Two *API / Webhook* nodes calling n8n webhooks |
| Customer Support track | Order support, complaint handling, escalation and follow-up |
| Bonus: Hindi / Hinglish | Agents reply in the customer's language; n8n detects urgency in all three |
| Bonus: diagram and video | [`docs/architecture.png`](docs/architecture.png), demo video in section 16 |

## 5. How I used Kipps.AI

| Kipps feature | How I used it |
|---|---|
| **WhatsApp Flow Builder** (flow agent) | The whole support journey: welcome, menu, inputs, conditions, escalation, follow-up ([node by node](docs/kipps-flow.md)) |
| **List / Menu** node | Main menu: Track My Delivery, Change My Order, Product/Service Enquiry, Report an issue, Flower & Plant Care, Delivery Information, Visit Our Store |
| **Text Input** nodes | Collect `order_id` and `problem`; later collect the follow-up answer `resolved` |
| **Update Contact** nodes | SAVE step: write `order_id`, `intent`, `issue_text`, `followup_answer` to the contact |
| **Contacts** (CMS) | One record per WhatsApp number with everything the bot learned |
| **API / Webhook** node | `POST` to n8n; maps the JSON response into flow variables `ticket_id` and `escalate` |
| **Condition** nodes | `problem` contains damaged / broken / refund / angry, or `escalate` equals `yes` |
| **Tag Contact** node | Adds `escalated` so the owner can filter urgent customers |
| **Text Message** nodes | Bilingual (English + Hindi) confirmations: ticket logged, issue marked urgent |
| **Delay / Nudge** node | Waits before the follow-up (2 minutes for the demo; 1 day makes sense in production) |
| **Jump to AI** nodes | Hand the customer to the right AI agent after the structured steps |
| **WhatsApp AI agents** | Track my delivery, change order, Report an Issue, Delivery FAQs, Flower & plant care, Visit Our Store; each prompt has "Reply in the customer's language: English, Hindi or Hinglish." |
| **WhatsApp Settings** | Number linked; *End Conversation After Inactivity* = 5 min so a new chat starts cleanly |
| **Inbox** | The owner reads any chat, sees the `escalated` tag and can reply by hand |
| **Test WhatsApp Agent** | Opens WhatsApp to test the agent from a real phone |

### Endpoints called from Kipps

| Endpoint | Method | Called by | Body | Response |
|---|---|---|---|---|
| `https://<your-n8n>/webhook/kipps-ticket` | POST | *API / Webhook* node on the issue path | `{ "name", "phone", "intent", "order_id", "problem" }` | `{ "ticket_id", "escalate", "status" }` |
| `https://<your-n8n>/webhook/kipps-followup` | POST | *API / Webhook* node after the follow-up question | `{ "ticket_id", "resolved" }` | `{ "ok", "status" }` |

## 6. Backend: n8n and Google Sheets

Full details: [docs/n8n-workflow.md](docs/n8n-workflow.md). Workflow file:
[`n8n/ticket-logger.workflow.json`](n8n/ticket-logger.workflow.json).

**Branch 1, new ticket:** `Webhook: new ticket` → `Classify + ticket ID` (JavaScript, same code as
[`n8n/classify.js`](n8n/classify.js)) → `Respond to Kipps` (answers right away, so the chat stays fast) →
`Google Sheets: log ticket` (append a row).

**Branch 2, follow-up:** `Webhook: follow-up answer` → `Parse answer` (yes / haan / ji / हाँ → resolved) →
`Respond OK` → `Google Sheets: update ticket` (find the row by `ticket_id`, set `resolved`, `status`,
`resolved_reply`, `followup_at`).

Ticket IDs look like `TKT-261221-4245` (date + random number), so the owner can read them out to a customer.

## 7. Hindi and Hinglish support

- **Replies:** every AI agent's prompt tells it to answer in the customer's language (English, Hindi or Hinglish).
- **Questions:** the flow's own questions are in English and Hindi, for example
  *"Please share your 5-digit order number. कृपया अपना ऑर्डर नंबर भेजें।"*
- **Urgency detection** ([`n8n/classify.js`](n8n/classify.js)):
  1. Clean the text: lowercase, remove the Devanagari nukta, strip punctuation and emoji, shorten stretched
     letters ("tooooota" → "toota"), squeeze spaces.
  2. Make a second, looser form with double letters collapsed ("toota" → "tota") to catch spelling variety.
  3. Check four rule groups, each in English, Hinglish and Devanagari:

| Group | Examples that trigger it |
|---|---|
| damaged | broken, damaged, leaked · toota, tut gya, tuta, phat gaya, kharab, murjha gaye, sad gaye, gila · टूट गया, खराब, मुरझा, गीला |
| wrong item | wrong item, missing product · galat, dusra · गलत, दूसरा |
| refund | refund, return, replacement · paise wapas, vapas chahiye · पैसे वापस, रिफंड |
| angry | worst, fraud, complaint · gussa, dhokha, ghatiya · गुस्सा, धोखा, शिकायत |

- Late delivery and "kab aayega" questions are **not** escalated: they get a ticket and the follow-up.
- The follow-up accepts `yes / haan / han / ji / हाँ / done`.
- [`n8n/classifier-test.js`](n8n/classifier-test.js) runs 36 real phrasings through the classifier
  (`node n8n/classifier-test.js`); all pass.

## 8. Data model

**Kipps Contact fields** (per WhatsApp number)

| Field | Set by | Example |
|---|---|---|
| `order_id` | Update Contact after the order question | `10232` |
| `intent` | Update Contact on each menu path | `issue`, `tracking`, `change`, `care`, `faq`, `store` |
| `issue_text` | Update Contact on the issue path | `Mera order tut gya` |
| tag `escalated` | Tag Contact on urgent tickets | `escalated` |
| `followup_answer` | Update Contact after the follow-up | `haan` |

**Google Sheet columns** (one row per ticket)

`ticket_id, created_at, customer_name, whatsapp, intent, order_id, problem, escalate, matched_keywords, status, resolved, resolved_reply, followup_at`

`status` is `open` → `closed` (normal tickets after a "yes") or `escalated` (urgent tickets).

## 9. Setup guide

Time needed: about 20 minutes.

1. **Kipps:** create a WhatsApp agent from the *Customer Support for Ecommerce* template. This gives the flow
   agent "Kipps Flowers" and six AI agents. Link a WhatsApp number in **WhatsApp Settings**.
2. **Google Sheet:** create a sheet with the header row from section 8.
3. **n8n:** import [`n8n/ticket-logger.workflow.json`](n8n/ticket-logger.workflow.json). In both Google Sheets
   nodes connect your Google credential, replace `YOUR_GOOGLE_SHEET_ID` and pick the tab **by name**.
   **Activate** the workflow and copy the two production webhook URLs.
4. **Flow Builder** (Kipps Flowers → Flow Builder), following [docs/kipps-flow.md](docs/kipps-flow.md):
   - before each *Jump to AI*, add *Update Contact* with `order_id` and `intent`;
   - "Report an issue": *Text Input* `order_id` → *Text Input* `problem` → *Update Contact* →
     *API / Webhook* (POST `/kipps-ticket`, body `name`, `phone`, `intent=issue`, `order_id`, `problem`;
     save response fields `ticket_id`, `escalate`);
   - *Condition* nodes: `problem` contains `damaged`, `broken`, `refund`, `angry`, then `escalate` equals `yes`;
   - any true → *Tag Contact* `escalated` → *Text* "marked urgent" → *Jump to AI* "Report an Issue";
   - all false → *Text* "ticket logged" → *Delay / Nudge* → *Text Input* "Was your issue resolved?" (`resolved`)
     → *Update Contact* → *API / Webhook* `/kipps-followup` → *Jump to AI*;
   - keep the *Text* messages after the API node as plain text (no `{{variables}}`);
   - **Save**.
5. **WhatsApp Settings:** set *End Conversation After Inactivity* (I use 5 minutes).
6. **AI agents:** add `Reply in the customer's language: English, Hindi or Hinglish.` to every agent's prompt.
7. **Test** with **Test WhatsApp Agent** and the cases in [docs/test-cases.md](docs/test-cases.md).

## 10. Testing

| Test | Input | Expected | Result |
|---|---|---|---|
| Damaged item, Hinglish | "Mera order tuta hua h" | sheet row `escalate = yes`, contact tagged `escalated` | Passed on WhatsApp (19 Dec) |
| Damaged item, short Hinglish | "Mera order tut gya" | `escalate = yes`, matched `tut gya` | Passed in n8n |
| Damaged item, Hindi | "मेरा ऑर्डर टूट गया" | `escalate = yes`, matched `damaged` | Passed in n8n |
| Wilted flowers | "phool murjha gaye" | `escalate = yes` | Passed in n8n |
| Late delivery | "Delivery is late by one day" | `escalate = no`, ticket `open`, follow-up later | Passed in n8n |
| Follow-up answer | "haan" | row `resolved = yes`, `status = closed` | Passed in n8n |
| Classifier unit tests | 36 phrasings | all correct | `node n8n/classifier-test.js` → 0 failures |

## 11. Screenshots

| | |
|---|---|
| Real WhatsApp chat: Hinglish damaged-item complaint ("Mera order tuta hua h") | ![WhatsApp chat](docs/screenshots/whatsapp-escalated.jpg) |
| Kipps Inbox: the same chat, contact tagged `escalated` (phone and email blurred) | ![Inbox](docs/screenshots/inbox-escalated.jpg) |
| Kipps Flow Builder: the whole flow | ![Flow overview](docs/screenshots/flow_overview.jpg) |
| SAVE: *Update Contact* saves `order_id` and `intent` before each *Jump to AI* | ![SAVE step](docs/screenshots/flow_save.jpg) |
| ACTION and FOLLOW-UP: the "Report an issue" path | ![Report path](docs/screenshots/flow_report.jpg) |
| n8n: ticket logger workflow (two webhooks) | ![n8n workflow](docs/screenshots/n8n_workflow.jpg) |
| Google Sheet: one row per ticket (rows named TEST are test calls) | ![Ticket sheet](docs/screenshots/sheet.jpg) |

## 12. What came from the template and what I built

**From Kipps' "Customer Support for Ecommerce" template (not my work):**
- the flow agent "Kipps Flowers" with its welcome message, main menu and default *Jump to AI* routes;
- the six WhatsApp AI agents and their base prompts;
- the *Human Handoff* nodes on the Product/Service Enquiry paths (left as they were).

**Built by me (13–23 Dec 2026):**
- SAVE: *Update Contact* nodes with `order_id` and `intent` on the Track, Change, Care, FAQ, Store and Issue paths;
- the whole "Report an issue" path: two *Text Input* nodes, *API / Webhook* to n8n, five *Condition* nodes,
  *Tag Contact* `escalated`, bilingual messages and the hand-back to the AI agent;
- FOLLOW-UP: *Delay / Nudge*, the "Was your issue resolved?" question, saving the answer to the contact and
  the sheet through a second webhook;
- the n8n workflow: two webhooks, ticket IDs, the English / Hindi / Hinglish classifier, Google Sheets logging
  and updating;
- the language instruction in every AI agent's prompt;
- the classifier tests, architecture diagram, demo video and this documentation.

## 13. Design decisions

- **No Human Handoff on the escalation path.** *Human Handoff* switches the contact to manual mode, and the bot
  then stays silent for that customer until someone turns manual reply off. Instead I tag the contact, mark the
  ticket urgent in the sheet and let the AI agent keep helping, so the customer is never left without a reply.
- **Respond to Kipps before writing the sheet.** The Google Sheets write can take a few seconds. n8n answers Kipps
  first, so the chat moves on without waiting.
- **Plain-text messages after the API node.** Ticket IDs live in the sheet; the chat messages after the webhook
  use no `{{variables}}`, which kept the flow reliable in testing.
- **Two checks for urgency.** Kipps *Condition* nodes catch the obvious English words even if n8n is slow;
  n8n adds the Hindi / Hinglish rules and returns `escalate`.
- **Inactivity timeout of 5 minutes,** so a chat left halfway does not block the customer's next conversation.

## 14. Troubleshooting

| Symptom | Fix |
|---|---|
| Bot does not answer at all | Inbox → gear next to *Conversations* → make sure automatic replies are on for the number |
| Bot stops answering one customer | The chat is in *Manual* mode (for example after *Human Handoff*). Open it in Inbox and press *Disable* |
| Bot stops halfway | Set *End Conversation After Inactivity* in WhatsApp Settings and only tap the newest menu |
| Error #131037 | Meta must approve the number's display name (WhatsApp Manager → Phone numbers); usually 24–72 h |
| Bot goes quiet after the API / Webhook node | Keep the following *Text* messages plain; if a chat is stuck, unlink and relink the number |
| n8n "Sheet with ID 0 not found" | Pick the sheet tab by name in both Google Sheets nodes |

## 15. What's next

- Look up real order status from Shopify / WooCommerce in n8n instead of the AI agent's answer.
- Send the store owner a daily WhatsApp summary of open and escalated tickets.
- Follow up after 1 day in production instead of 2 minutes.

## 16. Demo video

- **YouTube (2:36):** https://youtu.be/QsJyzKi08Js
- **Same video in this repo:** [`docs/demo-video.mp4`](docs/demo-video.mp4)

The video walks through the problem, the architecture, the Kipps Flow Builder (UI), Kipps Contacts and the Inbox,
the n8n workflow and Google Sheet (backend), real WhatsApp chats in Hinglish, the language detection results and
the follow-up step. Scene list: [docs/demo-script.md](docs/demo-script.md).

## 17. Repository layout

```
README.md                         this documentation
docs/
  architecture.png / .svg         architecture diagram
  kipps-flow.md                   the Kipps flow, node by node
  n8n-workflow.md                 the n8n workflow, payloads and sheet updates
  test-cases.md                   WhatsApp test script
  demo-script.md                  demo video scenes
  demo-video.mp4                  demo video (2:36, 1080p)
  screenshots/                    WhatsApp, Inbox, Flow Builder, n8n and Sheet screenshots
n8n/
  ticket-logger.workflow.json     importable n8n workflow
  classify.js                     urgency classifier (same code as the n8n Code node)
  classifier-test.js              36 test phrasings: node n8n/classifier-test.js
```
