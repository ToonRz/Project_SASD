# Webboard — Architecture

เอกสารนี้อธิบายว่าระบบแบ่งเป็นส่วนไหน แต่ละส่วนรับผิดชอบอะไร และข้อมูลไหลผ่านอย่างไร
อ่านคู่กับ [SPECREQUIREMENT.md](SPECREQUIREMENT.md) (ต้องทำอะไร) และ [TECHSTACK.md](TECHSTACK.md) (ใช้อะไรทำ)
เหตุผลที่เลือกโครงสร้างนี้อยู่ใน [ADR-layered-architecture.md](architecture/decisions/ADR-layered-architecture.md)
ดูตัวอย่างการทำงานแบบคลิกได้ที่ [mockups/webboard-layers.html](mockups/webboard-layers.html) — ข้อมูลอยู่ในหน่วยความจำของหน้าเว็บ ไม่ได้ต่อ API หรือฐานข้อมูลจริง

## Contents

1. [ภาพรวม](#1-ภาพรวม)
2. [Layer และหน้าที่](#2-layer-และหน้าที่)
3. [กฎการพึ่งพา (Dependency Rules)](#3-กฎการพึ่งพา-dependency-rules)
4. [โครงสร้าง Repository](#4-โครงสร้าง-repository)
5. [Request Flow](#5-request-flow)
6. [Data Model](#6-data-model)
7. [REST API](#7-rest-api)
8. [Feature Pillars (MVP / Optional)](#8-feature-pillars-mvp--optional)

---

## 1. ภาพรวม

```
┌─────────────────────────────┐
│  Presentation Layer         │   UI (เลือกเทคโนโลยีได้อิสระ)
└──────────────┬──────────────┘
               │  HTTP + JSON (REST)
┌──────────────▼──────────────┐
│  Domain Layer               │   ASP.NET Core Web API
│  Controllers → Services     │   validation + business rules
└──────────────┬──────────────┘
               │  method call (C#)
┌──────────────▼──────────────┐
│  Data Access Layer          │   Entity Framework Core
│  DbContext / Entities       │   mapping + migrations
└──────────────┬──────────────┘
               │  SQL (Npgsql)
┌──────────────▼──────────────┐
│  Database: PostgreSQL       │
└─────────────────────────────┘
```

## 2. Layer และหน้าที่

| Layer | ทำ | ไม่ทำ |
| --- | --- | --- |
| **Presentation** | แสดงผล, รับ input, เรียก REST API, escape ข้อความก่อนแสดง | ไม่ต่อฐานข้อมูล, ไม่เก็บ business rule ที่ต้องเชื่อถือได้ (validation ฝั่ง UI เป็นแค่ UX) |
| **Domain** (ASP.NET) | กำหนด endpoint, ตรวจ input (รวม `authorName` 1–30 ตัวอักษรหลัง trim), บังคับ business rule (เช่น Reply ต้องอยู่ Topic เดียวกับแม่), แปลง Entity ↔ DTO, คืน HTTP status ที่ถูกต้อง | ไม่เขียน SQL เอง, ไม่ส่ง Entity ของ EF ออกไปเป็น response ตรงๆ, ไม่ยืนยันตัวตนผู้เขียน (ไม่มีบัญชี — ดู [ADR-username-identity](architecture/decisions/ADR-username-identity.md)) |
| **Data Access** (EF Core) | `DbContext`, Entity class, การ map ตาราง (Fluent API), Migrations | ไม่มี business rule, ไม่รู้จัก HTTP |
| **Database** | เก็บข้อมูล, บังคับ constraint (FK, NOT NULL, unique) | — |

## 3. กฎการพึ่งพา (Dependency Rules)

ทิศทางเดียวจากบนลงล่าง — layer ล่างไม่รู้จัก layer บน

1. `Presentation → Domain` ผ่าน HTTP เท่านั้น (ไม่ share code)
2. `Webboard.Api` (Domain) อ้างอิง `Webboard.DataAccess` ได้; **ห้ามกลับทาง**
3. Controller เรียก Service; Service เรียก `DbContext` — Controller ไม่แตะ `DbContext` ตรง
4. Response ทุกตัวเป็น DTO (`record`) ไม่ใช่ Entity — กัน navigation property วนลูป และกันข้อมูลที่ไม่ควรออก
5. Constraint สำคัญต้องอยู่ทั้งใน Domain (ตอบ `400` ที่อ่านรู้เรื่อง) และใน Database (กันข้อมูลเสียถ้าโค้ดพลาด)

## 4. โครงสร้าง Repository

> โครงสร้างที่วางแผนไว้ — ปรับเมื่อสร้าง solution จริงและอัปเดตเอกสารนี้ใน PR เดียวกัน

```
Project_SASD/
  Webboard.sln
  src/
    Webboard.Api/            Domain Layer — ASP.NET Core Web API
      Controllers/           TopicsController, CommentsController, RoomsController, TagsController
      Services/              TopicService, CommentService, RoomService, TagService (business rules)
      Dtos/                  request/response records
      Program.cs             DI, routing, error handling
    Webboard.DataAccess/     Data Access Layer — EF Core
      Entities/              Topic, Comment, Room, Tag, TopicTag
      Configurations/        IEntityTypeConfiguration<T> (Fluent API)
      Migrations/            สร้างด้วย dotnet ef เท่านั้น ห้ามแก้มือ
      WebboardDbContext.cs
    webboard-web/            Presentation Layer — React + Vite + TypeScript (ADR-presentation-technology)
  tests/
    Webboard.Api.Tests/      unit + integration tests ของ Domain Layer
  docs/
```

## 5. Request Flow

ตัวอย่าง: เขียน Comment (FR-COMMENT-001)

1. **Presentation** ส่ง `POST /api/topics/42/comments` body `{ "authorName": "somchai", "body": "..." }`
2. **Controller** รับ request — model validation (`authorName` 1–30 ตัวอักษรหลัง trim, `body` บังคับ) ไม่ผ่าน → `400` (FR-TOPIC-004 รูปแบบเดียวกัน)
3. **Service** เช็กว่า Topic 42 มีอยู่ — ไม่มี → `404` (FR-COMMENT-003)
4. **Service** สร้าง `Comment` entity, ตั้ง `AuthorName` จาก body (trim แล้ว) และ `CreatedAt = DateTime.UtcNow`, เรียก `SaveChangesAsync()`
5. **Data Access** (EF Core) แปลงเป็น `INSERT` ไป PostgreSQL
6. **Controller** แปลง entity เป็น `CommentDto` แล้วตอบ `201 Created` พร้อม header `Location`

## 6. Data Model

```mermaid
erDiagram
    ROOM  ||--o{ TOPIC     : contains
    TOPIC ||--o{ COMMENT   : has
    COMMENT |o--o{ COMMENT : "replies to"
    TOPIC ||--o{ TOPIC_TAG : ""
    TAG   ||--o{ TOPIC_TAG : ""

    TOPIC {
        int id PK
        string author_name "varchar(30), not null — Author"
        string title "≤ 200, not null"
        string body "not null"
        timestamptz created_at "UTC"
        int room_id FK "not null, default 1 (ทั่วไป)"
    }
    COMMENT {
        int id PK
        int topic_id FK "not null"
        string author_name "varchar(30), not null — Author"
        int parent_comment_id FK "nullable — Reply"
        string body "not null"
        timestamptz created_at "UTC"
    }
    TAG {
        int id PK
        string name "varchar(30), unique, lowercase"
    }
    TOPIC_TAG {
        int topic_id PK,FK
        int tag_id PK,FK
    }
    ROOM {
        int id PK
        string name "varchar(50), unique"
        string description "varchar(200)"
        string color "varchar(20) — ชื่อสีของ UI"
        string icon "varchar(30) — ชื่อไอคอนของ UI"
        string sticker "varchar(50), nullable"
    }
```

- MVP สร้าง `TOPIC` และ `COMMENT` (คอลัมน์ `parent_comment_id` มีตั้งแต่ตอนนั้น — [spec-webboard-mvp](../task-plans/spec/spec-webboard-mvp.md) D13); migration `AddRoomsAndTags` เพิ่ม `ROOM`, `TAG`, `TOPIC_TAG` และ `topic.room_id` แล้ว API เริ่มรับ `parentCommentId`
- **Room** มี 6 ห้องที่ seed มากับ migration (id 1–6: ทั่วไป, การเรียน, เทคโนโลยี, อาหาร, ท่องเที่ยว, ดนตรี) ยังไม่มี API สร้างห้อง — Topic ทุกอันอยู่ห้องเดียว ถ้าไม่ระบุคือห้อง 1; ลบ Room ที่ยังมี Topic ไม่ได้ (`ON DELETE RESTRICT`)
- ไม่มีตารางผู้ใช้: ชื่อผู้เขียนคือ `author_name` ที่ผู้ใช้พิมพ์เอง เก็บตรงในแถวของ `topic` / `comment` (migration `RemoveAuthUseAuthorName` ย้ายข้อมูลเดิมมาและลบตารางผู้ใช้เก่า — ดู [ADR-username-identity](architecture/decisions/ADR-username-identity.md))
- **Reply** ไม่ใช่ตารางแยก — คือ `COMMENT` ที่มี `parent_comment_id` (ดู [CONTEXT.md](../CONTEXT.md))
- `TOPIC ↔ TAG` เป็น many-to-many ผ่านตารางเชื่อม `topic_tag` (entity `TopicTag` เขียนเอง, PK คู่ `topic_id, tag_id`) — ลบ Topic หรือ Tag จะลบแถวเชื่อมตาม
- ชื่อ Tag ถูก normalize ก่อนเก็บ: trim, ตัด `#` นำหน้า, ช่องว่างเป็น `-`, ตัวพิมพ์เล็ก; Topic หนึ่งมีได้ไม่เกิน 5 Tag, แต่ละอันไม่เกิน 30 ตัวอักษร; Tag ที่ยังไม่มีจะถูกสร้างใหม่ตอนสร้าง Topic
- ลบ Topic → ลบ Comment ตาม และลบ Comment → ลบ Reply ของมันตาม (`ON DELETE CASCADE` ทั้งคู่) — แม้ MVP จะยังไม่มีการลบ ก็ตั้งไว้ให้ข้อมูลไม่ค้าง

## 7. REST API

Base path: `/api` · รูปแบบ JSON แบบ camelCase · Swagger UI ที่ `/swagger` ตอน dev

ไม่มี endpoint ที่ต้องยืนยันตัวตน — ทุก `POST` ส่ง `authorName` (1–30 ตัวอักษรหลัง trim) มาใน body

| Method | Path | Body | FR | ผลลัพธ์ |
| --- | --- | --- | --- | --- |
| `GET` | `/api/topics` | — | FR-TOPIC-002 | `200` รายการ `TopicSummaryDto` (ใหม่ → เก่า) |
| `GET` | `/api/topics?roomId={id}` | — | FR-ROOM-003 | `200` เฉพาะ Topic ใน Room นั้น |
| `GET` | `/api/topics?tag={name}` | — | FR-TAG-002 | `200` เฉพาะ Topic ที่มี Tag นั้น (ชื่อ normalize แบบเดียวกับตอนเก็บ) |
| `GET` | `/api/topics?q={text}` | — | FR-SEARCH-001 | `200` ค้นคำใน Title หรือ Body (ไม่สนตัวพิมพ์, `ILIKE`) |
| `POST` | `/api/topics` | `{ authorName, title, body, roomId?, tags? }` | FR-TOPIC-001, FR-ROOM-002, FR-TAG-001, FR-TAG-004 | `201` Topic ที่สร้าง · `400` ถ้า input ผิด, Room ไม่มี, Tag เกิน 5 หรือยาวเกิน 30 |
| `GET` | `/api/topics/{id}` | — | FR-TOPIC-003 | `200` `TopicDetailDto` (Topic + Tags + Comments ทั้งหมดแบบแบน เรียงตามเวลา) · `404` |
| `POST` | `/api/topics/{id}/comments` | `{ authorName, body }` | FR-COMMENT-001 | `201` Comment · `400` · `404` |
| `POST` | `/api/topics/{id}/comments` | `{ authorName, body, parentCommentId }` | FR-REPLY-001 | `201` · `400` ถ้าแม่อยู่คนละ Topic |
| `GET` | `/api/rooms` | — | FR-ROOM-001 | `200` รายการ `RoomDto` (ชื่อ, คำอธิบาย, สี, ไอคอน, sticker, จำนวน Topic) |
| `GET` | `/api/tags` | — | FR-TAG-003 | `200` รายการ `TagDto` (ชื่อ, จำนวน Topic) |

query `roomId`, `tag`, `q` ของ `GET /api/topics` ใช้ร่วมกันได้ · Comments ใน `TopicDetailDto` ส่งมาแบบแบนพร้อม `parentCommentId` — UI ประกอบเป็นต้นไม้เอง

**Error contract:** ทุก error ตอบเป็น [RFC 9457 Problem Details](https://www.rfc-editor.org/rfc/rfc9457) (`application/problem+json`) ซึ่ง ASP.NET Core สร้างให้ผ่าน `AddProblemDetails()` — validation error มี `errors` แยกตาม field

## 8. Feature Pillars (MVP / Optional)

แต่ละ pillar แบ่ง 2 ระดับ:
- **MVP** — ต้องมีจึงจะผ่าน requirement ขั้นต่ำ
- **Optional** — ทำเพิ่มเมื่อ MVP เสร็จและผ่านการทดสอบแล้ว

### 8.1 Topic
- **MVP** — สร้าง, ดูรายการ, ดูรายละเอียด ✅
- **Optional** — ค้นหาคำใน Title/Body ✅, กรองตาม Tag/Room ✅, แบ่งหน้า (pagination) ยังไม่ทำ

### 8.2 Comment
- **MVP** — เขียน Comment ใน Topic, แสดงเรียงตามเวลา ✅
- **Optional** — Reply ซ้อนกัน ✅ (แนะนำจำกัดความลึกที่ UI เช่น 3 ชั้น เพื่ออ่านง่าย)

### 8.3 Organization (Tag / Room)
- **Optional** — Tag หลายอันต่อ Topic (สูงสุด 5) ✅, Room หนึ่งอันต่อ Topic ✅ (ห้องตายตัว 6 ห้อง ยังสร้างเพิ่มผ่าน API ไม่ได้)

### 8.4 อื่นๆ (ยังไม่อยู่ในขอบเขต — ดู SPECREQUIREMENT §2.3)
- แก้ไข-ลบโพสต์, โหวต/like, real-time update
