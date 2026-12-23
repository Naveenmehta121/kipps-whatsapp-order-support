# Kipps flow, node by node

Flow agent: **Kipps Flowers** (Kipps.AI WhatsApp Flow Builder). 46 nodes in total. The table below lists the
nodes I built or changed; the remaining nodes come from Kipps' *Customer Support for Ecommerce* template.

## Entry

| Step | Node | What it does |
|---|---|---|
| 1 | Conversation Start | Normal message entry point |
| 2 | Text Message | "Hi! Welcome to Kipps Flowers 🌺😊 Thank you for contacting us. How can we assist you today?" |
| 3 | List / Menu | Track My Delivery · Change My Order · Product/Service Enquiry · Report an issue · Flower & Plant Care · Delivery Information · Visit Our Store |

## SAVE on every menu path

| Menu option | Nodes | Contact fields saved | Hands over to |
|---|---|---|---|
| Track My Delivery | Reply Buttons (Online / Retail Store) → Text Input `order_id` → Update Contact | `order_id`, `intent = tracking` | Jump to AI "Track my delivery" |
| Change My Order | Text Input `order_id` → Update Contact | `order_id`, `intent = change` | Jump to AI "change order" |
| Flower & Plant Care | Update Contact | `intent = care` | Jump to AI "Flower & plant care" |
| Delivery Information | Update Contact | `intent = faq` | Jump to AI "Delivery FAQs" |
| Visit Our Store | Update Contact | `intent = store` | Jump to AI "Visit Our Store" |
| Product/Service Enquiry | template nodes (unchanged) | | template Human Handoff |

## Report an issue (SAVE → ACTION → FOLLOW-UP)

| # | Node | Settings |
|---|---|---|
| 1 | Text Message | "I'm really sorry to hear that — let's get this sorted. 💐" |
| 2 | Text Input → `order_id` | "Sorry about that 🙏 Please share your 5-digit order number (e.g. 10234). कृपया अपना ऑर्डर नंबर भेजें।" |
| 3 | Text Input → `problem` | "What went wrong with your order? Please describe the problem in one message (English, Hindi or Hinglish is fine)." |
| 4 | Update Contact (**SAVE**) | `order_id ← {{order_id}}`, `intent ← issue`, `issue_text ← {{problem}}` |
| 5 | API / Webhook (**ACTION**) | `POST https://<your-n8n>/webhook/kipps-ticket`; body `name`, `phone`, `intent = issue`, `order_id`, `problem`; response mapped to `ticket_id`, `escalate` |
| 6–9 | Condition × 4 | `problem` contains `damaged` / `broken` / `refund` / `angry`; true → step 11, false → next condition |
| 10 | Condition | `escalate` equals `yes` (set by n8n, covers Hindi and Hinglish); true → step 11, false → step 14 |
| 11 | Tag Contact | adds `escalated` |
| 12 | Text Message | "Sorry about this 🙏 Your issue is marked urgent and a member of our team will reply here shortly. हमारी टीम जल्द ही आपसे बात करेगी।" |
| 13 | Jump to AI | "Kipps Flower Report an Issue" agent keeps helping |
| 14 | Text Message | "Thanks! Your ticket is logged and our team will check it shortly. आपका टिकट दर्ज हो गया है, हमारी टीम जल्द देखेगी।" |
| 15 | Delay / Nudge (**FOLLOW-UP**) | wait 2 minutes (demo value); *User replied* → Jump to AI, *No reply* → step 16 |
| 16 | Text Input → `resolved` | "A quick check: was your issue resolved? Please reply Yes or No. क्या आपकी समस्या हल हो गई? हाँ / नहीं" |
| 17 | Update Contact | `followup_answer ← {{resolved}}`, `followup_status ← answered` |
| 18 | API / Webhook | `POST https://<your-n8n>/webhook/kipps-followup` with `ticket_id`, `resolved` |
| 19 | Jump to AI | "Kipps Flower Report an Issue" |

## Settings used

- **Flow settings:** "Continue from previous taps" off, so tapping an old menu does not jump into the middle of a flow.
- **WhatsApp Settings:** *End Conversation After Inactivity* = 5 minutes.
- **AI agents:** each prompt ends with "Reply in the customer's language: English, Hindi or Hinglish."
