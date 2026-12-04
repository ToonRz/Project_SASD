# Project_SASD — Webboard App

เว็บบอร์ดสำหรับตั้งกระทู้และแสดงความคิดเห็น (แนว Reddit, Pantip) — โจทย์ C ของรายวิชา SASD

สถาปัตยกรรมแบบ 3 ชั้น (layered):

| Layer | Technology |
| --- | --- |
| Presentation Layer | React + Vite + TypeScript (`src/webboard-web/`) |
| Domain Layer | ASP.NET Core (REST API) |
| Data Access Layer | Entity Framework Core |
| Database | PostgreSQL |

## Requirement ขั้นต่ำ

- ตั้งกระทู้ (topic) ได้
- เขียนความเห็น (comment) ได้
- ไม่มีระบบสมาชิก: ผู้ใช้พิมพ์ชื่อ (username) เองตอนตั้งกระทู้หรือเขียนความเห็น ([เหตุผล](docs/architecture/decisions/ADR-username-identity.md))

ส่วนเสริมที่ทำแล้ว: ตอบกลับ comment (reply ซ้อนกัน), tag ให้กระทู้ (สูงสุด 5 อัน), แยกห้อง (room — มี 6 ห้องตั้งต้น), ค้นหากระทู้จากคำใน title/body

## Quick start

ทางลัด (ต้องมี .NET 10, Node ≥ 20 และ Docker เปิดอยู่): `make dev` = `make docker-up` (สร้าง `.env` ถ้ายังไม่มี แล้วรอ Postgres พร้อม) → `make api` + `make ui` รันคู่กัน, Ctrl+C หยุดทั้งคู่

- `make api` สร้าง connection string จาก `.env` เอง (ทับค่าใน user-secrets) จึงไม่ต้องตั้ง user-secrets
- อยากใช้รหัสอื่น: แก้ `POSTGRES_PASSWORD` ใน `.env` ก่อน `make docker-up` ครั้งแรก — ถ้ามี volume แล้วต้อง `docker compose down -v` ก่อน (ข้อมูลหาย)
- ถ้าเครื่องมี PostgreSQL ใช้พอร์ต 5432 อยู่ ให้ตั้ง `POSTGRES_PORT=5433` ใน `.env`

ต้องมี .NET SDK 10 (ปักเวอร์ชันไว้ใน `global.json`)

```sh
dotnet tool restore                       # ติดตั้ง dotnet-ef (local tool)
dotnet build
dotnet test
dotnet run --project src/Webboard.Api     # Development: Swagger UI ที่ /swagger, OpenAPI ที่ /openapi/v1.json
```

### หน้าเว็บ (React + Vite, `src/webboard-web/`)

ต้องมี Node.js ≥ 20 (`src/webboard-web/.nvmrc` ใช้ 24) — เลือกเทคโนโลยีใน [ADR-presentation-technology](docs/architecture/decisions/ADR-presentation-technology.md)

```sh
dotnet run --project src/Webboard.Api        # terminal 1
npm ci --prefix src/webboard-web
npm run dev --prefix src/webboard-web        # terminal 2 → เปิด http://localhost:5173
```

- Vite proxy `/api` ไปที่ `http://localhost:5001` (ค่าเริ่มต้นตาม `launchSettings.json`); ถ้า API อยู่ที่อื่นตั้ง env `WEBBOARD_API_URL`
- Gate ของ UI (ต้องผ่านก่อน merge): `npm run lint` (0 warning), `npm run typecheck`, `npm test`, `npm run build` — รันด้วย `--prefix src/webboard-web`

### ฐานข้อมูล (PostgreSQL 17 ผ่าน Docker)

```sh
cp .env.example .env                      # แล้วแก้ POSTGRES_PASSWORD (ไฟล์ .env ไม่ถูก commit)
docker compose up -d db
dotnet user-secrets set ConnectionStrings:Webboard "Host=localhost;Port=5432;Database=webboard;Username=webboard;Password=<POSTGRES_PASSWORD>" --project src/Webboard.Api
dotnet user-secrets set ConnectionStrings:WebboardTest "Host=localhost;Port=5432;Database=webboard_test;Username=webboard;Password=<POSTGRES_PASSWORD>" --project tests/Webboard.Api.Tests
dotnet ef database update --project src/Webboard.DataAccess --startup-project src/Webboard.Api   # สร้างตารางและห้องตั้งต้น
```

- API ไม่ migrate ฐานข้อมูลเองตอนเริ่ม — clone ใหม่หรือ pull แล้วมี migration ใหม่ ต้องรัน `dotnet ef database update` ก่อน ไม่งั้นเรียก API แล้ว error

- ถ้าพอร์ต 5432 ถูกใช้อยู่ (เช่นมี PostgreSQL ติดตั้งในเครื่อง) ให้ตั้ง `POSTGRES_PORT=5433` ใน `.env` และใช้ `Port=5433` ใน connection string
- script ใน `docker/initdb/` รันเฉพาะตอนสร้าง volume ครั้งแรก — ถ้ามี volume `pgdata` อยู่แล้วให้รัน `docker compose exec db createdb -U webboard webboard_test` เอง
- Integration test ใช้ฐาน `webboard_test` เท่านั้น และต้องตั้ง `ConnectionStrings:WebboardTest` (หรือ env var `ConnectionStrings__WebboardTest`)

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
