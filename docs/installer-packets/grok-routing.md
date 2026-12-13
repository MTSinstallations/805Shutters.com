# Signed-contract installer packets

The base packet follows the existing installer recipient configuration until cutover.
The later technical measurement handoff keeps its own destination, **wcbot@mail.grokbot.com**.
Sender: **805 Shutters <805@805shutters.com>**.

Every eligible signed contract uses the existing installer delivery queue and the
same base packet template. Customer/shop notification settings do not suppress
this packet. Historical/test/excluded records keep their existing exclusions.

## Standard packet

Subject: `805 Shutters Installation Form — {customer name}`

The email identifies the customer, contract number, installation address,
remaining customer balance, installation line count, and editable technician
form link. Its PDF contains customer contact details, contract number, remaining
balance, and each room's products, styles, quantities and saved options, plus
issue reporting and installer sign-off. Line-item prices stay redacted.

When the technical-measure/no-measure handoff becomes available, the existing
versioned follow-up keeps its existing destination and includes the installation PDF,
canonical handoff JSON and SHA-256 sidecar. Do not invent unavailable measurements
or attach an unredacted customer contract as a substitute.

## MTS signed intake

New signed packets use the subject `MTS Signed Contract 805-<number>` to keep them separate from the Gmail forward matching the standard packet subject. The original form heading and customer stay in the body. MTS checks the subject number against both the text and the original PDF. Frozen packets keep their original subject and recipient list.

After verifying the MTS receiver, use the server-only setting `MTS_CARD_INTAKE_FROM`
with a UTC signing cutoff in the exact format `YYYY-MM-DDTHH:mm:ssZ`. An unset
value leaves routing unchanged. A newly prepared base packet for an eligible
signed contract at or after that instant goes solely to
`mtsinstallations+cards@gmail.com`. This is a tagged address for MTS Installations.
Confirm actual Gmail delivery and exclude it from any broad forwarding rule
before relying on it. Keep customer messages and later handoffs separate.

The base queue still accepts one version per eligible sale. Preparation requires
a signed contract row and a verified balance. Reuse one balance for the PDF and
message. Accept four digits or three uppercase letters or digits after `805-`.
The worker saves the destination, attachment and idempotency key before sending.
Frozen messages retain their original envelope across retries and rollback.
Clearing the cutoff affects only future preparations. Review missing signed
records, ambiguous provider results and failed MTS receipts individually.
Do not replay old contracts or sign a real quote as a test.

## Verification

Use the outbox tests with mocked transport. On cutover, match the provider
receipt to the Gmail message, original attachment hash, installation, held
technical measure and their link. Confirm a second scan creates nothing.
A provider receipt alone does not establish delivery or card creation.
