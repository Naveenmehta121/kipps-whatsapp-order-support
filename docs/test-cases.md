# Test cases (send from your phone to the Kipps Flowers WhatsApp number)

Before each test, wait 5 minutes after your last message so a fresh chat starts
(*End Conversation After Inactivity* = 5 min). Wait for each reply, and only tap options on the newest menu.

## Case 1: late delivery (no escalation, with follow-up)
1. Customer: `Hi` → bot sends the welcome and the menu
2. Tap **Report an issue** → bot asks for the order number → `10231`
3. Bot asks what went wrong → `Delivery is late by one day`
4. Expected right away:
   - n8n adds a sheet row: `order_id = 10231`, `escalate = no`, `status = open`;
   - bot: "Thanks! Your ticket is logged…" (the ticket ID is in the sheet);
   - contact: `order_id = 10231`, `intent = issue`, `issue_text` saved.
5. After 2 minutes the bot asks "Was your issue resolved?" → customer `haan`
6. Expected: contact `followup_answer = haan`; the sheet row shows `resolved = yes`, `status = closed`.

## Case 2: damaged item (escalation)
1. `Hi` → tap **Report an issue** → `10232`
2. Problem: `Bouquet toota hua aaya, mujhe refund chahiye`
3. Expected:
   - sheet row with `escalate = yes`, `matched_keywords = refund, toota`, `status = escalated`;
   - contact gets the tag `escalated`, `order_id = 10232`, `intent = issue`;
   - bot sends "Sorry about this 🙏 Your issue is marked urgent…", then the
     "Report an Issue" AI agent keeps answering (no manual mode).

## Case 3: tracking + language
1. `Hi` → tap **Track My Delivery** → **Online** → `10233`
2. Expected: contact `order_id = 10233`, `intent = tracking`; the "Track my delivery" AI agent answers.
3. Write `mera order kab aayega?` → the reply comes back in Hinglish.
