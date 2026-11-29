# SPEC: Webboard MVP — Topic และ Comment

Status: Approved 2026-10-31 (narawichswu)
Date: 2026-10-30
Board: [webboard-mvp-to-do/tasks.md](../to-do/webboard-mvp-to-do/tasks.md)
Requirements: FR-TOPIC-001…004, FR-COMMENT-001…003, NFR-001…005 ([SPECREQUIREMENT](../../docs/SPECREQUIREMENT.md))
Design: [ARCHITECTURE.md](../../docs/ARCHITECTURE.md), [ADR-layered-architecture](../../docs/architecture/decisions/ADR-layered-architecture.md)
Identity: [ADR-username-identity](../../docs/architecture/decisions/ADR-username-identity.md) — ไม่มีบัญชี ผู้ใช้พิมพ์ `authorName` เอง (แก้ spec นี้เมื่อ 2026-11-28 ตาม SPECREQUIREMENT Change Record)

## 1. เป้าหมาย

1. มี solution .NET ที่ build และ test ได้ ตามโครงสร้าง ARCHITECTURE §4
2. User ดูรายการกระทู้และเปิดอ่านกระทู้พร้อมความเห็นได้ และตั้งกระทู้/เขียนความเห็นได้โดยพิมพ์ชื่อตัวเอง (`authorName`) — ผ่าน REST API ตาม ARCHITECTURE §7
3. มีหน้าเว็บ (Presentation Layer) ที่ใช้ API ข้างบนได้ครบ

ไม่ทำใน spec นี้: Reply, Tag, Room (Optional — spec แยกเมื่อจะทำ), การแก้ไข/ลบ, pagination

## 2. การตัดสินใจ

| # | เรื่อง | ตัดสิน | ที่มา |
| --- | --- | --- | --- |
| D1 | โครงสร้าง solution | `src/Webboard.Api` (Domain), `src/Webboard.DataAccess` (Data Access), `tests/Webboard.Api.Tests` — Api อ้าง DataAccess ทางเดียว | ADR-layered-architecture D2 |
| D2 | Primary key | `int` identity ทุกตาราง | ง่ายพอสำหรับขนาดนี้; URL อ่านง่าย |
| D3 | ชื่อใน DB | snake_case ผ่าน `EFCore.NamingConventions`; ชื่อผู้เขียนเก็บใน `author_name varchar(30)` บน `topic` และ `comment` (ไม่มีตารางผู้ใช้) | TECHSTACK §2 |
| D4 | เวลา | `DateTime` แบบ UTC → `timestamptz`; Service ตั้ง `CreatedAt = DateTime.UtcNow` เสมอ | NFR-002 |
| D5 | Response | `record` DTO เท่านั้น (ดู §3) | ADR-layered-architecture D4 |
| D6 | Error | `AddProblemDetails()` + `[ApiController]` → 400 มี `errors` ตาม field | ARCHITECTURE §7 |
| D7 | Test | Integration test ยิง HTTP ผ่าน `WebApplicationFactory` เข้า PostgreSQL จริง (ฐาน `webboard_test`) ไม่ใช้ EF InMemory | InMemory ไม่บังคับ FK/constraint จึงซ่อน bug |
| D8 | ลำดับ | Topic ใหม่ → เก่า; Comment เก่า → ใหม่ | FR-TOPIC-002, FR-COMMENT-002 |
| D9 | ลบ Topic | `ON DELETE CASCADE` ไป comment (แม้ยังไม่มีการลบ) | ARCHITECTURE §6 |
| D10 | Dev database | `compose.yaml` รัน `postgres:17`; password มาจาก `.env` (gitignored) มี `.env.example` ให้ copy | NFR-004 |
| D11 | Test isolation | Integration test ทุก class อยู่ใน `[Collection("Database")]` (`ICollectionFixture<WebboardApiFactory>`) จึงไม่รันขนานบนฐานเดียวกัน; `WebboardApiFactory.ResetDatabaseAsync()` สั่ง `TRUNCATE … RESTART IDENTITY CASCADE` ทุกตารางใน EF model (ยกเว้น `__EFMigrationsHistory`) และ test class เรียกใน `IAsyncLifetime.InitializeAsync` | D7 — ฐาน `webboard_test` ใช้ร่วมกัน ถ้ารันขนานหรือไม่ล้างข้อมูล test จะ flaky |
| D12 | Test configuration | Secret ที่ test ต้องตั้งเองมีตัวเดียวคือ `ConnectionStrings:WebboardTest`; `WebboardApiFactory` ใช้ environment `Testing`; ถ้าไม่พบ `ConnectionStrings:WebboardTest` ให้ throw พร้อมข้อความที่บอกชื่อ key | NFR-004 — test ต้องรันได้ทั้งบนเครื่องที่ clone ใหม่และใน CI โดยไม่มี secret ใน repo |
| D13 | `parent_comment_id` | สร้างคอลัมน์ `comment.parent_comment_id` (nullable, FK → `comment(id)`, `ON DELETE CASCADE`) ใน migration ของ MVP เลย แต่ API ของ MVP ไม่รับค่านี้ — เป็น `null` เสมอ; spec ของ Reply ภายหลังเพิ่มแค่ฟิลด์ใน request และ validation | CLAUDE.md กฎข้อ 5, CONTEXT.md — `CommentDto` มี `ParentCommentId` อยู่แล้ว และไม่ต้อง migrate ตารางที่มีข้อมูลทีหลัง |
| D14 | Pagination | ไม่มีใน MVP — `GET /api/topics` คืน array ทั้งหมด ถ้าจะเพิ่มต้องเพิ่ม FR และ spec แยก (เปลี่ยนรูป response จึงเป็น breaking change) | ARCHITECTURE §8 จัด pagination เป็น Optional; ปิด Q2 |

## 3. Contracts

```csharp
// Webboard.Api/Dtos
public record TopicSummaryDto(int Id, string Title, string AuthorName, DateTime CreatedAt, int CommentCount);
public record TopicDetailDto(int Id, string Title, string Body, string AuthorName, DateTime CreatedAt, IReadOnlyList<CommentDto> Comments);
public record CommentDto(int Id, int TopicId, int? ParentCommentId, string AuthorName, string Body, DateTime CreatedAt);

public record CreateTopicRequest([Required, MaxLength(30)] string AuthorName, [Required, MaxLength(200)] string Title, [Required] string Body);
public record CreateCommentRequest([Required, MaxLength(30)] string AuthorName, [Required] string Body);
```

| Endpoint | Body | สำเร็จ | ผิดพลาด |
| --- | --- | --- | --- |
| `GET /api/topics` | — | `200 TopicSummaryDto[]` | — |
| `GET /api/topics/{id}` | — | `200 TopicDetailDto` | `404` |
| `POST /api/topics` | `{ authorName, title, body }` | `201 TopicSummaryDto` + `Location` | `400` |
| `POST /api/topics/{id}/comments` | `{ authorName, body }` | `201 CommentDto` + `Location` | `400`, `404` |

`AuthorName` คือชื่อที่ผู้ใช้พิมพ์มาใน request: Service ตัดช่องว่างหัวท้ายก่อน แล้วต้องยาว 1–30 ตัวอักษร — ว่าง, มีแต่ช่องว่าง หรือยาวเกิน → `400` มี `errors.AuthorName`; ไม่มีการยืนยันตัวตน (ADR-username-identity)

Configuration:

| Key | ที่อยู่ | ตัวอย่าง |
| --- | --- | --- |
| `ConnectionStrings:Webboard` | user-secrets (dev), env var (deploy) | `Host=localhost;Port=5432;Database=webboard;Username=webboard;Password=…` |
| `ConnectionStrings:WebboardTest` | user-secrets ของ test project (dev), env var `ConnectionStrings__WebboardTest` (CI) | `…;Database=webboard_test;…` |

## 4. Acceptance

- [ ] `dotnet build -warnaserror` และ `dotnet test` ผ่านบนเครื่องที่ clone ใหม่ หลังทำตาม README Quick start — clone ใหม่จาก GitHub ผ่าน 61/61 บนเครื่อง dev (2026-10-31) แต่ใช้ user-secrets ที่มีอยู่แล้ว — ยังไม่ได้ลองบนเครื่องใหม่ที่ทำตาม README ตั้งแต่ต้น
- [x] `dotnet ef database update` สร้างตาราง `topic`, `comment` ที่มี FK และ index ตาม ARCHITECTURE §6 — receipt ของ MVP-03 (`\d comment`, `\dt`); หลัง migration `RemoveAuthUseAuthorName` ทั้งสองตารางมี `author_name varchar(30) not null` แทน FK ไปตารางผู้ใช้ — ยังไม่มี receipt
- [x] `GET /api/topics` เรียงใหม่ → เก่า พร้อม `commentCount` ถูกต้อง — `List_ReturnsTopicsNewestFirstWithCommentCount`
- [ ] `POST /api/topics` `authorName` ว่าง / มีแต่ช่องว่าง / ยาว 31 ตัว → `400` มี `errors.AuthorName`; Title ว่าง → `400` มี `errors.Title`; ถูกต้อง → `201` และ `authorName` = ชื่อที่ trim แล้ว — `TopicsApiTests` (test มีแล้ว ยังไม่มี receipt หลังตัด auth)
- [ ] `POST /api/topics/{id}/comments` `authorName` ไม่ถูกต้อง → `400` มี `errors.AuthorName`; ถูกต้อง → `201` และ `authorName` = ชื่อที่พิมพ์ — `CommentsApiTests` (ยังไม่มี receipt หลังตัด auth)
- [x] `POST /api/topics/999/comments` → `404` — `CommentsApiTests`
- [ ] หน้าเว็บ: ดูรายการ, เปิดกระทู้, พิมพ์ชื่อผู้ใช้, ตั้งกระทู้, เขียนความเห็น ได้ครบโดยไม่เรียกอะไรนอกจาก `/api/...` — flow เดิม (ก่อนตัด auth) ผ่านตาม receipt ของ MVP-06 และ TASK-ui-coffee-restyle-01; flow ใหม่ยังไม่มี receipt

## 5. Open questions

- ~~Q1 — Presentation Layer ใช้เทคโนโลยีอะไร~~ → ตัดสินแล้ว: React + Vite + TypeScript ([ADR-presentation-technology](../../docs/architecture/decisions/ADR-presentation-technology.md))
- ~~Q2 — ต้องมี pagination ของรายการกระทู้หรือไม่~~ → ตัดสินแล้วเป็น D14 (ไม่มีใน MVP)
