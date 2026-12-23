# n8n workflow: Kipps Flowers ticket logger

File: [`../n8n/ticket-logger.workflow.json`](../n8n/ticket-logger.workflow.json) (import it in n8n, then set
your Google credential and sheet ID).

## Branch 1: new ticket

| Node | Type | What it does |
|---|---|---|
| Webhook: new ticket | Webhook, `POST /kipps-ticket` | Receives the complaint from the Kipps *API / Webhook* node |
| Classify + ticket ID | Code (JavaScript) | Cleans the text, checks the four urgency groups in English / Hindi / Hinglish, makes `TKT-yymmdd-NNNN` ([`classify.js`](../n8n/classify.js)) |
| Respond to Kipps | Respond to Webhook | Returns `{ ticket_id, escalate, status }` straight away |
| Google Sheets: log ticket | Google Sheets, append | Writes one row with all ticket columns |

Request from Kipps:

```json
{ "name": "Naveen", "phone": "91XXXXXXXXXX", "intent": "issue", "order_id": "10232", "problem": "Mera order tut gya" }
```

Response to Kipps:

```json
{ "ticket_id": "TKT-261221-9314", "escalate": "yes", "status": "escalated" }
```

## Branch 2: follow-up answer

| Node | Type | What it does |
|---|---|---|
| Webhook: follow-up answer | Webhook, `POST /kipps-followup` | Receives `{ ticket_id, resolved }` |
| Parse answer | Code | `yes / y / haan / han / ha / ji / हाँ / resolved / done` → resolved |
| Respond OK | Respond to Webhook | Returns `{ ok: true, status }` |
| Google Sheets: update ticket | Google Sheets, append or update | Matches the row on `ticket_id`; sets `resolved`, `resolved_reply`, `status` (`closed` or `open`), `followup_at` |

## Classifier rules

See README section 7 for the word lists. Late delivery and "kab aayega" questions stay `open` (no escalation).
Run the tests with:

```bash
node n8n/classifier-test.js
```

## Sheet columns

`ticket_id, created_at, customer_name, whatsapp, intent, order_id, problem, escalate, matched_keywords, status, resolved, resolved_reply, followup_at`
