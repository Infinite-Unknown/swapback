export const DATASET_NOTE = 'Synthetic test set written for this project. Every name, number and key is made up.'

export function parseMarkup(raw: string): { text: string; spans: { start: number; end: number; type: string }[] } {
  const spans: { start: number; end: number; type: string }[] = []
  let text = ''
  let last = 0
  for (const m of raw.matchAll(/\{\{([A-Z_]+):([^}]*)\}\}/g)) {
    const idx = m.index ?? 0
    text += raw.slice(last, idx)
    const start = text.length
    text += m[2]
    spans.push({ start, end: text.length, type: m[1] })
    last = idx + m[0].length
  }
  text += raw.slice(last)
  return { text, spans }
}

export const SAMPLES: string[] = [
  "Hi {{PERSON:Ana Lee}}, please call {{PHONE_NUMBER:+44 20 7946 0958}} or mail {{EMAIL_ADDRESS:ana.lee@kestrel.example}}.",
  "Ticket 4471: {{PERSON:Tomas Berg}} from {{ORGANIZATION:Northwind Freight}} says the pallet never reached {{LOCATION:Rotterdam}}. Reply to {{EMAIL_ADDRESS:tomas.berg@northwind.example}}.",
  "Please charge the deposit to card {{CREDIT_CARD:4111 1111 1111 1111}}, expiry 09/28, for {{PERSON:Lucia Fernandez}}.",
  "Refund the balance to {{IBAN_CODE:GB82 WEST 1234 5698 7654 32}} and copy {{PERSON:Henrik Olsen}} on the confirmation.",
  "The build server at {{IP_ADDRESS:192.168.14.22}} stopped answering at 02:14 after the deploy by {{PERSON:Maya Singh}}.",
  "Do not commit this key: {{SECRET:sk_live_9fG3kLm2Qw8Rt5Yz}}. {{PERSON:Oliver Grant}} will rotate it today.",
  "Meeting notes: {{PERSON:Sofia Marin}} and {{PERSON:Kenji Watanabe}} agreed to move the {{ORGANIZATION:Bluefin Logistics}} kickoff to {{LOCATION:Lisbon}}.",
  "Invoice 20931 from {{ORGANIZATION:Harbor & Pine Ltd}}: pay by transfer to {{IBAN_CODE:DE89 3704 0044 0532 0130 00}}, reference 20931.",
  "Hey {{PERSON:Dmitri Volkov}}, my number changed. It is now {{PHONE_NUMBER:+49 30 901820}} and I am working from {{LOCATION:Berlin}} this week.",
  "ERROR 14:02:11 login failed for user {{EMAIL_ADDRESS:nadia.rahman@orchid.example}} from {{IP_ADDRESS:10.0.12.77}}.",
  "The AWS access key {{SECRET:AKIAIOSFODNN7EXAMPLE}} was found in a public gist. {{PERSON:Grace Adeyemi}} has been told.",
  "Customer {{PERSON:Pedro Alves}} paid with {{CREDIT_CARD:5555 5555 5555 4444}} but the receipt went to the wrong address in {{LOCATION:Porto}}.",
  "Can you send the contract to {{PERSON:Ingrid Holm}} at {{ORGANIZATION:Fjord Analytics}}? Her mobile is {{PHONE_NUMBER:+47 22 33 44 55}}.",
  "Wire the supplier payment to {{IBAN_CODE:NL91 ABNA 0417 1643 00}}. The supplier is {{ORGANIZATION:Tulip Packaging}} in {{LOCATION:Utrecht}}.",
  "Reminder: {{PERSON:Rahul Mehta}} is on leave until the 14th. For urgent issues write to {{EMAIL_ADDRESS:team.ops@cedar.example}}.",
  "Deploy log: the proxy {{IP_ADDRESS:172.16.5.9}} forwarded the request for {{PERSON:Chloe Martin}} to the {{ORGANIZATION:Quill Systems}} API.",
  "Please update my billing card to {{CREDIT_CARD:4012 8888 8888 1881}}. Thanks, {{PERSON:Jonas Keller}}.",
  "The token {{SECRET:ghp_a1B2c3D4e5F6g7H8i9J0k1L2m3N4o5P6q7R8}} belongs to the old CI account owned by {{PERSON:Priyanka Nair}}.",
  "{{PERSON:Elena Petrova}} flew from {{LOCATION:Warsaw}} to {{LOCATION:Madrid}} to meet {{ORGANIZATION:Solana Textiles}} on Tuesday.",
  "Support chat: I cannot log in. My email is {{EMAIL_ADDRESS:felix.brandt@meadow.example}} and my name is {{PERSON:Felix Brandt}}.",
  "Please settle the invoice with {{IBAN_CODE:GB33 BUKB 2020 1555 5555 55}}. Questions go to {{PERSON:Amara Okoye}} at {{ORGANIZATION:Brightwater Co}}.",
  "American Express {{CREDIT_CARD:3782 822463 10005}} was declined twice for {{PERSON:Victor Almeida}}.",
  "The office in {{LOCATION:Nairobi}} needs a new router. Ask {{PERSON:David Mwangi}} or call {{PHONE_NUMBER:+254 20 555 0198}}.",
  "Alert: repeated failures from {{IP_ADDRESS:203.0.113.45}} against the admin panel. Owner: {{EMAIL_ADDRESS:secops@harbor.example}}.",
  "{{PERSON:Hannah Fischer}} from {{ORGANIZATION:Linden Legal}} asked us to resend the signed agreement to {{EMAIL_ADDRESS:hannah.fischer@linden.example}}.",
  "Slack export: the key {{SECRET:xoxb-1234567890-abcdefghij}} was pasted by {{PERSON:Mateo Rossi}} in the general channel.",
  "Our warehouse in {{LOCATION:Johor Bahru}} ships to {{LOCATION:Singapore}} every Thursday. Contact {{PERSON:Siti Aminah}}.",
  "Discover card {{CREDIT_CARD:6011 1111 1111 1117}} is on file for {{PERSON:Noah Bennett}}. Do not store it in the notes.",
  "Transfer the bonus to {{IBAN_CODE:ES91 2100 0418 4502 0005 1332}} for {{PERSON:Carmen Ortiz}}, effective next month.",
  "Reach {{PERSON:Yuki Tanaka}} on {{PHONE_NUMBER:+81 3 5550 1234}} or at {{EMAIL_ADDRESS:yuki.tanaka@maple.example}} before the {{ORGANIZATION:Sakura Robotics}} demo in {{LOCATION:Osaka}}.",
  "Database host {{IP_ADDRESS:10.20.30.40}} is reserved for {{ORGANIZATION:Granite Bank}} reporting. Ask {{PERSON:Leah Cohen}} before changing it.",
  "Mastercard {{CREDIT_CARD:5105 1051 0510 5100}} and Visa {{CREDIT_CARD:4242 4242 4242 4242}} both worked in the test shop. Report to {{PERSON:Ivan Petrov}}.",
  "Rotate {{SECRET:AKIAJ5Q7R2T9W3X6Y8ZB}} and the staging key {{SECRET:sk_live_Zx81QpLm40VbN7cD}} before {{PERSON:Zara Hussain}} opens the repo to {{ORGANIZATION:Willow Partners}}.",
  "Call {{PHONE_NUMBER:(415) 555-0132}} to reach the front desk in {{LOCATION:San Francisco}}. Ask for {{PERSON:Marta Kowalski}}.",
  "{{PERSON:Linnea Sjoberg}} will present for {{ORGANIZATION:Aurora Dynamics}} in {{LOCATION:Gothenburg}} on Monday.",
  "Forward the receipt to {{EMAIL_ADDRESS:accounts@pebble.example}} and cc {{PERSON:Tariq Aziz}} at {{ORGANIZATION:Pebble Studio}}.",
  "{{PERSON:Beatriz Costa}} reported that {{IP_ADDRESS:10.1.1.15}} and {{IP_ADDRESS:10.1.1.16}} both timed out from the {{LOCATION:Sao Paulo}} office.",
  "Backup phone for {{PERSON:Owen Clarke}} is {{PHONE_NUMBER:+1 202 555 0143}}, main office in {{LOCATION:Chicago}}.",
  "Payroll for {{ORGANIZATION:Ember Cafe}} goes to {{IBAN_CODE:DE89 3704 0044 0532 0130 00}}, approved by {{PERSON:Anika Schulz}}.",
  "{{PERSON:Samuel Ibe}} wrote from {{EMAIL_ADDRESS:sam.ibe@juniper.example}}: the card {{CREDIT_CARD:4111 1111 1111 1111}} keeps failing at checkout.",
  "Leaked key {{SECRET:sk_live_Ab12Cd34Ef56Gh78}} was reported by {{PERSON:Mei Lin}} of {{ORGANIZATION:Cobalt Security}}.",
  "Courier {{ORGANIZATION:Swift Parcel}} will deliver to {{PERSON:Aroha Ngata}} in {{LOCATION:Wellington}} before noon, call {{PHONE_NUMBER:+64 4 555 0166}} if absent.",
  "{{EMAIL_ADDRESS:billing@saffron.example}} bounced twice. Please ask {{PERSON:Reza Karimi}} for another address.",
  "Server {{IP_ADDRESS:198.51.100.23}} in {{LOCATION:Frankfurt}} is managed by {{ORGANIZATION:Granite Hosting}}.",
  "Please pay {{PERSON:Isabelle Moreau}} through {{IBAN_CODE:GB82 WEST 1234 5698 7654 32}} and attach the invoice from {{ORGANIZATION:Lumen Press}}.",
  "The deploy token {{SECRET:ghp_Z9y8X7w6V5u4T3s2R1q0P9o8N7m6L5k4J3i2}} was shared by {{PERSON:Ethan Brooks}}; the {{LOCATION:Dublin}} team has revoked it.",
  "Lunch is at noon on Friday. Bring the slides, the charger and the printed agenda."
]
