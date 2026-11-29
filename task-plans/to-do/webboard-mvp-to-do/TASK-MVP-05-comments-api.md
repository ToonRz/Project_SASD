# TASK-MVP-05 — `POST /api/topics/{id}/comments`

**Status:** DONE
**Owner:** narawichswu (Claude)
**Depends on:** MVP-04
**Spec:** `task-plans/spec/spec-webboard-mvp.md` §3; FR-COMMENT-001…003
**Produces:** `CommentService`, `CommentsController`; `GET /api/topics/{id}` คืน comments เรียงเก่า → ใหม่

> **หมายเหตุ (2026-11-28):** ส่วนที่เกี่ยวกับระบบสมาชิกในงานนี้ถูกถอดออกภายหลังตาม [ADR-username-identity](../../../docs/architecture/decisions/ADR-username-identity.md) — ผู้เขียนเป็น `authorName` ที่ผู้ใช้พิมพ์ใน request body ไฟล์นี้แก้ให้ตรงกับระบบปัจจุบันแล้ว ข้อความเดิมดูได้ใน git history

## Goal

User เขียนความเห็นในกระทู้ที่มีอยู่ได้โดยพิมพ์ชื่อตัวเองเป็น `authorName` และความเห็นแสดงในรายละเอียดกระทู้ตามลำดับเวลา

## Exact files

- Create `src/Webboard.Api/Services/CommentService.cs` — `CreateAsync(topicId, request)` — trim `AuthorName` ก่อนบันทึก
- Create `src/Webboard.Api/Controllers/CommentsController.cs` — route `api/topics/{topicId:int}/comments`
- Create `src/Webboard.Api/Dtos/CreateCommentRequest.cs` — `CreateCommentRequest(AuthorName, Body)`
- Modify `src/Webboard.Api/Program.cs` — register `CommentService`
- Create `tests/Webboard.Api.Tests/CommentsApiTests.cs` — `[Collection("Database")]`

## Steps

- [x] เขียน test ที่ fail:
  - `authorName` ไม่มี / ว่าง / มีแต่ช่องว่าง / ยาวเกิน 30 → `400` มี `errors.AuthorName`
  - Topic 999 → `404`
  - `Body` ว่าง → `400` มี `errors.Body`
  - ถูกต้อง → `201`, `authorName` = ชื่อที่พิมพ์, `parentCommentId` เป็น `null`
  - เขียนสองความเห็นแล้ว `GET /api/topics/{id}` คืนเรียงเก่า → ใหม่ และ `commentCount` ใน `GET /api/topics` = 2
- [x] รันให้แดง
- [x] Implement: Service เช็ก `Topics.AnyAsync` ก่อน insert
- [x] รันให้เขียว + quality gates

## Verification

```sh
dotnet test --filter FullyQualifiedName~CommentsApiTests   # Passed! - Failed: 0
dotnet test                                                 # Passed! - Failed: 0
```

## Commit

`feat(api): add comments endpoint`

Stage: `src/Webboard.Api/ tests/Webboard.Api.Tests/CommentsApiTests.cs`
