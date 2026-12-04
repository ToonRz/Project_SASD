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

สถาปัตยกรรมแบบ 3 ชั้น (Layered Architecture):

| Layer | Technology | โฟลเดอร์ |
| --- | --- | --- |
| Presentation Layer | React 19 + Vite + TypeScript | `src/webboard-web/` |
| Domain Layer | ASP.NET Core (REST API) | `src/Webboard.Api/` |
| Data Access Layer | Entity Framework Core 10 | `src/Webboard.DataAccess/` |
| Database | PostgreSQL 17 (Docker Compose) | `compose.yaml`, `docker/` |

## ฟีเจอร์หลัก (Requirements)

- ตั้งกระทู้ (Topic) และเลือกห้อง (Room — มี 6 ห้องตั้งต้น)
- ติดแท็ก (Tag) ให้กระทู้ได้สูงสุด 5 แท็ก และกรองกระทู้ตามห้อง / แท็ก / ค้นหาจากคำในหัวข้อและเนื้อหา
- เขียนความเห็น (Comment) และตอบกลับความเห็นแบบซ้อนชั้น (Nested Reply)
- ไม่มีระบบสมาชิก: ผู้ใช้พิมพ์ชื่อ (Username) เองตอนตั้งกระทู้หรือเขียนความเห็น ([เหตุผล](docs/architecture/decisions/ADR-username-identity.md))

---

## วิธีการรันโปรเจกต์ (How to Run)

### สิ่งที่ต้องติดตั้งก่อนเริ่ม
- **.NET SDK 10** (ปักเวอร์ชันไว้ใน `global.json`)
- **Node.js ≥ 20** (`src/webboard-web/.nvmrc` ใช้ 24)
- **Docker Desktop** (สำหรับรัน PostgreSQL 17)

### ทางลัด: `make dev` (แทนขั้นตอนที่ 1–4)

```sh
make dev        # = make docker-up → make api + make ui รันคู่กัน, Ctrl+C หยุดทั้งคู่
```

- `make docker-up` สร้าง `.env` จาก `.env.example` ถ้ายังไม่มี แล้วรอจน Postgres พร้อม
- `make api` สร้าง connection string จาก `.env` เอง (ทับค่าใน user-secrets) จึงไม่ต้องตั้ง user-secrets — รัน migration ก่อนเปิด API
- `make ui` รัน `npm ci` เฉพาะเมื่อ `package-lock.json` เปลี่ยน แล้วเปิด Vite
- อยากใช้รหัสอื่น: แก้ `POSTGRES_PASSWORD` ใน `.env` ก่อน `make docker-up` ครั้งแรก — ถ้ามี volume แล้วต้อง `docker compose down -v` ก่อน (ข้อมูลหาย)

### ขั้นตอนที่ 1: เตรียมฐานข้อมูล PostgreSQL (Docker)

```sh
cp .env.example .env                      # แก้ค่า POSTGRES_PASSWORD (ไฟล์ .env ไม่ถูก commit)
docker compose up -d db
```

> **หมายเหตุ:** หากพอร์ต `5432` ในเครื่องถูกใช้อยู่แล้ว (เช่นมี PostgreSQL ติดตั้งในเครื่อง) ให้ตั้ง `POSTGRES_PORT=5433` ใน `.env` และใช้ `Port=5433` ใน Connection String ด้านล่าง

### ขั้นตอนที่ 2: ตั้งค่า Connection String และเครื่องมือ .NET (ทำครั้งแรกครั้งเดียว)

```sh
dotnet tool restore                       # ติดตั้ง dotnet-ef (local tool)

dotnet user-secrets set ConnectionStrings:Webboard "Host=localhost;Port=5432;Database=webboard;Username=webboard;Password=<POSTGRES_PASSWORD>" --project src/Webboard.Api
dotnet user-secrets set ConnectionStrings:WebboardTest "Host=localhost;Port=5432;Database=webboard_test;Username=webboard;Password=<POSTGRES_PASSWORD>" --project tests/Webboard.Api.Tests

# สร้างตารางและห้องตั้งต้น (หรือจะรันผ่าน Backend ในโหมด Development ก็จะ Migrate อัตโนมัติ)
dotnet ef database update --project src/Webboard.DataAccess --startup-project src/Webboard.Api
```

- สคริปต์ใน `docker/initdb/` รันเฉพาะตอนสร้าง volume ครั้งแรก — ถ้ามี volume `pgdata` อยู่แล้วให้รัน `docker compose exec db createdb -U webboard webboard_test` เอง
- Integration test ใช้ฐาน `webboard_test` เท่านั้น และต้องตั้ง `ConnectionStrings:WebboardTest` (หรือ env var `ConnectionStrings__WebboardTest`)

### ขั้นตอนที่ 3: รัน Backend API (Terminal 1)

```sh
dotnet run --project src/Webboard.Api
```

- API ทำงานที่ `http://localhost:5001` (Swagger UI ที่ `http://localhost:5001/swagger`, OpenAPI ที่ `/openapi/v1.json`)
- ในโหมด `Development` ระบบจะรัน EF Migration และเติมกระทู้/บทสนทนาตัวอย่างทั้ง 6 ห้องให้อัตโนมัติหากฐานข้อมูลยังว่างอยู่ (`SampleDataSeeder`)

### ขั้นตอนที่ 4: รัน Frontend Web (Terminal 2)

```sh
npm ci --prefix src/webboard-web          # ติดตั้ง dependencies (ครั้งแรกหรือเมื่อ package เปลี่ยน)
npm run dev --prefix src/webboard-web     # เปิดหน้าเว็บที่ http://localhost:5173
```

- Vite proxy `/api` ไปที่ `http://localhost:5001` (ค่าเริ่มต้นตาม `launchSettings.json`); ถ้า API อยู่ที่อื่นตั้ง env `WEBBOARD_API_URL`

### คำสั่งตรวจสอบและรัน Test (Quality Gates)

```sh
# Backend
dotnet build
dotnet test

# Frontend (ต้องผ่านครบก่อน merge)
npm run lint --prefix src/webboard-web       # 0 warning
npm run typecheck --prefix src/webboard-web
npm test --prefix src/webboard-web
npm run build --prefix src/webboard-web
```

---

## โครงสร้างไฟล์ (Project Structure)

```text
Project_SASD/
├── .config/                        # manifest ของ .NET local tools (dotnet-ef)
├── docker/
│   └── initdb/                     # สคริปต์ SQL สร้างฐานข้อมูลทดสอบ (webboard_test) ตอนสร้าง volume ครั้งแรก
├── docs/                           # เอกสารประกอบโปรเจกต์ทั้งหมด
│   ├── architecture/decisions/     # ADR บันทึกเหตุผลการตัดสินใจเชิงสถาปัตยกรรม
│   └── mockups/                    # หน้า HTML จำลอง UI และการไหลของข้อมูล 3 Layer
├── task-plans/                     # เอกสารวางแผนงาน (spec/, to-do/, complete/)
├── src/                            # โค้ดหลักของระบบ (แบ่งตามสถาปัตยกรรม 3 ชั้น)
│   ├── webboard-web/               # [1] Presentation Layer (React + TypeScript + Vite)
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
│   └── Webboard.DataAccess/        # [3] Data Access Layer (Entity Framework Core)
│       ├── Entities/               # คลาสแทนตาราง (Room, Topic, Tag, TopicTag, Comment)
│       ├── Configurations/         # กฎการแมปตาราง, FK, Index และ Seed ห้อง 6 ห้อง
│       ├── Migrations/             # ประวัติการเปลี่ยนแปลง Schema ฐานข้อมูล
│       ├── WebboardDbContext.cs    # DbContext หลักของระบบ
│       └── SampleDataSeeder.cs     # เติมข้อมูลกระทู้และคอมเมนต์ตัวอย่างในโหมด Development
├── tests/
│   └── Webboard.Api.Tests/         # Integration Tests ทดสอบ API และ Schema กับ PostgreSQL
├── compose.yaml                    # Docker Compose สำหรับรัน PostgreSQL 17
├── Webboard.sln                    # Solution file รวมโปรเจกต์ .NET
├── global.json                     # ปักเวอร์ชัน .NET SDK
└── .env.example                    # ตัวอย่างค่าตั้งค่ารหัสผ่านและพอร์ตฐานข้อมูล
```

---

## Documents

| คำถาม | อ่านที่ |
| --- | --- |
| ระบบต้องทำอะไร / ขอบเขต / requirement | [docs/SPECREQUIREMENT.md](docs/SPECREQUIREMENT.md) |
| โครงสร้างระบบ / layer / data model / API | [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) |
| เทคโนโลยีและเวอร์ชันที่ใช้ | [docs/TECHSTACK.md](docs/TECHSTACK.md) |
| ศัพท์ของโดเมน (Topic, Comment, Reply, Tag, Room) | [CONTEXT.md](CONTEXT.md) |
| Branch / commit / PR | [CONTRIBUTING.md](CONTRIBUTING.md) |
| สมาชิกทีม | [CONTRIBUTORS.md](CONTRIBUTORS.md) |
| งานที่ยังเปิดอยู่ / ลำดับงาน / ใครทำ | [task-plans/to-do/](task-plans/to-do/README.md) |
| Design spec ต่อฟีเจอร์ | [task-plans/spec/](task-plans/spec/) |
| เหตุผลของการตัดสินใจเชิงสถาปัตยกรรม | [docs/architecture/decisions/](docs/architecture/decisions/) |
| Mock แบบคลิกได้ ดูว่า request วิ่งผ่าน 3 layer อย่างไร | [docs/mockups/webboard-layers.html](docs/mockups/webboard-layers.html) (เปิดในเบราว์เซอร์ได้เลย) |
| สไลด์นำเสนอ (Canva) | [canva.link/94hn9v03qf3f0qk](https://canva.link/94hn9v03qf3f0qk) |
