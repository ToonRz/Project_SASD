# Project_SASD — Webboard App

![.NET 10](https://img.shields.io/badge/.NET-10-512BD4?logo=dotnet&logoColor=white)
![ASP.NET Core](https://img.shields.io/badge/ASP.NET%20Core-REST%20API-512BD4)
![EF Core 10](https://img.shields.io/badge/EF%20Core-10-512BD4)
![PostgreSQL 17](https://img.shields.io/badge/PostgreSQL-17-4169E1?logo=postgresql&logoColor=white)
![React 19](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-6.0-3178C6?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?logo=docker&logoColor=white)

> **Tags:** `webboard` · `sasd` · `3-layer-architecture` · `aspnet-core` · `ef-core` · `postgresql` · `react` · `typescript` · `vite` · `rest-api`

เว็บบอร์ดสำหรับตั้งกระทู้และแสดงความคิดเห็น (แนว Reddit, Pantip) — โจทย์ C ของรายวิชา SASD

## สถาปัตยกรรมแบบ 3 ชั้น (Layered Architecture)

| Layer | Technology | โฟลเดอร์ |
| --- | --- | --- |
| **Presentation Layer** | React 19 + TypeScript + Vite | `src/webboard-web/` |
| **Domain Layer** | ASP.NET Core (.NET 10) REST API | `src/Webboard.Api/` |
| **Data Access Layer** | Entity Framework Core 10 + Npgsql | `src/Webboard.DataAccess/` |
| **Database** | PostgreSQL 17 (Docker Compose) | `compose.yaml`, `docker/` |

## ฟีเจอร์หลัก

- ตั้งกระทู้ (Topic) และจัดหมวดหมู่ตามห้อง (Room — มี 6 ห้องตั้งต้น: ทั่วไป, การเรียน, เทคโนโลยี, อาหาร, ท่องเที่ยว, ดนตรี)
- ติดแท็ก (Tag) ให้กระทู้ได้สูงสุด 5 แท็ก และกรองกระทู้ตามห้อง / แท็ก / ค้นหาจากคำในหัวข้อและเนื้อหา
- เขียนความเห็น (Comment) และตอบกลับความเห็นแบบซ้อนชั้น (Nested Reply)
- ไม่มีระบบบัญชีสมาชิก: ผู้ใช้พิมพ์ชื่อ (`authorName`) เองและจำไว้ในเบราว์เซอร์ (`localStorage`)

---

## วิธีการรันโปรเจกต์ (How to Run)

### 1. สิ่งที่ต้องติดตั้งก่อนเริ่ม
- **.NET SDK 10** (ปักเวอร์ชันไว้ใน `global.json`)
- **Node.js ≥ 20** (แนะนำ LTS 22/24)
- **Docker Desktop** (สำหรับรัน PostgreSQL 17)

### 2. ตั้งค่าครั้งแรกครั้งเดียว (First-time Setup)

```sh
# 1) สร้างไฟล์ .env แล้วแก้ POSTGRES_PASSWORD (ไฟล์ .env ไม่ถูก commit)
cp .env.example .env

# 2) ติดตั้ง dotnet-ef local tool
dotnet tool restore

# 3) ตั้งค่า Connection String (แทน <POSTGRES_PASSWORD> ด้วยรหัสผ่านใน .env)
dotnet user-secrets set ConnectionStrings:Webboard "Host=localhost;Port=5432;Database=webboard;Username=webboard;Password=<POSTGRES_PASSWORD>" --project src/Webboard.Api
dotnet user-secrets set ConnectionStrings:WebboardTest "Host=localhost;Port=5432;Database=webboard_test;Username=webboard;Password=<POSTGRES_PASSWORD>" --project tests/Webboard.Api.Tests
```

> **หมายเหตุเรื่องพอร์ต:** หากเครื่องมี PostgreSQL ติดตั้งอยู่แล้วและใช้พอร์ต `5432` ให้ตั้ง `POSTGRES_PORT=5433` ในไฟล์ `.env` และเปลี่ยนเป็น `Port=5433` ในคำสั่ง `dotnet user-secrets` ด้านบน

---

### 3. วิธีรันแบบรวดเร็ว (แนะนำ)

#### 🪟 สำหรับ Windows — ใช้ [`run.bat`](run.bat)
ดับเบิลคลิกไฟล์ `run.bat` หรือรันใน PowerShell:
```powershell
.\run.bat
```
*(เปิด Docker/PostgreSQL, รัน Backend API, รัน Frontend และเปิดหน้าเว็บให้อัตโนมัติ)*

#### 🍎 สำหรับ macOS / Linux — ใช้ [`Makefile`](Makefile)
```sh
make dev
```
*(สตาร์ท DB → Migrate → รัน API และ UI พร้อมกัน กด `Ctrl+C` เพื่อหยุดทั้งคู่)*

---

### 4. วิธีรันแบบแยกทีละขั้นตอน (Manual)

```sh
# Terminal 1: เปิดฐานข้อมูล PostgreSQL
docker compose up -d db

# Terminal 1: รัน Backend API (โหมด Development จะ Migrate + เติมข้อมูลตัวอย่าง 6 ห้องให้อัตโนมัติ)
dotnet run --project src/Webboard.Api

# Terminal 2: ติดตั้ง packages (ครั้งแรก) และรัน Frontend
npm ci --prefix src/webboard-web
npm run dev --prefix src/webboard-web
```

### URL ที่ใช้งาน
- **หน้าเว็บ (Frontend):** http://localhost:5173 *(Vite proxy `/api` ไปที่ `http://localhost:5001` อัตโนมัติ)*
- **Swagger UI (API Docs):** http://localhost:5001/swagger
- **OpenAPI Spec:** http://localhost:5001/openapi/v1.json

### วิธีหยุดรัน
- กด `Ctrl+C` ในหน้าต่าง Backend และ Frontend (หรือปิดหน้าต่างที่ `run.bat` เปิดไว้)
- หยุดฐานข้อมูล Docker (ข้อมูลใน Volume `pgdata` ยังอยู่ครบ):
  ```sh
  docker compose stop db
  ```

---

## คำสั่งทดสอบและตรวจสอบคุณภาพโค้ด (Quality Gates)

```sh
# Backend (.NET Build + Integration Tests บนฐาน webboard_test)
dotnet build
dotnet test

# Frontend (Lint 0 warning, Typecheck, Vitest, Production Build)
npm run lint --prefix src/webboard-web
npm run typecheck --prefix src/webboard-web
npm test --prefix src/webboard-web
npm run build --prefix src/webboard-web
```

> **หมายเหตุสำหรับ `dotnet test`:** สคริปต์ `docker/initdb/01-test-db.sql` สร้างฐาน `webboard_test` เฉพาะตอนสร้าง Volume ครั้งแรก หากมี Volume เดิมอยู่แล้วให้รัน `docker compose exec db createdb -U webboard webboard_test`

---

## REST API Endpoints

| Method | Endpoint | คำอธิบาย |
| --- | --- | --- |
| `GET` | `/api/rooms` | ดึงรายชื่อห้องทั้งหมด (6 ห้อง) พร้อมจำนวนกระทู้ |
| `GET` | `/api/tags` | ดึงรายชื่อแท็กยอดนิยมพร้อมจำนวนกระทู้ |
| `GET` | `/api/topics?roomId=&tag=&q=` | ดึงรายการกระทู้ (กรองตามห้อง, แท็ก หรือคำค้นหาได้) |
| `GET` | `/api/topics/{id}` | ดึงรายละเอียดกระทู้พร้อมความเห็นทั้งหมด |
| `POST` | `/api/topics` | สร้างกระทู้ใหม่ (เลือกห้อง + ติดแท็กสูงสุด 5 แท็ก) |
| `POST` | `/api/topics/{topicId}/comments` | เพิ่มความเห็นหลักหรือตอบกลับความเห็น (`parentCommentId`) |

---

## โครงสร้างไฟล์ (Project Structure)

```text
Project_SASD/
├── .config/                        # manifest ของ .NET local tools (dotnet-ef)
├── docker/
│   └── initdb/                     # สคริปต์ SQL สร้างฐานข้อมูลทดสอบ (webboard_test)
├── docs/
│   ├── Sboard_presentation.pdf     # สไลด์นำเสนอโปรเจกต์วิชา SASD
│   └── mockups/                    # หน้า HTML จำลอง UI และการไหลของข้อมูล 3 Layer
├── src/                            # โค้ดหลักของระบบ (แบ่งตามสถาปัตยกรรม 3 ชั้น)
│   ├── webboard-web/               # [1] Presentation Layer (React 19 + TypeScript + Vite)
│   │   ├── public/                 # ไฟล์ static (favicon.svg)
│   │   └── src/
│   │       ├── api/                # ตัวกลางเรียก REST API (/api/...) และ TypeScript DTOs
│   │       ├── identity/           # จัดการชื่อผู้ใช้งานผ่าน localStorage (UsernameContext)
│   │       ├── pages/              # หน้าเว็บ (TopicsPage, TopicPage, NewTopicPage)
│   │       ├── styles/             # สไตล์หน้าเว็บโทน Coffee Light/Dark (app.css)
│   │       ├── test/               # ตัวช่วยและ MSW mock server สำหรับ Vitest
│   │       ├── App.tsx             # Layout 3 คอลัมน์, Topbar, Sidebar และ Routing
│   │       └── BoardContext.tsx    # จัดการข้อมูลห้องและแท็กร่วมกันทั้งแอป
│   ├── Webboard.Api/               # [2] Domain Layer (ASP.NET Core REST API)
│   │   ├── Controllers/            # จุดรับ HTTP Request (Rooms, Tags, Topics, Comments)
│   │   ├── Dtos/                   # Record DTO สำหรับ Request/Response
│   │   ├── Services/               # Business Logic และ Validation (เรียกใช้ DbContext)
│   │   ├── Properties/             # launchSettings.json (พอร์ต 5001)
│   │   └── Program.cs              # ตั้งค่า DI, Middleware, OpenAPI/Swagger และ Dev Seeder
│   └── Webboard.DataAccess/        # [3] Data Access Layer (Entity Framework Core 10)
│       ├── Entities/               # คลาสแทนตาราง (Room, Topic, Tag, TopicTag, Comment)
│       ├── Configurations/         # กฎการแมปตาราง, FK, Index และ Seed ห้อง 6 ห้อง
│       ├── Migrations/             # ประวัติการเปลี่ยนแปลง Schema ฐานข้อมูล
│       ├── WebboardDbContext.cs    # DbContext หลักของระบบ
│       └── SampleDataSeeder.cs     # เติมข้อมูลกระทู้และคอมเมนต์ตัวอย่างในโหมด Development
├── tests/
│   └── Webboard.Api.Tests/         # Integration Tests ทดสอบ API และ Schema กับ PostgreSQL
├── compose.yaml                    # Docker Compose สำหรับรัน PostgreSQL 17
├── run.bat                         # สคริปต์รันโปรเจกต์อัตโนมัติสำหรับ Windows
├── Makefile                        # สคริปต์รันโปรเจกต์อัตโนมัติสำหรับ macOS / Linux
├── Webboard.sln                    # Solution file รวมโปรเจกต์ .NET
├── global.json                     # ปักเวอร์ชัน .NET SDK 10
└── .env.example                    # ตัวอย่างค่าตั้งค่ารหัสผ่านและพอร์ตฐานข้อมูล
```

---

## เอกสารและไฟล์ประกอบ (Documents)

| เอกสาร | ไฟล์ |
| --- | --- |
| สไลด์นำเสนอโปรเจกต์ (PDF) | [docs/Sboard_presentation.pdf](docs/Sboard_presentation.pdf) |
| ต้นแบบหน้าเว็บ (UI Mockup) | [docs/mockups/webboard-ui.html](docs/mockups/webboard-ui.html) |
| Mock แสดงการไหลของ Request ผ่าน 3 Layer | [docs/mockups/webboard-layers.html](docs/mockups/webboard-layers.html) |
