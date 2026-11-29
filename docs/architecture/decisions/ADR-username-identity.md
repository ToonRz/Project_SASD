# ADR: Identity — the Author is a typed username, no accounts

**Status:** Accepted (team, 2026-11-28) — supersedes [ADR-auth-password-2fa](ADR-auth-password-2fa.md)
**Date:** 2026-11-28
**Spec:** [`SPECREQUIREMENT.md`](../../SPECREQUIREMENT.md) FR-TOPIC-001, FR-COMMENT-001, Change Record 2026-11-28

ADR นี้บันทึกว่าระบบรู้ได้อย่างไรว่าใครเป็น **Author** ของ Topic / Comment หลังจากทีมตัดระบบสมาชิกออก
เพื่อให้การเพิ่มระบบบัญชีกลับมาในอนาคตถูกมองว่าเป็นการเปลี่ยนสถาปัตยกรรม ไม่ใช่แค่เพิ่ม endpoint

---

## 1. Context

ADR-auth-password-2fa ทำให้ทุกการเขียนต้องผ่านการสมัคร, รหัสผ่าน, รหัสยืนยันขั้นที่สอง และ token
ทีมเห็นว่างานส่วนนี้ (ทั้ง API, ตาราง, UI สามหน้า, การจัดการ key และ test) ใหญ่กว่าส่วนหลักของโจทย์ คือการตั้งกระทู้และเขียนความเห็น
และไม่อยู่ใน requirement ขั้นต่ำของโจทย์ จึงตัดสินใจเอาออกทั้งหมด

## 2. Decision 1 — Author คือ `authorName` ที่ผู้ใช้พิมพ์มาใน request body

```
POST /api/topics                 { "authorName": "somchai", "title": "...", "body": "..." }
POST /api/topics/{id}/comments   { "authorName": "somchai", "body": "..." }
```

- `authorName` บังคับ, ตัดช่องว่างหัวท้ายก่อนตรวจ, ยาว 1–30 ตัวอักษร — ผิด → `400` Problem Details (FR-TOPIC-004)
- เก็บตรงในแถวเป็น `author_name varchar(30) not null` บนตาราง `topic` และ `comment` — ไม่มี foreign key ไปตารางผู้ใช้
- ไม่มีบัญชี, รหัสผ่าน, token, endpoint สำหรับเข้าระบบ และไม่มี endpoint แก้ไข/ลบ
- Presentation จำชื่อล่าสุดไว้ใน `localStorage` key `webboard-username` เพื่อความสะดวก (ไม่ใช่ข้อมูลลับ อ่าน/เขียนใน `try/catch`)

### Why

ระบบเหลือแค่สิ่งที่โจทย์ขอ: ตั้งกระทู้และเขียนความเห็นโดยมีชื่อผู้เขียนกำกับ
เก็บชื่อในแถวเลยทำให้อ่านรายการกระทู้ได้โดยไม่ต้อง join และไม่มีตารางที่มีไว้เพื่อชื่อเพียงอย่างเดียว

## 3. Decision 2 — Migration `RemoveAuthUseAuthorName` ย้ายชื่อเดิมก่อนลบตารางผู้ใช้

Migration ใหม่ (สร้างด้วย `dotnet ef migrations add` ตาม CLAUDE.md กฎข้อ 4) เพิ่ม column `author_name`,
คัดลอก username ของผู้เขียนเดิมจากตารางผู้ใช้เก่ามาใส่, ลบ column `user_id` และลบตารางผู้ใช้เก่า
Migration ที่ merge ไปแล้วไม่ถูกแก้

### Why

ข้อมูลกระทู้และความเห็นที่มีอยู่ยังแสดงชื่อผู้เขียนได้เหมือนเดิม และ history ของ migration ยังเล่นซ้ำได้จากฐานเปล่า

## 4. Trade-offs

- **ปลอมตัวได้ (ยอมรับ)** — ใครจะพิมพ์ชื่อซ้ำกับคนอื่นก็ได้ ระบบไม่ยืนยันตัวตน ชื่อบนกระทู้จึงเป็นแค่ป้าย ไม่ใช่หลักฐานว่าใครเขียน
- **ไม่มีความเป็นเจ้าของ** — เพราะไม่รู้ว่าใครเป็นใคร จึงทำแก้ไข/ลบของตัวเองไม่ได้ ถ้าจะเพิ่มต้องมีระบบตัวตนก่อน (ADR ใหม่)
- **ลด attack surface** — ไม่มีรหัสผ่านหรือ key ให้รั่ว ไม่มี secret อื่นนอกจาก connection string ของฐานข้อมูล
- **Spam** — ไม่มีอะไรจำกัดการโพสต์ ถ้าต้องการ (เช่น rate limit) ให้เพิ่มเป็น requirement ใหม่

## 5. Consequences

- `CLAUDE.md` กฎข้อ 9 แทนกฎเดิมเรื่องรหัสผ่าน/รหัสยืนยัน/token; commit scope `auth` ถูกถอด
- `SPECREQUIREMENT.md` ลบ FR-AUTH ทั้งหมด; persona เหลือ User คนเดียว
- `ARCHITECTURE.md` ไม่มีส่วน Authentication แล้ว; ER ไม่มีตารางผู้ใช้
- `TECHSTACK.md` ถอด library ด้านรหัสผ่าน, รหัสยืนยัน, token และ Data Protection; UI ถอด `qrcode`
- [ADR-presentation-technology](ADR-presentation-technology.md) Decision 3 และ 4 ถูก supersede โดย ADR นี้
