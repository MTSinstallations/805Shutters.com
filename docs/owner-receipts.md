# Branded owner receipts

The owner can receive one PNG in place of the existing SMS for Stripe payments, sold contracts and new bookings on the shared 805 sender. The feature never adds recipients or creates another send. It leaves customer confirmations, other staff alerts, cancellations, reschedules, the dedicated voice-agent service, and cash/check alerts on their existing paths.

Stripe uses the request purpose, received amount and recorded balance. A missing amount for the sale or balance displays as unavailable. Only a zero balance means paid in full. The sold alert reports the contract deposit independently of payment receipt. Only an electronic signing event gets a signed stamp. In-home sales get a sold stamp. The week and month share the same ledger snapshot as the original text. Booking times are Pacific.

## Activation

1. Check MMS capability for the existing owner-alert sender and verify the messaging service supports the route. Keep the existing sender and delivery callbacks.
2. Publish the image route and sending code together with OWNER_RECEIPTS_ENABLED off. Set an independent random 32-byte OWNER_RECEIPT_KEY encoded as 64 hex characters on the server. Do not reuse a provider credential or copy the key into source or logs.
3. Set OWNER_RECEIPTS_ENABLED to true on the production site only when ready to enable image delivery. Confirm the canonical /api/owner-receipt/ endpoint returns a PNG to HEAD and GET for a fresh test link without redirects, authentication challenges or caching. An invalid link returns 404. Test with synthetic data and no customer contact.
4. Verify a permitted owner message against its Twilio SID, delivery callback and phone display. The encrypted media link is a bearer credential valid for 30 minutes. Keep it out of logs. The expiry applies to the website link, not copies already fetched by Twilio or saved to a phone.

If the switch or key is absent, the destination is different, or the snapshot is unsuitable, the original SMS is used before submission. Provider failure or uncertainty never triggers an immediate second send. Reconcile the existing delivery record before considering a retry. To revert future alerts to SMS, disable the switch. This also invalidates outstanding image links, so allow pending media fetches to finish before a planned rollback.
