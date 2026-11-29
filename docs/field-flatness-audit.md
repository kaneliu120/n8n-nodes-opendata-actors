# Output field audit: what is flat, what is nested

Checked on 2026-11-29 against each Actor's `actor/.actor/dataset_schema.json` in its site repo (copied to `schemas/<slug>.dataset_fields.json`) and the published Actor info from `apify actors info`. All ten Actors are public on the Apify Store under `lentic_clockss`.

## Why it matters

Clay, Make, HubSpot and Google Sheets map top-level fields with one click. Nested arrays (`phones[0].e164`) need a formula, a JMESPath expression or an iterator. Every OpenData Actor ships the same nested **lead block**, and most also repeat the key contacts as flat top-level fields. The n8n nodes in this repo always add flat `lead*` columns on top, so n8n users never need formulas.

Shared nested lead block (every Actor): `phones[]`, `emails[]`, `address{street, unit, locality, region, postalCode, country, full}`, `geo{lat, lng}`, `person{name, role}`, `org{id, name}`, `web{website, socials}`, `leadSource`, `leadReveal`, `leadAbsences`.

## Matrix

| Actor | Actor ID | Price / row | Flat name | Flat phone | Flat email | Flat website | Flat city / region / ZIP | Nested-only, needs a path | Watch out |
|---|---|---|---|---|---|---|---|---|---|
| US permits & licenses | `pzDiS3aeD07UByLNr` | $0.002 | `holderName`, `legalName` | — | — | — | — | `contractor.{name, phone, email, license, trade}`, `phones[0]`, `web[0]`, `address.*` | `phones` and `web` are **string arrays**, not objects; most contact data sits in `contractor{}` |
| Thomasnet | `79EJaRtXa1gp87mD3` | $0.003 | `name` | `primaryPhone` | — | `website` | `city`, `state`, `zip` | `phones[0].e164`, `address.street` | `redactPhones` defaults to **true** (masked phones, no e164); set `false` for usable numbers. Emails rarely published |
| Kompass | `kPnv0ljmM0k5TWQEZ` | $0.003 | `companyName`, `name` | `phone` | `email` | `website` | `city`, `region`, `postalCode`, `streetAddress` | `naceCodes` (array), `person.*` | Flattest of the ten |
| Global Sources | `TaSt5beTMB7zLRefl` | $0.003 | `companyName`, `supplierName` | `phone` | `email` | `website` | `city`, `country` | `address.region`, `address.postalCode` | Product rows and supplier rows share one dataset; filter on `rowType` |
| Google Maps | `9125WLgSklmrpXf7H` | $0.0018 | `name` | `phone` | — | `website` | — (use `addressParts.*`) | `addressParts.{locality, region, postalCode}` | `address` is a **string** here, the structured address is `addressParts`. `emails` is always empty. Review rows (`rowType`) appear only with `includeReviews` |
| Angi | `41kad1LRaygrFzyQD` | see Store | `name` | — | — | — | `city`, `state` | `phones[0].value`, `web.website`, `address.*` | Phones usually empty in search results; domain often missing |
| IndiaMART | `OJ6q5ycc54Lo7EkXZ` | $0.003 | `companyName` | `phone` | `email` | `website` | `city`, `state`, `postalCode` | `gstNumber` flat; `phones[].phoneSource` | Product and company rows mixed by `mode` |
| Europages | `kwuBYdnqwEjdPE4LG` | $0.003 | `companyName` | `phone` | `email` | `website` | `city`, `country` | `address.region`, `address.postalCode` | |
| Realtor.com listings | `sHnBuiJqdMAuJaKBA` | $0.003 | — (property) | — | — | — | `street`, `city`, `state`, `zipCode` | `person.name`, `phones[0].value`, `advertisers[]` | Contacts are the listing agent/office, only in nested fields; `phones` have no `e164` |
| Realtor.com agents | `COl3n39gGUFZ52Whc` | see Store | `name` | `phone` | — | `website`, `officeWebsite` | `officeCity`, `officeState`, `officeZip` | `emails[]` (featured agents only) | Flat office fields are the agent's office, not home address |

## Copy-paste paths

| Want | Clay / JMESPath (0-based) | Make (1-based) | n8n node column |
|---|---|---|---|
| First phone, E.164 | `phones[0].e164` | `{{N.phones[1].e164}}` | `leadPhone` |
| First email | `emails[0].value` | `{{N.emails[1].value}}` | `leadEmail` |
| Website | `web.website` | `{{N.web.website}}` | `leadWebsite` |
| City | `address.locality` | `{{N.address.locality}}` | `leadCity` |
| State / region | `address.region` | `{{N.address.region}}` | `leadRegion` |
| ZIP / postal code | `address.postalCode` | `{{N.address.postalCode}}` | `leadPostalCode` |
| Contact name | `person.name` | `{{N.person.name}}` | `leadContactName` |

Exceptions: US permits phone `phones[0]` (string) or `contractor.phone`; Google Maps address `addressParts.*`; Realtor.com listings phone `phones[0].value`.

## Gaps found (for the Actor owners, not fixed here)

1. US permits returns `phones` and `web` as string arrays while the other nine use objects. A consumer that expects `phones[0].e164` gets nothing.
2. Google Maps uses `address` (string) + `addressParts` (object) where the others use `address` (object).
3. Thomasnet masks phones by default (`redactPhones: true`), so a default run gives no dialable number.
4. No Actor input marks any field as `required`, so Make/Clay show every input as optional. An empty input starts the example run and is billed.
5. Hub channel coverage: x402/apihub entries are missing for kompass-com and indiamart-com; apimarket lists only thomasnet, kompass, globalsources, indiamart and europages.
