# OA4 - drivers on the «Günlük / aylıq tabel» (owner Q395 a + note, 2026-11-30)

Owner: Q395 a (`docs/questions/OPEN-2026-11-19.md` «### Q395»): a driver's worked days are counted (backend figure,
AN-275), position «Sürücü»; note: a driver may be a day / hour paid worker or a monthly staff member, count both.
Vault: the driver is an employee with `isDriver` and `payMode` MONTHLY | DAILY | HOURLY
(`sources/uploads/agri/texniki-hesabat/03-modullar/3.10-registry.md:155`).

Seed drivers: Elnur Məmmədov `emp-f1-3` HOURLY (`src/mocks/fieldWork.ts:486-500`), Kamran Əliyev `emp-f1-4` DAILY
(`:501-515`), Tural Həsənov `emp-f2-2` MONTHLY on f2 (`:528-544`). The only completed driver line is Sİ-007
(Elnur, 20.10, `:856-895`); Sİ-011 / Sİ-014 / Sİ-013 are pending. The current month (2026-11) has no completed driver
line in the seed: the tests and the live run add them.

Mock = backend stand-in: `attendanceReport` (`src/mocks/attendance.ts:263-431`); the view only shows
`isDriver` / `workDays` / `workCount` (`src/features/field-work/components/AttendanceView.tsx:83-92`, `:277-313`).

| #   | Input / state                                                                    | Expected result                                                                                                     | Source                                                        |
| --- | -------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| D-1 | MONTHLY driver (Tural, f2) drove 2 completed lines on 2 days of the month        | row shown; role «Sürücü»; «2 gün işdə»; «· 2 iş»; day marks worked on both days                                     | Q395 a + note; attendance.ts:326-358; AttendanceView.tsx:88   |
| D-2 | DAILY driver (Kamran, f1) drove 2 completed lines on the same day + 1 on another | «2 gün işdə» (distinct days), «· 3 iş» (lines), 2 day marks                                                         | Q395 a + note; attendance.ts:340, :347-348                    |
| D-3 | HOURLY driver (Elnur, f1) drove 1 completed line                                 | «1 gün işdə», «· 1 iş», role «Sürücü»                                                                               | Q395 a; attendance.ts:326-327 (also LF3 tests on October)     |
| D-4 | Driver came on the attendance day and drove that day                             | came + worked mark on the day; no «təyinatsız» badge for that day; day row lists him as worked                      | Q404; attendance.ts:328-333, :353; AttendanceView.tsx:307-311 |
| D-5 | Driver with no line in the month (came today in the seed record)                 | row kept (every live person, attendance.ts:337); «0 gün işdə» grey, «· 0 iş»; came-day + unassigned badge as before | attendance.ts:335-353; AttendanceView.tsx:296-311             |
| D-6 | A pending (not completed) line with the driver                                   | not counted: days / entries unchanged                                                                               | attendance.ts:229, :270-273                                   |
| D-7 | Phone 390                                                                        | the row wraps (figures under the name), no page overflow                                                            | AttendanceView.tsx:283-284; live run                          |

Result (2026-11-30): confirmation, no code change. `src/test/oa4DriverTabel.test.tsx` (8 tests) passed on the
current code; with the driver clause of `worksOn` (`attendance.ts:327`) removed by hand, 6 of 8 failed (D-1 .. D-4 and
both UI tests), then green again after the revert. Live run (`scripts/parity/s3-bw/out/oa4-app-1280.txt`, `-390.txt`,
2026-11, lines added into the page's mock db): Kamran «Sürücü · 1 gün gəlib · 2 gün işdə · 3 iş» (no unassigned),
Elnur «Sürücü · 1 gün gəlib · 1 gün işdə · 1 iş · 1 gün təyinatsız» (drove 29.11, came 30.11), Tural (f2)
«Sürücü · 1 gün gəlib · 2 gün işdə · 2 iş»; no /v1 answer >= 400, no console error, no overflow at either width; at
390 a row is 324 wide, 56-60 high (wrapped).
