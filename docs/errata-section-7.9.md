# Suggested editorial corrections to section 7.9

Draft note for submission through the GS1 change process. It lists places in
section 7.9 of the GS1 General Specifications, Release 26.0 (ratified January
2026, pages 544 to 548), where the wording is loose or a cross-reference
points to the wrong place.

None of these points changes the result of any calculation. In every case the
worked example in the same subsection shows the intended behaviour, and the
implementation in this repository follows the worked examples.

| # | Location | Current text | Issue | Suggested correction |
| --- | --- | --- | --- | --- |
| 1 | 7.9.4, calculation step 4 | "Take the result and search for the same number in the weighted product row of Table 7-17." | Table 7-17 is the worked example and has no weighted product row to search. The example's own step 4 uses the weighting factor 5- table. | Replace "Table 7-17" with "Table 7-13 (weighting factor 5-)". |
| 2 | 7.9.2, Table 7-10 title and heading | "Weighting factor 2" | The introduction to 7.9.2 lists the factors as "2-, 3, 5+ and 5-", and Tables 7-14 to 7-17 assign "2-". The table that defines it is the only place that omits the minus sign. | Rename Table 7-10 and its heading row to "Weighting factor 2-". |
| 3 | 7.9.5, calculation step 7a | "Ck = C1 * 32 + C2, (C1, C2 are the assigned reference values for Table 7-18)" | C1 and C2 range from 0 to 31 and are looked up in the check character table, Table 7-19, as the summary rows of Figure 7-15 state. Table 7-18 is the 82-character input table. | Replace "Table 7-18" with "Table 7-19". |
| 4 | 7.9.5, calculation step 7 | "determine the GMN check character using the following" | The same check character pair is required for HIDRI, AI (8014), in section 3.9.14, and the section title refers to alphanumeric keys in general. | Replace "the GMN check character" with "the check character pair". |
| 5 | 7.9.5, Figure 7-15, summary totals | "Remainder of MOD 1021 Sum weighted assigned values multiplied by 32" | The value shown (17) is the remainder after dividing the MOD 1021 result by 32, that is Ck MOD 32. Nothing is multiplied by 32. | Reword to "Remainder of MOD 1021 sum of weighted assigned values divided by 32". |
| 6 | 7.9.3 and 7.9.4 compared with section 2.1 | 7.9 says "check digit" for the price/weight field; section 2.1 says "price verifier digit" and "measure verifier digit", and Table 2-29 says "price check digit". | Three names are used for the same digit, and 7.9.3 and 7.9.4 do not mention the verifier digit terms a reader arrives with from section 2.1. | Add a sentence to 7.9.2 stating that this check digit is the price verifier digit or measure verifier digit referred to in section 2.1. |

One smaller typographical point: in Table 7-8 the second multiplier is printed
as "X1" with a capital X, where every other multiplier uses a lower-case "x".

## How these were found

Each worked example in section 7.9 was recomputed from the published tables
while building this repository's test vectors (`vectors/test-vectors.json`).
All four examples reproduce exactly:

| Subsection | Example | Result |
| --- | --- | --- |
| 7.9.1, Table 7-9 | 37610425002123456 | check digit 9 |
| 7.9.3, Table 7-15 | 2875 | check digit 9 |
| 7.9.4, Table 7-17 | 14685 | check digit 6 |
| 7.9.5, Figure 7-15 | 1987654Ad4X4bL5ttr2310c | check character pair 2K |
