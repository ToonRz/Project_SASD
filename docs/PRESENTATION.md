# Webboard App — เอกสารนำเสนอ (SASD โจทย์ C)

เว็บบอร์ดให้ผู้ใช้ตั้งกระทู้ (**Topic**) และแสดงความเห็น (**Comment**) แบบ Reddit / Pantip
ไม่มีระบบสมาชิก: ผู้ใช้พิมพ์ชื่อตัวเอง (**Author**) ตอนเขียน

| Layer | Technology | ทำในโปรเจกต์นี้ |
| --- | --- | --- |
| Presentation | React + Vite + TypeScript | ✅ (โจทย์ให้เป็น optional) |
| Domain | ASP.NET Core Web API (.NET 10) | ✅ |
| Data Access | Entity Framework Core 10 + Npgsql | ✅ |
| Database | PostgreSQL 17 | ✅ |

นำเสนอ: Friday 4 December 2026, 13:00

## Contents

1. [Use Case Diagram & Use Case Text](#1-use-case-diagram--use-case-text)
2. [C4 Container Diagram](#2-c4-container-diagram)
3. [ER Diagram (Table Design)](#3-er-diagram-table-design)
4. [REST API](#4-rest-api)

---

## 1. Use Case Diagram & Use Case Text

### 1.1 Use Case Diagram

```mermaid
flowchart LR
    user(["👤 ผู้ใช้ (User)<br/>ไม่มีบัญชี"])

    subgraph system["Webboard App"]
        direction TB
        uc1(["UC-01 ดูรายการกระทู้"])
        uc2(["UC-02 กรองกระทู้ตามห้อง / Tag"])
        uc3(["UC-03 ค้นหากระทู้"])
        uc4(["UC-04 อ่านกระทู้และความเห็น"])
        uc5(["UC-05 ตั้งกระทู้"])
        uc6(["UC-06 เขียนความเห็น"])
        uc7(["UC-07 ตอบกลับความเห็น (Reply)"])
        uc8(["UC-08 ดูรายการห้องและ Tag"])
    end

    user --- uc1
    user --- uc3
    user --- uc4
    user --- uc5
    user --- uc6
    user --- uc8
    uc2 -. "«extend»" .-> uc1
    uc7 -. "«extend»" .-> uc6
```

- มี Actor เดียวคือ **ผู้ใช้** ไม่ต้องสมัครหรือ login แค่พิมพ์ชื่อตอนเขียน
- ไม่มี use case แก้ไขหรือลบกระทู้และความเห็น (อยู่นอกขอบเขต)

### 1.2 Use Case Text

#### UC-05 ตั้งกระทู้ (FR-TOPIC-001, FR-ROOM-002, FR-TAG-001)

| หัวข้อ | รายละเอียด |
| --- | --- |
| Actor | ผู้ใช้ |
| Precondition | ผู้ใช้พิมพ์ชื่อในช่อง "ชื่อผู้ใช้" ด้านบนแล้ว (ไม่ต้อง login) — ยังไม่ตั้งชื่อ ปุ่มจะกดไม่ได้ |
| Main flow | 1. ผู้ใช้กด "+ ตั้งกระทู้"<br>2. ระบบแสดงฟอร์ม พร้อมรายการห้อง<br>3. ผู้ใช้กรอกหัวข้อ, เนื้อหา, เลือกห้อง และใส่ Tag (ไม่ใส่ก็ได้)<br>4. ผู้ใช้กดปุ่ม "ตั้งกระทู้"<br>5. ระบบตรวจข้อมูล บันทึกกระทู้ และสร้าง Tag ที่ยังไม่มี<br>6. ระบบพาไปหน้ากระทู้ที่เพิ่งสร้าง |
| Alternative flow | 3a. ไม่เลือกห้อง → ระบบใส่ห้อง "ทั่วไป" ให้ |
| Exception flow | 5a. ชื่อว่างหรือยาวเกิน 30 ตัวอักษร, หัวข้อว่างหรือเกิน 200, เนื้อหาว่าง, ห้องไม่มีอยู่, Tag เกิน 5 อันหรือยาวเกิน 30 → ระบบตอบ `400` บอก field ที่ผิด และไม่บันทึกอะไร |
| Postcondition | มีกระทู้ใหม่ในห้องที่เลือก แสดงบนสุดของรายการ |

#### UC-06 เขียนความเห็น (FR-COMMENT-001…003)

| หัวข้อ | รายละเอียด |
| --- | --- |
| Actor | ผู้ใช้ |
| Precondition | ผู้ใช้เปิดหน้ากระทู้อยู่ และตั้งชื่อผู้ใช้ด้านบนแล้ว |
| Main flow | 1. ผู้ใช้พิมพ์ข้อความในช่องความเห็น<br>2. ผู้ใช้กด "ส่งความเห็น"<br>3. ระบบบันทึกความเห็นพร้อมเวลา (UTC)<br>4. ความเห็นใหม่แสดงท้ายรายการ (เรียงเก่า → ใหม่) |
| Exception flow | 2a. ชื่อหรือข้อความไม่ถูกต้อง → `400`<br>2b. กระทู้ถูกลบหรือไม่มีอยู่ → `404` |
| Postcondition | จำนวนความเห็นของกระทู้เพิ่มขึ้น 1 |

#### UC-07 ตอบกลับความเห็น (FR-REPLY-001…003) — «extend» UC-06

| หัวข้อ | รายละเอียด |
| --- | --- |
| Actor | ผู้ใช้ |
| Precondition | กระทู้มีความเห็นอย่างน้อย 1 อัน |
| Main flow | 1. ผู้ใช้กด "ตอบกลับ" ใต้ความเห็น<br>2. ผู้ใช้พิมพ์ข้อความแล้วกด "ส่งคำตอบกลับ"<br>3. ระบบบันทึกเป็น Comment ที่มี `parentCommentId` ชี้ไปที่ความเห็นแม่<br>4. Reply แสดงซ้อนอยู่ใต้ความเห็นแม่ |
| Exception flow | 3a. ความเห็นแม่ไม่ได้อยู่ในกระทู้เดียวกัน → `400` |
| Postcondition | มี Reply ใหม่ใต้ความเห็นแม่ |

#### UC-01 ดูรายการกระทู้ / UC-02 กรอง / UC-03 ค้นหา (FR-TOPIC-002, FR-ROOM-003, FR-TAG-002, FR-SEARCH-001…002)

| หัวข้อ | รายละเอียด |
| --- | --- |
| Actor | ผู้ใช้ |
| Main flow | 1. ผู้ใช้เปิดหน้าแรก<br>2. ระบบแสดงกระทู้ทั้งหมด เรียงใหม่ → เก่า พร้อมห้อง, ชื่อผู้เขียน, เวลา, จำนวนความเห็น และ Tag |
| Alternative flow | 2a. ผู้ใช้เลือกห้อง → แสดงเฉพาะกระทู้ในห้องนั้น<br>2b. ผู้ใช้กด Tag → แสดงเฉพาะกระทู้ที่มี Tag นั้น<br>2c. ผู้ใช้พิมพ์คำค้น → แสดงกระทู้ที่มีคำนั้นในหัวข้อหรือเนื้อหา (ใช้ร่วมกับ 2a, 2b ได้) |
| Exception flow | ไม่มีกระทู้ตรงเงื่อนไข → แสดงรายการว่าง |

#### UC-04 อ่านกระทู้และความเห็น (FR-TOPIC-003)

| หัวข้อ | รายละเอียด |
| --- | --- |
| Actor | ผู้ใช้ |
| Main flow | 1. ผู้ใช้คลิกกระทู้<br>2. ระบบแสดงหัวข้อ, เนื้อหา, ห้อง, Tag และความเห็นทั้งหมด โดย Reply ซ้อนใต้ความเห็นแม่ |
| Exception flow | 1a. กระทู้ไม่มีอยู่ → API ตอบ `404` และหน้าเว็บแสดงข้อความ error |

---

## 2. C4 Container Diagram

```mermaid
C4Container
    title Webboard App — Container Diagram

    Person(user, "ผู้ใช้", "คนทั่วไป ไม่มีบัญชี พิมพ์ชื่อเองตอนเขียน")

    System_Boundary(webboard, "Webboard App") {
        Container(spa, "Web App", "React, Vite, TypeScript", "Presentation Layer: แสดงรายการกระทู้, ฟอร์มตั้งกระทู้, ความเห็นและ Reply")
        Container(api, "Webboard.Api", "ASP.NET Core Web API (.NET 10)", "Domain Layer: Controllers → Services, ตรวจ input, business rules, แปลง Entity เป็น DTO")
        Container(dal, "Webboard.DataAccess", "EF Core 10 + Npgsql (class library)", "Data Access Layer: DbContext, Entities, Fluent API mapping, Migrations")
        ContainerDb(db, "Database", "PostgreSQL 17", "ตาราง topic, comment, room, tag, topic_tag")
    }

    Rel(user, spa, "ใช้งานผ่านเบราว์เซอร์", "HTTPS")
    Rel(spa, api, "เรียก /api/...", "JSON / REST")
    Rel(api, dal, "เรียก method ใน C#", "project reference")
    Rel(dal, db, "อ่าน/เขียนข้อมูล", "SQL / Npgsql")
```

กฎที่ทำให้เส้นแบ่ง layer ชัด (รายละเอียดใน [ADR-layered-architecture](architecture/decisions/ADR-layered-architecture.md)):

1. Web App คุยกับระบบผ่าน `/api/...` เท่านั้น ไม่ต่อฐานข้อมูลตรง
2. `Webboard.Api` reference `Webboard.DataAccess` ทางเดียว compiler จึงกันไม่ให้ Data Access เรียกกลับขึ้นมา
3. Controller เรียก Service, มีแค่ Service ที่ใช้ `DbContext`
4. API ตอบเป็น DTO (`record`) ไม่ส่ง Entity ของ EF ออกไปตรงๆ

> Webboard.DataAccess เป็น class library ที่รันอยู่ใน process เดียวกับ Webboard.Api (ไม่ใช่ server แยก) แต่แยก project เพื่อแบ่ง layer ให้ชัด

---

## 3. ER Diagram (Table Design)

### 3.1 ER Diagram

```mermaid
erDiagram
    ROOM  ||--o{ TOPIC     : "contains"
    TOPIC ||--o{ COMMENT   : "has"
    COMMENT |o--o{ COMMENT : "replies to"
    TOPIC ||--o{ TOPIC_TAG : ""
    TAG   ||--o{ TOPIC_TAG : ""

    ROOM {
        integer id PK
        varchar(50) name UK
        varchar(200) description
        varchar(20) color
        varchar(30) icon
        varchar(50) sticker "nullable"
    }
    TOPIC {
        integer id PK
        integer room_id FK "default 1"
        varchar(30) author_name
        varchar(200) title
        text body
        timestamptz created_at
    }
    COMMENT {
        integer id PK
        integer topic_id FK
        integer parent_comment_id FK "nullable = Reply"
        varchar(30) author_name
        text body
        timestamptz created_at
    }
    TAG {
        integer id PK
        varchar(30) name UK "lowercase"
    }
    TOPIC_TAG {
        integer topic_id PK, FK
        integer tag_id PK, FK
    }
```

### 3.2 Table Design

ชื่อตารางและคอลัมน์เป็น snake_case · เวลาเก็บเป็น UTC (`timestamptz`) · ทุกคอลัมน์ NOT NULL ยกเว้นที่ระบุ

**`room`** — ห้องสำหรับแบ่งกระทู้ (seed ไว้ 6 ห้องผ่าน migration)

| Column | Type | Constraint | ความหมาย |
| --- | --- | --- | --- |
| `id` | integer | PK, identity | |
| `name` | varchar(50) | UNIQUE | ชื่อห้อง เช่น ทั่วไป, เทคโนโลยี |
| `description` | varchar(200) | | คำอธิบายห้อง |
| `color` | varchar(20) | | ชื่อสีที่ UI ใช้ |
| `icon` | varchar(30) | | ชื่อไอคอนที่ UI ใช้ |
| `sticker` | varchar(50) | NULL ได้ | ข้อความป้ายเล็กของห้อง |

**`topic`** — กระทู้

| Column | Type | Constraint | ความหมาย |
| --- | --- | --- | --- |
| `id` | integer | PK, identity | |
| `room_id` | integer | FK → `room.id`, DEFAULT 1, ON DELETE RESTRICT | ห้องของกระทู้ |
| `author_name` | varchar(30) | | ชื่อที่ผู้ใช้พิมพ์ (1–30 ตัวอักษรหลัง trim) |
| `title` | varchar(200) | | หัวข้อ |
| `body` | text | | เนื้อหา |
| `created_at` | timestamptz | INDEX | เวลาที่สร้าง (UTC) |

**`comment`** — ความเห็น และ Reply (Reply คือแถวที่มี `parent_comment_id`)

| Column | Type | Constraint | ความหมาย |
| --- | --- | --- | --- |
| `id` | integer | PK, identity | |
| `topic_id` | integer | FK → `topic.id`, ON DELETE CASCADE | กระทู้ที่ความเห็นนี้อยู่ |
| `parent_comment_id` | integer | NULL ได้, FK → `comment.id`, ON DELETE CASCADE | ความเห็นแม่ (NULL = ความเห็นปกติ) |
| `author_name` | varchar(30) | | ชื่อที่ผู้ใช้พิมพ์ |
| `body` | text | | ข้อความ |
| `created_at` | timestamptz | INDEX (`topic_id`, `created_at`) | เวลาที่เขียน (UTC) |

**`tag`** — Tag ของกระทู้

| Column | Type | Constraint | ความหมาย |
| --- | --- | --- | --- |
| `id` | integer | PK, identity | |
| `name` | varchar(30) | UNIQUE | ชื่อ Tag แบบตัวพิมพ์เล็ก ไม่มี `#` และใช้ `-` แทนช่องว่าง |

**`topic_tag`** — ตารางเชื่อม many-to-many ระหว่าง `topic` กับ `tag`

| Column | Type | Constraint | ความหมาย |
| --- | --- | --- | --- |
| `topic_id` | integer | PK, FK → `topic.id`, ON DELETE CASCADE | |
| `tag_id` | integer | PK, FK → `tag.id`, ON DELETE CASCADE | |

เหตุผลของการออกแบบ:
- **ไม่มีตารางผู้ใช้:** ชื่อผู้เขียนเก็บในแถวของ `topic` และ `comment` เลย ([ADR-username-identity](architecture/decisions/ADR-username-identity.md))
- **Reply ไม่ใช่ตารางแยก:** เป็น `comment` ที่ชี้ไปหาแม่ด้วย `parent_comment_id` (self-reference) จึงซ้อนกันได้หลายชั้นด้วยตารางเดียว
- **Topic กับ Tag เป็น many-to-many:** กระทู้มีได้หลาย Tag, Tag เดียวใช้ได้หลายกระทู้ จึงต้องมี `topic_tag`
- **ลบกระทู้ → ความเห็นและ Reply หายตาม (CASCADE)** ส่วนห้องที่ยังมีกระทู้ลบไม่ได้ (RESTRICT)

---

## 4. REST API

Base URL: `/api` · รับและตอบเป็น JSON แบบ camelCase · ไม่มี endpoint ที่ต้อง login
ตอน dev ดูและลองยิงได้ที่ Swagger UI `http://localhost:5001/swagger`

### 4.1 Endpoints

| Method | URL | ความหมาย | Success | Error |
| --- | --- | --- | --- | --- |
| `GET` | `/api/topics` | ดูรายการกระทู้ทั้งหมด เรียงใหม่ → เก่า | `200` | — |
| `GET` | `/api/topics?roomId=3` | ดูเฉพาะกระทู้ในห้อง 3 | `200` | — |
| `GET` | `/api/topics?tag=react` | ดูเฉพาะกระทู้ที่มี Tag `react` | `200` | — |
| `GET` | `/api/topics?q=postgres` | ค้นกระทู้ที่มีคำนี้ในหัวข้อหรือเนื้อหา | `200` | — |
| `GET` | `/api/topics/{id}` | ดูกระทู้เดียว พร้อม Tag และความเห็นทั้งหมด | `200` | `404` ไม่มีกระทู้ |
| `POST` | `/api/topics` | ตั้งกระทู้ใหม่ | `201` + header `Location` | `400` ข้อมูลไม่ถูกต้อง |
| `POST` | `/api/topics/{id}/comments` | เขียนความเห็น หรือ Reply (ถ้าส่ง `parentCommentId`) | `201` | `400` ข้อมูลผิด / แม่อยู่คนละกระทู้ · `404` ไม่มีกระทู้ |
| `GET` | `/api/rooms` | ดูรายการห้อง พร้อมจำนวนกระทู้ | `200` | — |
| `GET` | `/api/tags` | ดูรายการ Tag พร้อมจำนวนกระทู้ | `200` | — |

`roomId`, `tag` และ `q` ใส่พร้อมกันได้ เช่น `/api/topics?roomId=3&tag=react&q=hooks`

ใช้แค่ `GET` กับ `POST` เพราะระบบไม่มีการแก้ไขหรือลบ (`PUT` / `DELETE` อยู่นอกขอบเขต)

### 4.2 ตัวอย่าง request / response

**ตั้งกระทู้**

```http
POST /api/topics
Content-Type: application/json

{
  "authorName": "somchai",
  "title": "เริ่มเรียน React ควรเริ่มจากอะไรดี",
  "body": "อยากได้แนวทางสำหรับมือใหม่ครับ",
  "roomId": 3,
  "tags": ["react", "#มือใหม่"]
}
```

```http
HTTP/1.1 201 Created
Location: /api/topics/12

{
  "id": 12,
  "roomId": 3,
  "roomName": "เทคโนโลยี",
  "roomColor": "honey",
  "title": "เริ่มเรียน React ควรเริ่มจากอะไรดี",
  "bodyExcerpt": "อยากได้แนวทางสำหรับมือใหม่ครับ",
  "authorName": "somchai",
  "createdAt": "2026-12-04T06:00:00Z",
  "commentCount": 0,
  "tags": ["react", "มือใหม่"]
}
```

**ตอบกลับความเห็น (Reply)**

```http
POST /api/topics/12/comments
Content-Type: application/json

{ "authorName": "suda", "body": "เริ่มจาก tutorial บนเว็บ react.dev ได้เลย", "parentCommentId": 30 }
```

```http
HTTP/1.1 201 Created
Location: /api/topics/12

{ "id": 31, "topicId": 12, "parentCommentId": 30, "authorName": "suda", "body": "เริ่มจาก tutorial บนเว็บ react.dev ได้เลย", "createdAt": "2026-12-04T06:05:00Z" }
```

**Error — ข้อมูลไม่ถูกต้อง**

ทุก error ตอบเป็น Problem Details ([RFC 9457](https://www.rfc-editor.org/rfc/rfc9457)) แบบ `application/problem+json`:

```http
HTTP/1.1 400 Bad Request
Content-Type: application/problem+json

{
  "title": "One or more validation errors occurred.",
  "status": 400,
  "errors": { "Tags": ["A topic can have at most 5 tags."] }
}
```

### 4.3 Request flow ตัวอย่าง: เขียนความเห็น

1. **Web App** ส่ง `POST /api/topics/12/comments` พร้อม `{ authorName, body }`
2. **Controller** ตรวจ input: ชื่อ 1–30 ตัวอักษร, ข้อความไม่ว่าง (ผิด → `400`)
3. **Service** เช็กว่ากระทู้ 12 มีอยู่ (ไม่มี → `404`) ถ้าเป็น Reply เช็กว่าความเห็นแม่อยู่กระทู้เดียวกัน (ไม่ใช่ → `400`)
4. **Service** สร้าง Entity `Comment` ใส่เวลา UTC แล้วเรียก `SaveChangesAsync()`
5. **EF Core** แปลงเป็น `INSERT INTO comment ...` ส่งไป PostgreSQL
6. **Controller** แปลง Entity เป็น `CommentDto` แล้วตอบ `201 Created`
