# Branded owner receipts

Mike can receive a single branded PNG for Stripe payments, sold contracts, new bookings, reschedules, cancellations, weekly sales, Facebook, Instagram and unattributed Meta Instant Form leads and Ask 805 questions. Only existing alerts to the configured owner number qualify. Customer messages, Jessica’s alerts, pending requests, overdue payment alerts and non-Stripe payment notifications retain their existing formats. No additional recipients are configured.

New booking pictures use a large “New Booking” headline above the source and recorded service. The header keeps each source’s color. Without a service, only the source appears under the headline. The Pacific time panel sits above the customer, address, assignment and 805 phone footer. Leads keep their contact layout. Reschedules and cancellations keep the amber and red calendar layouts. The existing phone-agent service remains separate and retains the required SMS footer.

Source selection uses the booking snapshot or linked CRM job and known web attribution. The booking styles cover the CRM source list plus generic Google, explicit Bing, shared Meta, website, manual CRM, phone and phone agent. A shared Facebook campaign tag alone is insufficient to identify placement. A web booking without attribution says Website. Unrecognized campaigns use Other. Meta Instant Forms request the platform separately, keep the existing lead ID deduplication key and use Meta when placement is missing.

Only the existing recipient paths can send. With owner images enabled, the assignment notification owns the booking when it overlaps the general staff list for Mike. An enabled dedicated Meta booking alert takes precedence for the same owner number. These preferences do not create any new subscription or marketing integration.

Missing previous start times preserve the original SMS. A phone number in an image may require manual dialing. A sold-contract picture therefore repeats the customer phone as plain text under the image. New booking pictures show the street with the city beneath it; the city comes from the appointment snapshot or linked CRM job when the saved street line omits it.

Vercel schedules the weekly report for Sunday at 5 PM Pacific. The green card includes verified weekly and month-to-date gross sales from one snapshot, the weekly count and any records needing review. Mike’s weekly report requires an image. Jessica keeps the existing weekly text. See docs/weekly-sales-sms.md. Do not schedule a second report in Calendar and Quote Manager.

## Daily staff reminders

When OWNER_RECEIPTS_ENABLED is true for the configured Mike number, his managed quote, order, deposit and shipping reminders are consolidated. This includes filtering him from individual sends, held items and the historical digest. The staff pause switch, recipient allowlist, hourly authenticated job, shared per-run send budget and separate staff Twilio service remain in effect. Verify that service supports MMS separately. Do not turn on paused staff alerts as part of image setup.

The first eligible hourly run during 5 PM Pacific rechecks open work and sends only if there are verified outstanding items. Previous individual messages do not hide unresolved work from later days. The oldest 16 items appear by name, followed by counts by action for any overflow. There is no second message. One deterministic Pacific-date claim in crm_activity_events reserves the day before submission. Review claimed or uncertain outcomes manually. Missing image configuration falls back to one consolidated text while the switch is on. Turning the feature off restores prior staff routing, so check the staff pause switch before rollback.

Stripe uses the request purpose, received amount and recorded balance. A missing amount for the sale or balance displays as unavailable. Only a zero balance means paid in full. The sold alert reports the contract deposit independently of payment receipt. Only an electronic signing event gets a signed stamp. In-home sales get a sold stamp. The week and month share the same ledger snapshot as the original text. Booking times are Pacific.

## Activation

1. Check MMS capability for the existing owner-alert sender and verify the messaging service supports the route. Keep the existing sender and delivery callbacks.
2. Publish the image route and sending code together with OWNER_RECEIPTS_ENABLED off. Set an independent random 32-byte OWNER_RECEIPT_KEY encoded as 64 hex characters on the server. Do not reuse a provider credential or copy the key into source or logs.
3. Set OWNER_RECEIPTS_ENABLED to true on the production site only when ready to enable image delivery. Confirm the canonical /api/owner-receipt/ endpoint returns a PNG to HEAD and GET for a fresh test link without redirects, authentication challenges or caching. An invalid link returns 404. Test with synthetic data and no customer contact.
4. Verify a permitted owner message against its Twilio SID, delivery callback and phone display. The encrypted media link is a bearer credential valid for 30 minutes. Keep it out of logs. The expiry applies to the website link, not copies already fetched by Twilio or saved to a phone.

If the switch or key is absent, the destination is different, or the snapshot is unsuitable, the original SMS is used before submission. Provider failure or uncertainty never triggers an immediate second send. Reconcile the existing delivery record before considering a retry. To revert future alerts to SMS, disable the switch. This also invalidates outstanding image links, so allow pending media fetches to finish before a planned rollback.
