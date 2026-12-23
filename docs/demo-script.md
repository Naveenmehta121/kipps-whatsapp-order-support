# Demo video script (target 4:30, hard limit 5:00)

Screen: split view if possible, phone / Test WhatsApp Agent on the left, Kipps or n8n on the right.

| Time | Show | Say |
|---|---|---|
| 0:00–0:25 | Title slide + architecture diagram | "Indian D2C sellers answer the same order questions on WhatsApp all day, in English, Hindi and Hinglish. Angry customers wait in the same queue as simple ones, and nobody checks back. We built an autonomous WhatsApp support workflow on Kipps.AI that saves, acts and follows up on its own." |
| 0:25–1:00 | Architecture diagram | Walk the three steps: SAVE to Kipps Contacts, ACTION through an API/Webhook node to n8n and a Google Sheet, FOLLOW-UP after a delay. Point out grey = template, blue = built this week. |
| 1:00–1:50 | Flow Builder | Open Kipps Flowers → Flow Builder. Show the contact-save step before Jump to AI, then the Report an Issue path: two Text Inputs, API/Webhook node (show URL and body params), keyword Conditions, Tag Contact "escalated" and the urgent message, then Delay + the "Was your issue resolved?" question. |
| 1:50–2:30 | n8n + AI agent prompt | Show the n8n workflow: Webhook → keyword check (English, Hindi, Hinglish) → Google Sheets → response. Show one AI agent prompt with "Reply in the customer's language". |
| 2:30–3:15 | **Case 1: normal** | Test WhatsApp Agent: "Hi" → Track my delivery → KF1001 → ask in Hinglish "mera order kab aayega?". Show the Hinglish reply, then the contact in Contacts with order ID + intent. |
| 3:15–4:10 | **Case 2: escalated** | Report an Issue → KF1002 → "Bouquet toota hua aaya, mujhe refund chahiye". Show the hand-off message, the `escalated` tag on the contact, the chat in Inbox assigned to Naveen, and the new row in the Google Sheet with escalate = yes. |
| 4:10–4:30 | Follow-up | Show the "Was your issue resolved?" message arriving after 2 minutes (pre-recorded clip is fine) and the sheet row updating to resolved. |
| 4:30–4:45 | Close | "Kipps Flowers: save, act, follow up, in the customer's own language. Built on Kipps.AI for the Customer Support track. Thank you." |

Tips: record at 1080p, zoom the browser to 125%, hide personal numbers, keep the 2-minute delay off-camera by cutting.
