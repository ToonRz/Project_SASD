# TASK-MVP-04 — `GET/POST /api/topics`, `GET /api/topics/{id}`

**Status:** DONE
**Owner:** narawichswu (Claude)
**Depends on:** MVP-03
**Spec:** `task-plans/spec/spec-webboard-mvp.md` §2 D14, §3; FR-TOPIC-001…004
**Produces:** `TopicService`, `TopicsController`, DTO `TopicSummaryDto`, `TopicDetailDto`, `CommentDto`

> **หมายเหตุ (2026-11-28):** ส่วนที่เกี่ยวกับระบบสมาชิกในงานนี้ถูกถอดออกภายหลังตาม [ADR-username-identity](../../../docs/architecture/decisions/ADR-username-identity.md) — ผู้เขียนเป็น `authorName` ที่ผู้ใช้พิมพ์ใน request body ไฟล์นี้แก้ให้ตรงกับระบบปัจจุบันแล้ว ข้อความเดิมดูได้ใน git history

## Goal

User ดูรายการและรายละเอียดกระทู้ได้ และตั้งกระทู้ได้โดยพิมพ์ชื่อตัวเองเป็น `authorName` (trim แล้ว 1–30 ตัวอักษร)

## Exact files

- Create `src/Webboard.Api/Dtos/TopicDtos.cs`, `CommentDto.cs`
- Create `src/Webboard.Api/Services/TopicService.cs` — `ListAsync`, `GetAsync(id)`, `CreateAsync(request)` — trim `AuthorName` ก่อนบันทึก
- Create `src/Webboard.Api/Controllers/TopicsController.cs` — `POST` รับ `CreateTopicRequest(AuthorName, Title, Body)`; `AuthorName` ว่างหลัง trim → `400` มี `errors.AuthorName`
- Modify `src/Webboard.Api/Program.cs` — register `TopicService`
- Create `tests/Webboard.Api.Tests/TopicsApiTests.cs` — `[Collection("Database")]`

## Steps

- [x] เขียน test ที่ fail:
  - `GET /api/topics` → `200`, เรียงใหม่ → เก่า, `commentCount` ถูก
  - `GET /api/topics/999` → `404` problem+json
  - `POST /api/topics` ไม่มี `authorName`, ว่าง หรือมีแต่ช่องว่าง → `400` มี `errors.AuthorName`; `authorName` 31 ตัว → `400`
  - `POST` `Title` ว่าง → `400` มี `errors.Title`; Title 201 ตัว → `400`
  - `POST` ถูกต้อง → `201`, header `Location` = `/api/topics/{id}`, `authorName` = ชื่อที่พิมพ์หลัง trim
- [x] รันให้แดง
- [x] Implement Service (ใช้ `Select` เป็น DTO ใน query, ไม่ `ToList()` ก่อน project) และ Controller
- [x] รันให้เขียว + quality gates

## Verification

```sh
dotnet test --filter FullyQualifiedName~TopicsApiTests   # Passed! - Failed: 0
dotnet test                                               # Passed! - Failed: 0
```

## Commit

`feat(api): add topics endpoints`

Stage: `src/Webboard.Api/ tests/Webboard.Api.Tests/TopicsApiTests.cs`
