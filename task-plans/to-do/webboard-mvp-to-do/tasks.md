# webboard-mvp — Topic และ Comment ผ่าน 3 layer

**Source spec:** [`task-plans/spec/spec-webboard-mvp.md`](../../spec/spec-webboard-mvp.md)
**Status of spec/board:** Approved 2026-10-31 (narawichswu)

## Goal

Solution .NET ที่ build/test ได้, PostgreSQL ที่สร้างด้วย EF Core Migrations, REST API ของ Topic/Comment และหน้าเว็บที่ใช้ API นั้น ตาม Acceptance ใน spec §4

## Global constraints

- กฎ layer ตาม [ARCHITECTURE §3](../../../docs/ARCHITECTURE.md#3-กฎการพึ่งพา-dependency-rules): Controller → Service → `DbContext`; response เป็น DTO
- ชื่อผู้เขียนคือ `authorName` ที่ผู้ใช้พิมพ์ใน request body (trim แล้ว 1–30 ตัวอักษร) — ไม่มีบัญชีหรือการยืนยันตัวตน ([ADR-username-identity](../../../docs/architecture/decisions/ADR-username-identity.md))
- Integration test ใช้ PostgreSQL จริง (`webboard_test`) ไม่ใช้ EF InMemory
- Integration test ทุก class อยู่ใน `[Collection("Database")]` และเรียก `ResetDatabaseAsync()` ก่อนแต่ละ test ([spec](../../spec/spec-webboard-mvp.md) D11); secret ที่ test ต้องตั้งมีแค่ `ConnectionStrings:WebboardTest` (D12)
- Schema เปลี่ยนผ่าน `dotnet ef migrations add` เท่านั้น
- Stage เฉพาะ path ที่ task ระบุ ห้าม `git add -A`

## Task table

| Task | Title | Depends on | Owner | Status |
| --- | --- | --- | --- | --- |
| [MVP-01](TASK-MVP-01-solution-skeleton.md) | Solution, projects, OpenAPI, ProblemDetails, test project | — | narawichswu (Claude) | DONE |
| [MVP-02](TASK-MVP-02-database-dbcontext.md) | PostgreSQL ผ่าน compose, `WebboardDbContext`, test fixture | MVP-01 | narawichswu (Claude) | DONE |
| [MVP-03](TASK-MVP-03-topic-comment-entities.md) | Entity `Topic`, `Comment` + migration | MVP-02 | narawichswu (Claude) | DONE |
| [MVP-04](TASK-MVP-04-topics-api.md) | `GET/POST /api/topics`, `GET /api/topics/{id}` | MVP-03 | narawichswu (Claude) | DONE |
| [MVP-05](TASK-MVP-05-comments-api.md) | `POST /api/topics/{id}/comments` | MVP-04 | narawichswu (Claude) | DONE |
| [MVP-06](TASK-MVP-06-presentation.md) | หน้าเว็บ: รายการ, กระทู้, ชื่อผู้ใช้, ตั้งกระทู้, ความเห็น | MVP-05 | narawichswu (Claude) | DONE |

## Dependency order

```text
MVP-01 ─► MVP-02 ─► MVP-03 ─► MVP-04 ─► MVP-05 ─► MVP-06
```

## Gates that outrank task status

- Controller เรียก `DbContext` ตรง หรือคืน Entity เป็น response → reject
- Request ของ Topic/Comment ไม่ตรวจ `authorName` (ว่างหลัง trim หรือยาวเกิน 30 ต้องได้ `400`) → reject
- Test ผ่านเพราะใช้ EF InMemory แทน PostgreSQL → reject
- มี connection string ที่มี password ใน `appsettings*.json` หรือไฟล์ที่ commit → reject
- Migration ที่ merge แล้วถูกแก้ → reject

## Receipts

_(เพิ่มเมื่อ task เสร็จ: คำสั่งจริง + output จริง)_

> **หมายเหตุ (2026-11-28):** receipt ด้านล่างบันทึกก่อนตัดระบบสมาชิก จึงยังมีตาราง/ขั้นตอน/secret ของระบบนั้นอยู่ — ส่วนนั้นถูกถอดออกภายหลังตาม [ADR-username-identity](../../../docs/architecture/decisions/ADR-username-identity.md) (migration `RemoveAuthUseAuthorName`) receipt เป็นผลจริง ณ วันนั้นจึงไม่แก้ และยังไม่มี receipt ใหม่หลังตัด

### MVP-01 — DONE (narawichswu (Claude), 2026-10-31)

Test แดงก่อน: `UnknownRoute_ReturnsProblemDetails404` fail (`Expected: "application/problem+json"` / `Actual: null`), แล้วเขียวหลังเพิ่ม `AddProblemDetails()` + `UseStatusCodePages()`

```text
$ dotnet --list-sdks
10.0.403 [C:\Program Files\dotnet\sdk]
$ dotnet tool restore
Restore was successful.
$ dotnet build -warnaserror
Build succeeded.
    0 Warning(s)
    0 Error(s)
$ dotnet test
Passed!  - Failed:     0, Passed:     2, Skipped:     0, Total:     2 - Webboard.Api.Tests.dll (net10.0)
$ dotnet format --verify-no-changes
(exit 0)
```

### MVP-02 — DONE (narawichswu (Claude), 2026-10-31)

Test แดงก่อน: build ล้มเพราะยังไม่มี `WebboardDbContext` / `WebboardApiFactory` (CS0234, CS0246) แล้วเขียวหลัง implement

```text
$ docker compose up -d db
 Container project_sasd-db-1 Started
$ docker compose exec db psql -U webboard -lqt | cut -d'|' -f1 | grep -w webboard_test
webboard_test
$ dotnet user-secrets list --project tests/Webboard.Api.Tests
ConnectionStrings:WebboardTest = Host=localhost;Port=5433;Username=webboard;Password=***;Database=webboard_test
$ dotnet build -warnaserror
Build succeeded.
    0 Warning(s)
    0 Error(s)
$ dotnet test
Passed!  - Failed:     0, Passed:     4, Skipped:     0, Total:     4 - Webboard.Api.Tests.dll (net10.0)
$ dotnet format --verify-no-changes
(exit 0)
$ git check-ignore .env
.env
```

หมายเหตุ: เครื่องนี้มี PostgreSQL ของ Windows ฟังพอร์ต 5432 อยู่แล้ว จึงเพิ่ม `POSTGRES_PORT` (default `5432`) ใน `compose.yaml` และใช้ `5433` ใน `.env` ของเครื่องนี้
### MVP-03 — DONE (narawichswu (Claude), 2026-10-31)

Test แดงก่อน: build ล้มเพราะยังไม่มี `Topic` / `Comment` (CS0246) แล้วเขียวหลังเพิ่ม entity + migration

```text
$ dotnet ef migrations add AddTopicAndComment --project src/Webboard.DataAccess --startup-project src/Webboard.Api
Done.
$ dotnet ef database update --project src/Webboard.DataAccess --startup-project src/Webboard.Api
Done.
$ docker compose exec db psql -U webboard -c '\d comment'
Foreign-key constraints:
    "fk_comment_comment_parent_comment_id" FOREIGN KEY (parent_comment_id) REFERENCES comment(id) ON DELETE CASCADE
    "fk_comment_topics_topic_id" FOREIGN KEY (topic_id) REFERENCES topic(id) ON DELETE CASCADE
    "fk_comment_users_user_id" FOREIGN KEY (user_id) REFERENCES app_user(id) ON DELETE RESTRICT
$ dotnet build -warnaserror
Build succeeded.
    0 Warning(s)
    0 Error(s)
$ dotnet test
Passed!  - Failed:     0, Passed:    47, Skipped:     0, Total:    47 - Webboard.Api.Tests.dll (net10.0)
$ dotnet format --verify-no-changes
(exit 0)
```

หมายเหตุ: `dotnet ef` ต้องการ `DataProtection__KeysPath` และ `Jwt__SigningKey` ใน environment (ตั้งชั่วคราวใน shell); `dotnet format` แปลง line ending ของ migration ที่ generate เป็น LF

### MVP-04 — DONE (narawichswu (Claude), 2026-10-31)

Test แดงก่อน: `dotnet test --filter FullyQualifiedName~TopicsApiTests` → `Failed: 8, Passed: 1, Total: 9` (ยังไม่มี endpoint) แล้วเขียวหลัง implement `TopicService` + `TopicsController`

```text
$ dotnet build -warnaserror
Build succeeded.
    0 Warning(s)
    0 Error(s)
$ dotnet test --filter FullyQualifiedName~TopicsApiTests
Passed!  - Failed:     0, Passed:     9, Skipped:     0, Total:     9 - Webboard.Api.Tests.dll (net10.0)
$ dotnet test
Passed!  - Failed:     0, Passed:    56, Skipped:     0, Total:    56 - Webboard.Api.Tests.dll (net10.0)
$ dotnet format --verify-no-changes
(exit 0)
```

### MVP-05 — DONE (narawichswu (Claude), 2026-10-31)

Test แดงก่อน: `dotnet test --filter FullyQualifiedName~CommentsApiTests` → `Failed: 4, Passed: 1, Total: 5` (ยังไม่มี route) แล้วเขียวหลัง implement `CommentService` + `CommentsController`

```text
$ dotnet build -warnaserror
Build succeeded.
    0 Warning(s)
    0 Error(s)
$ dotnet test --filter FullyQualifiedName~CommentsApiTests
Passed!  - Failed:     0, Passed:     5, Skipped:     0, Total:     5 - Webboard.Api.Tests.dll (net10.0)
$ dotnet test
Passed!  - Failed:     0, Passed:    61, Skipped:     0, Total:    61 - Webboard.Api.Tests.dll (net10.0)
$ dotnet format --verify-no-changes
(exit 0)
```

หมายเหตุ: `Location` ของ `POST /api/topics/{id}/comments` ชี้ `/api/topics/{id}` เพราะ MVP ไม่มี endpoint อ่าน comment เดี่ยว

### MVP-06 — DONE (narawichswu (Claude), 2026-10-31)

Test แดงก่อน: `npx vitest run` → `Test Files 2 failed (2) / Tests no tests` (ยังไม่มี `./client`, `App` — import resolve ไม่ได้) แล้วเขียวหลัง implement หน้าเว็บ

```text
$ npm ci --prefix src/webboard-web
$ npm run lint --prefix src/webboard-web
> eslint . --max-warnings 0
(0 problems)
$ npm run typecheck --prefix src/webboard-web
> tsc -b --noEmit
(no errors)
$ npm test --prefix src/webboard-web
 Test Files  2 passed (2)
      Tests  16 passed (16)
$ npm run build --prefix src/webboard-web
✓ 129 modules transformed.
dist/assets/index-DWpwjAqx.js   292.76 kB │ gzip: 93.69 kB
✓ built in 186ms
$ grep -rn "dangerouslySetInnerHTML\|localStorage\|sessionStorage" src/webboard-web/src
(no output, exit 1)
$ dotnet build -warnaserror
    0 Warning(s)
    0 Error(s)
$ dotnet test
Passed!  - Failed:     0, Passed:    61, Skipped:     0, Total:    61 - Webboard.Api.Tests.dll (net10.0)
$ dotnet format --verify-no-changes
(exit 0)
```

เดินด้วยมือในเบราว์เซอร์ (Browser pane ของ Claude desktop; `dotnet run --project src/Webboard.Api` + `npm run dev`, เปิด `http://localhost:5173`):

| ขั้น | ผล |
| --- | --- |
| สมัคร `webui01` (`/register`) | `201` → พาไป `/login` |
| login → `/login/2fa` | แสดง QR (`<img data:image/png>`) และ `sharedKey` (`twoFactorSetupRequired: true`) |
| คำนวณรหัส TOTP จาก `sharedKey` ด้วยสคริปต์ node RFC 6238 ในเครื่อง แล้วกรอก | `/api/auth/2fa/verify` → เข้าสู่ระบบ เห็น "สวัสดี Web UI" และฟอร์มตั้งกระทู้ |
| ตั้งกระทู้หัวข้อ `<script>alert(1)</script>` เนื้อหา `body <b>bold?</b>` | พาไป `/topics/1`; หัวข้อและเนื้อหาแสดงเป็นข้อความ ไม่มี alert ไม่มี `<b>` |
| เขียนความเห็น | ความเห็นขึ้นในกระทู้ทันที เวลาแสดงเป็นเวลาท้องถิ่น (15:24) |
| logout แล้วเปิด `/topics/1` | ฟอร์มตั้งกระทู้และฟอร์มความเห็นหาย เหลือ "เข้าสู่ระบบเพื่อแสดงความเห็น" |
| Network (`performance` resource entries ของ fetch) | ทุกอันขึ้นต้น `/api/` (`register`, `login`, `2fa/setup`, `2fa/verify`, `topics`, `topics/1`, `topics/1/comments`); `localStorage`/`sessionStorage` ว่าง (0, 0) |

ข้อจำกัด: ไม่ได้สแกน QR ด้วยแอป Authenticator บนมือถือจริง (ทำใน sandbox นี้ไม่ได้) — พิสูจน์ด้วยรหัสที่คำนวณจาก `sharedKey` ที่หน้าเว็บแสดงแล้ว API ยอมรับ ส่วนภาพ QR ยังไม่ได้ยืนยันด้วยกล้อง และหลังแก้ให้เรียก `2fa/setup` ครั้งเดียวใน StrictMode (ตอนเดินมือเรียกสองครั้ง) ยังไม่ได้เดิน flow สมัครใหม่ซ้ำ — มี test ครอบ QR/`sharedKey` แล้ว

ข้อสังเกต / ส่วนที่ต่างจากข้อความใน task:

- Mock `docs/mockups/webboard-layers.html` ใช้พาเลตต์ teal (`--pres: #0B7A64`) / น้ำเงินเทา ไม่ใช่ "coffee" — ยกพาเลตต์และ layout จาก mock ตามจริง รวมโหมดมืด
- MSW 3 ไม่มี `onUnhandledRequest` แล้ว; ใช้ `server.listen({ onUnhandledFrame: 'error' })` แทน (ผลเท่ากัน)
- TypeScript ปัก `~6.0.3` ไม่ใช่ 7 ที่ Vite template มาให้ เพราะ `typescript-eslint` 8.72 รองรับ `<6.1`; template ใช้ oxlint แต่ task กำหนด ESLint จึงถอด oxlint
- `401` ตอนเรียกด้วย MFA token (รหัส 2FA ผิด) แสดงข้อความ error บนหน้า ไม่ลบ token/พาไป `/login`; กฎ "401 → ลบ token แล้วไป `/login`" ใช้กับ access token (API ตอบ `401 Invalid or already used code.` สำหรับรหัสผิด)
- `npm install` รายงาน 12 moderate vulnerabilities จาก dev dependency (`npm audit`) — ยังไม่ได้แก้
- รัน `dotnet run` ต้องมี `Jwt:SigningKey` (สุ่ม base64 32 bytes) และ `DataProtection:KeysPath` (โฟลเดอร์นอก repo) ใน user-secrets ของ `src/Webboard.Api` — ตั้งให้แล้วบนเครื่องนี้
