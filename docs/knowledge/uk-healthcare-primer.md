# UK healthcare primer

The domain background that the sessions assume. Session 1 covers "NHS vs private, PMI" and
Session 4 covers the codes and clinical safety; this is the short version to read beforehand.
Details that matter for a check are marked "confirm in Session N".

## How care is paid for

- **NHS**: the National Health Service, funded by tax and free at the point of use. A patient
  normally reaches a specialist through a **referral** from their **GP** (general practitioner, the
  family doctor).
- **Private**: the patient pays, either themselves (**self-pay**) or through **PMI**, private
  medical insurance, often provided by an employer. Insurers usually have to **pre-authorise**
  treatment, which produces an authorisation code that the provider quotes when billing.
- The same clinician and the same patient can appear in both worlds. An intake system has to record
  who is paying for *this* episode of care. In FHIR that is a `Coverage` resource.

**Intake** is everything between "a referral arrived" and "the patient is in front of a clinician":
identify the patient, check cover, triage, collect questionnaires, book an appointment. That is the
flow this pet project builds.

## NHS number

The unique patient identifier in England, Wales and the Isle of Man.

- Ten digits, displayed as `3 3 4` (for example `999 000 0018`), stored without spaces.
- The tenth digit is a **check digit** using the Modulus 11 algorithm:
  1. Multiply the first nine digits by the weights 10, 9, 8, 7, 6, 5, 4, 3, 2 and add the results.
  2. Take the remainder after dividing by 11, and subtract it from 11.
  3. If the result is 11, the check digit is 0. If it is 10, the number is invalid. Otherwise the
     result is the check digit.
- Worked example for `999000001?`: 9×10 + 9×9 + 9×8 + 0 + 0 + 0 + 0 + 0 + 1×2 = 245.
  245 mod 11 = 3. 11 − 3 = 8. So `9990000018` is valid.
- **Numbers starting `999` are reserved for testing** and are never issued to real people. Every
  NHS number in this repo must come from that range.
- FHIR identifier system: `https://fhir.nhs.uk/Id/nhs-number`.

A valid check digit only means the number is well formed. It does not prove the number belongs to
this patient; that takes a lookup against the national demographics service (PDS), which is out of
scope here.

## Organisations

NHS organisations and many private providers are identified by an **ODS code** (Organisation Data
Service), for example a GP practice code. FHIR identifier system:
`https://fhir.nhs.uk/Id/ods-organization-code`.

## Clinical vocabularies

- **SNOMED CT**: the mandated clinical terminology in the NHS. Every concept has a numeric code.
  Used for referral reasons, diagnoses and procedures. The UK has its own edition with extra
  concepts. System URI: `http://snomed.info/sct`.
- **LOINC**: codes for observations and for standard questionnaires and their items. System URI:
  `http://loinc.org`.
- **UK Core**: the UK's FHIR R4 profiles, published by HL7 UK. They say, for example, how an NHS
  number must be represented on a Patient. Browse them on
  [Simplifier](https://simplifier.net/hl7fhirukcorer4).

## Clinical safety and data protection

Software that influences care is treated as a potential source of patient harm.

- **DCB0129**: the NHS standard for clinical risk management that applies to the *manufacturer* of
  a health IT system.
- **DCB0160**: the matching standard for the *organisation that deploys and uses* it.
- Both require a named **Clinical Safety Officer** (CSO), who is a registered clinician, and a
  **hazard log**: a living list of what could go wrong, how bad and how likely it is, and what
  reduces the risk. Example hazard: "a referral is attached to the wrong patient because matching
  ignored the NHS number". Milestone 4 starts a hazard log for this project.
- **UK GDPR** and the Data Protection Act 2018: health data is "special category" data with
  stricter rules. A **DPO** (Data Protection Officer) oversees compliance. This is the reason for
  the "synthetic data only, nothing real in prompts" rule.

Confirm in Session 4: which parts of DCB0129 the Chimera team expects developers to take part in.

## Mental health questionnaires

Both are short, standard, self-reported questionnaires. Each item is scored 0 to 3 ("not at all" to
"nearly every day") and the total is the sum.

| | PHQ-9 | GAD-7 |
|---|---|---|
| Measures | Depression severity | Anxiety severity |
| Items | 9 | 7 |
| Total range | 0–27 | 0–21 |
| Bands | 0–4 minimal, 5–9 mild, 10–14 moderate, 15–19 moderately severe, 20–27 severe | 0–4 minimal, 5–9 mild, 10–14 moderate, 15–21 severe |

**PHQ-9 item 9** asks about thoughts of self-harm. Any answer above zero is a safety flag whatever
the total score. That is the "item 9 rule makes the Task urgent" requirement in milestone 8.

Confirm in Session 8: the LOINC codes for each questionnaire and its items, and the exact bands
Chimera uses.

## HL7 v2 (week 5)

The older messaging standard that most hospital systems still speak. Messages are lines of text
called segments, with fields separated by `|`:

```
MSH|^~\&|SENDER|HOSP|RECEIVER|CLINIC|202611301000||ADT^A04|MSG0001|P|2.5
PID|1||9990000018^^^NHS||TESTPATIENT^ALEX||19900412|M
```

**ADT** (admit, discharge, transfer) messages carry patient demographics and movements. `MSH` is the
header, `PID` the patient. Milestone 10 maps one ADT message to a FHIR Patient.

## Check yourself

1. What is the difference between self-pay and PMI, and which FHIR resource records it?
2. Compute the check digit for the nine digits `999000002`.
3. Why does a valid check digit not prove you have the right patient?
4. Who needs DCB0129 and who needs DCB0160?
5. A PHQ-9 total is 6 but item 9 is scored 1. What should happen?
