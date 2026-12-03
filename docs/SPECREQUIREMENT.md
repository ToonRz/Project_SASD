# Webboard — Specification & Requirements

> เอกสารนี้บอกว่า **ระบบต้องทำอะไร** ส่วน **โครงสร้างระบบ** อยู่ใน [ARCHITECTURE.md](ARCHITECTURE.md)
> และ **เทคโนโลยีที่ใช้** อยู่ใน [TECHSTACK.md](TECHSTACK.md) ศัพท์ทั้งหมดใช้ตาม [CONTEXT.md](../CONTEXT.md)

## Table of Contents

1. [Project Overview](#1-project-overview)
2. [Scope and Goals](#2-scope-and-goals)
3. [Personas](#3-personas)
4. [Functional Requirements](#4-functional-requirements)
5. [Non-Functional Requirements](#5-non-functional-requirements)
6. [Technology Constraints](#6-technology-constraints)
7. [Change Records](#7-change-records)

---

## 1. Project Overview

Webboard App (โจทย์ C) — เว็บบอร์ดให้ผู้ใช้ตั้งกระทู้และแสดงความคิดเห็น ตัวอย่างอ้างอิง: Reddit, Pantip

## 2. Scope and Goals

### 2.1 In Scope (MVP — Requirement ขั้นต่ำ)

- ตั้งกระทู้ (**Topic**) ได้
- เขียนความเห็น (**Comment**) ในกระทู้ได้

### 2.2 Optional (อาจเพิ่มเติม)

| ส่วนเสริม | FR | สถานะ |
| --- | --- | --- |
| ส่ง comment ย่อยภายใน comment (**Reply**) | §4.3 | ✅ ทำแล้ว |
| ใส่ **Tag** ให้กระทู้ | §4.4 | ✅ ทำแล้ว |
| Grouping กระทู้ หรือการแยกห้อง (**Room**) | §4.5 | ✅ ทำแล้ว (ห้องตายตัว 6 ห้อง) |
| ค้นหากระทู้ (**Search**) — ทีมเพิ่มเอง | §4.6 | ✅ ทำแล้ว |

อื่นๆ ตามที่ทีมออกแบบ — เพิ่มเป็น requirement ใหม่ในเอกสารนี้ก่อนลงมือทำ

### 2.3 Non-Goals (ตอนนี้)

- ระบบสมาชิก / การยืนยันตัวตน — ผู้ใช้พิมพ์ชื่อเอง ไม่ตรวจว่าเป็นใคร (ดู [ADR-username-identity](architecture/decisions/ADR-username-identity.md))
- การแก้ไข / ลบ กระทู้และความเห็น
- Real-time update (WebSocket) — หน้าเว็บโหลดใหม่เพื่อดูความเห็นล่าสุด

ถ้าจะทำข้อใดข้างบน ให้ย้ายขึ้นไปที่ §2.2 พร้อมเพิ่ม FR และ Change Record

## 3. Personas

| Persona | ต้องการ |
| --- | --- |
| ผู้ใช้ (User) — ไม่มีบัญชี | ดูรายการกระทู้, เลือกดูตามห้องหรือ Tag, ค้นหากระทู้, เปิดอ่านกระทู้และความเห็น, ตั้งกระทู้ (เลือกห้องและใส่ Tag), ตอบกระทู้, ตอบความเห็น โดยพิมพ์ชื่อตัวเอง (username) ตอนเขียน |

## 4. Functional Requirements

รหัส requirement ใช้รูปแบบ `FR-<AREA>-<NNN>` เพื่ออ้างอิงใน issue, PR และ test

### 4.1 Topic (FR-TOPIC) — MVP

| ID | Requirement |
| --- | --- |
| FR-TOPIC-001 | ผู้ใช้สร้าง Topic ได้ โดยพิมพ์ username เป็น `AuthorName` (บังคับ, ตัดช่องว่างหัวท้ายแล้ว 1–30 ตัวอักษร), กรอก `Title` (บังคับ, ≤ 200 ตัวอักษร) และ `Body` (บังคับ); ระบบไม่ตรวจว่าชื่อนั้นเป็นของใคร |
| FR-TOPIC-002 | ดูรายการ Topic ทั้งหมดได้ เรียงจากใหม่ไปเก่า แสดง Title, ชื่อ Author, เวลาที่สร้าง และจำนวน Comment |
| FR-TOPIC-003 | เปิดดู Topic เดียวพร้อม Comment ทั้งหมดของ Topic นั้นได้ |
| FR-TOPIC-004 | ข้อมูลไม่ครบหรือยาวเกินกำหนด → API ตอบ `400` พร้อมบอก field ที่ผิด และไม่บันทึกอะไรลงฐานข้อมูล |

### 4.2 Comment (FR-COMMENT) — MVP

| ID | Requirement |
| --- | --- |
| FR-COMMENT-001 | ผู้ใช้เขียน Comment ใน Topic ได้ โดยพิมพ์ username เป็น `AuthorName` (บังคับ, ตัดช่องว่างหัวท้ายแล้ว 1–30 ตัวอักษร) และกรอก `Body` (บังคับ); ข้อมูลไม่ครบหรือยาวเกิน → `400` |
| FR-COMMENT-002 | Comment ใน Topic เรียงจากเก่าไปใหม่ |
| FR-COMMENT-003 | เขียน Comment ใน Topic ที่ไม่มีอยู่ → API ตอบ `404` |

### 4.3 Reply (FR-REPLY) — Optional ✅

| ID | Requirement |
| --- | --- |
| FR-REPLY-001 | ผู้ใช้ตอบ Comment ได้ (สร้าง Comment ที่มี `ParentCommentId`) |
| FR-REPLY-002 | Reply ต้องอยู่ Topic เดียวกับ Comment แม่ ถ้าไม่ตรง → `400` |
| FR-REPLY-003 | หน้า Topic แสดง Reply ซ้อนอยู่ใต้ Comment แม่ |

### 4.4 Tag (FR-TAG) — Optional ✅

| ID | Requirement |
| --- | --- |
| FR-TAG-001 | ใส่ Tag ได้ไม่เกิน 5 อันตอนสร้าง Topic (ไม่ใส่ก็ได้); Tag ที่ยังไม่มีให้สร้างใหม่; ชื่อ Tag ถูกปรับก่อนเก็บ — ตัดช่องว่างหัวท้าย, ตัด `#` นำหน้า, ช่องว่างข้างในเป็น `-`, เป็นตัวพิมพ์เล็ก — Tag ซ้ำกันหลังปรับนับเป็นอันเดียว |
| FR-TAG-002 | กรองรายการ Topic ตาม Tag ได้ (ชื่อที่ใช้กรองถูกปรับแบบเดียวกับ FR-TAG-001) |
| FR-TAG-003 | ดูรายการ Tag ทั้งหมดพร้อมจำนวน Topic ของแต่ละ Tag ได้ |
| FR-TAG-004 | Tag เกิน 5 อัน หรือ Tag ใดยาวเกิน 30 ตัวอักษรหลังปรับ → `400` และไม่บันทึก Topic |

### 4.5 Room (FR-ROOM) — Optional ✅

| ID | Requirement |
| --- | --- |
| FR-ROOM-001 | ดูรายการ Room ได้ พร้อมคำอธิบายและจำนวน Topic ในแต่ละ Room |
| FR-ROOM-002 | สร้าง Topic ใน Room ที่เลือก; Topic หนึ่งอยู่ได้ Room เดียว; ไม่เลือก → อยู่ห้อง "ทั่วไป"; เลือก Room ที่ไม่มี → `400` |
| FR-ROOM-003 | ดูรายการ Topic เฉพาะใน Room ได้ |
| FR-ROOM-004 | Room เป็นชุดตายตัว 6 ห้องที่ตั้งไว้ในระบบ (ทั่วไป, การเรียน, เทคโนโลยี, อาหาร, ท่องเที่ยว, ดนตรี) — ผู้ใช้สร้าง แก้ หรือลบ Room ไม่ได้ |

### 4.6 Search (FR-SEARCH) — Optional ✅

| ID | Requirement |
| --- | --- |
| FR-SEARCH-001 | ค้นหา Topic ด้วยคำที่ปรากฏใน Title หรือ Body ได้ ไม่สนตัวพิมพ์เล็ก/ใหญ่ ผลเรียงจากใหม่ไปเก่า |
| FR-SEARCH-002 | ใช้การค้นหาร่วมกับการกรองตาม Room และ Tag ได้พร้อมกัน |

## 5. Non-Functional Requirements

| ID | Requirement |
| --- | --- |
| NFR-001 | Presentation Layer คุยกับระบบผ่าน REST API (JSON) เท่านั้น — ห้ามต่อฐานข้อมูลตรง |
| NFR-002 | เวลาเก็บเป็น UTC (`timestamptz`) แสดงผลเป็นเวลาท้องถิ่นที่ Presentation Layer |
| NFR-003 | ข้อความที่ผู้ใช้กรอกต้องแสดงผลแบบ escape (กัน XSS) และ query ทุกตัวผ่าน EF Core (กัน SQL injection) |
| NFR-004 | ห้ามมี secret (connection string จริง, password ของฐานข้อมูล, API key) ใน repository — ใช้ user-secrets หรือ environment variable |
| NFR-005 | Schema ของฐานข้อมูลเปลี่ยนผ่าน EF Core Migrations เท่านั้น |
| NFR-006 | Connection string และ password ของฐานข้อมูลห้ามปรากฏใน log, response หรือ error message |
| NFR-007 | Deploy นอกเครื่อง dev ต้องเป็น HTTPS เท่านั้น |

## 6. Technology Constraints

กำหนดโดยโจทย์ — เปลี่ยนไม่ได้:

| Layer | Technology |
| --- | --- |
| Presentation Layer | ใช้อะไรทำก็ได้ |
| Domain Layer | ASP.NET (REST API) |
| Data Access Layer | Entity Framework (EF) |
| Database | PostgreSQL |

## 7. Change Records

เมื่อแก้ requirement ที่ตกลงกันแล้ว ให้เพิ่มบันทึกใต้หัวข้อนี้ (ใหม่สุดอยู่บน):

```
#### Change Record — YYYY-MM-DD
- เปลี่ยนอะไร: FR-XXX-NNN ...
- เพราะอะไร: ...
```

#### Change Record — 2026-12-03
- เปลี่ยนอะไร: เพิ่ม FR-TAG-003, FR-TAG-004, FR-ROOM-004 และ §4.6 FR-SEARCH-001…002; ระบุรายละเอียด FR-TAG-001 (สูงสุด 5 อัน, วิธีปรับชื่อ), FR-ROOM-001 (คำอธิบาย + จำนวน Topic), FR-ROOM-002 (ห้องเริ่มต้น "ทั่วไป", Room ไม่มี → `400`); §2.2 เป็นตารางพร้อมสถานะ; persona เพิ่มการเลือกห้อง ใส่ Tag และค้นหา
- เพราะอะไร: commit e9702d6 ทำ Reply, Tag, Room และ Search เสร็จแล้ว แต่ Search ไม่มี FR รองรับ และกฎที่โค้ดบังคับจริง (จำนวน Tag, ห้องตายตัว, ห้องเริ่มต้น) ไม่ได้เขียนไว้ — บันทึกตามสิ่งที่ระบบทำอยู่

#### Change Record — 2026-11-28
- เปลี่ยนอะไร: auth removed — ลบ FR-AUTH-001…008 (§4.6) และ in-scope เรื่อง login; รวม persona Reader/Member เป็น User คนเดียว; FR-TOPIC-001 และ FR-COMMENT-001 ให้ผู้ใช้พิมพ์ username เป็น `AuthorName` (1–30 ตัวอักษรหลัง trim) แทนการอ่านจาก access token; NFR-004 ไม่มี JWT signing key / Data Protection key แล้ว; NFR-006 เหลือเรื่อง connection string/password ของฐานข้อมูล; Non-Goals เรื่องรหัสผ่าน/2FA/refresh token เปลี่ยนเป็น "ไม่มีระบบสมาชิก"
- เพราะอะไร: ทีมตัดสินใจตัดระบบสมาชิก, รหัสผ่าน และ 2FA ออกทั้งหมดเพื่อให้ขอบเขตงานพอดีกับเวลา — ยอมรับว่าใครจะพิมพ์ชื่อซ้ำ/ปลอมเป็นคนอื่นก็ได้ (ดู ADR-username-identity ซึ่งแทน ADR-auth-password-2fa)

#### Change Record — 2026-10-30
- เปลี่ยนอะไร: เพิ่ม FR-AUTH-001…008 และ NFR-006, NFR-007; FR-TOPIC-001 และ FR-COMMENT-001 ต้อง login และไม่รับ `AuthorName` จาก request แล้ว; ย้าย "บัญชีผู้ใช้ / login" ออกจาก Non-Goals
- เพราะอะไร: requirement ใหม่ให้มี login แบบ 2FA และเก็บรหัสผ่านด้วย SHA-256 — ใช้ PBKDF2-HMAC-SHA256 เพราะ SHA-256 ครั้งเดียวไม่ปลอดภัยพอ (ดู ADR-auth-password-2fa)
