# TASK-MVP-06 — หน้าเว็บ: รายการ, กระทู้, ชื่อผู้ใช้, ตั้งกระทู้, ความเห็น

**Status:** DONE
**Owner:** narawichswu (Claude)
**Depends on:** MVP-05
**Spec:** `task-plans/spec/spec-webboard-mvp.md` §1.3, §3, §4; `docs/architecture/decisions/ADR-presentation-technology.md`
**Produces:** `src/webboard-web/` (React + Vite + TypeScript) ที่รันคู่กับ API ได้

> **หมายเหตุ (2026-11-28):** ส่วนที่เกี่ยวกับระบบสมาชิกในงานนี้ถูกถอดออกภายหลังตาม [ADR-username-identity](../../../docs/architecture/decisions/ADR-username-identity.md) — ผู้เขียนเป็น `authorName` ที่ผู้ใช้พิมพ์ใน request body ไฟล์นี้แก้ให้ตรงกับระบบปัจจุบันแล้ว ข้อความเดิมดูได้ใน git history

## Goal

ผู้ใช้ทำทุกอย่างใน Acceptance ของ spec ผ่านหน้าเว็บได้ โดยหน้าเว็บเรียกแค่ `/api/...` ใช้ [docs/mockups/webboard-layers.html](../../../docs/mockups/webboard-layers.html) เป็นแบบของหน้าจอและ flow

## Exact files

- Create `src/webboard-web/` ด้วย `npm create vite@latest webboard-web -- --template react-ts` (รันใน `src/`)
- Create `src/webboard-web/package.json` — script `dev`, `build`, `lint`, `typecheck`, `test`; `engines.node` ≥ 20; dependency `react-router`; devDependency `vitest`, `@testing-library/react`, `@testing-library/user-event`, `jsdom`, `msw`, `eslint-plugin-react`
- Create `src/webboard-web/package-lock.json`, `.nvmrc`
- Create `src/webboard-web/vite.config.ts` — proxy `/api` → `process.env.WEBBOARD_API_URL ?? <URL http ของ Webboard.Api ใน launchSettings.json>`; ตั้ง Vitest (`environment: 'jsdom'`)
- Create `src/webboard-web/eslint.config.js` — `react/no-danger: 'error'`, `--max-warnings 0`
- Create `src/webboard-web/src/api/types.ts` — type ตาม DTO ใน spec-webboard-mvp §3 (camelCase) รวม `authorName` ใน request
- Create `src/webboard-web/src/api/client.ts` — `fetch` wrapper: ส่ง JSON ไป `/api/...`, แปลง Problem Details เป็น error
- Create `src/webboard-web/src/identity/UsernameContext.tsx` — ชื่อผู้ใช้ที่พิมพ์ (trim, ≤ 30 ตัว) จำไว้ใน `localStorage` key `webboard-username` แบบ `try/catch`
- Create `src/webboard-web/src/pages/TopicsPage.tsx` (`/`), `TopicPage.tsx` (`/topics/:id`) — ฟอร์มตั้งกระทู้/ความเห็นมีช่องชื่อผู้ใช้
- Create `src/webboard-web/src/App.tsx`, `main.tsx`, `styles/` — สีและ layout ยกจาก mock
- Create `src/webboard-web/src/**/*.test.tsx` และ `src/test/server.ts` (MSW handlers)
- Modify `README.md` — Quick start ของหน้าเว็บ (`npm ci`, `npm run dev`) และ gate ของ UI
- Modify `docs/TECHSTACK.md` §4 — เวอร์ชันจริงจาก `package.json`

ไม่ต้องแก้ `src/Webboard.Api/Program.cs` — dev ใช้ Vite proxy ไม่ใช้ CORS (ADR D2)

## Steps

- [x] Unblock: ทำ TASK-presentation-tech-decision-01 และเติม Exact files ด้านบน
- [x] Scaffold ด้วย Vite แล้วตั้ง ESLint, Vitest, MSW ให้ `npm run lint`, `npm run typecheck`, `npm test`, `npm run build` รันผ่านกับโปรเจกต์เปล่า
- [x] เขียน test ที่ fail (MSW จำลอง API):
  - ฟอร์มตั้งกระทู้และฟอร์มความเห็นส่ง `authorName` ที่พิมพ์ (trim แล้ว) ไปใน body; ชื่อว่าง → ไม่ส่ง และแสดงข้อความให้กรอก
  - หัวข้อกระทู้ `<script>alert(1)</script>` แสดงเป็นข้อความ (มี text นั้นใน DOM, ไม่มี `<script>` ที่สร้างจากข้อมูล)
  - เวลา `createdAt` (UTC) แสดงเป็นเวลาท้องถิ่น (NFR-002)
  - ไม่มีการเรียก URL ที่ไม่ขึ้นต้นด้วย `/api/` (MSW `onUnhandledRequest: 'error'`)
- [x] รันให้แดง
- [x] Implement หน้าต่างๆ; ห้าม `dangerouslySetInnerHTML`; storage ใช้ได้เฉพาะค่าที่ไม่ลับ (`webboard-theme`, `webboard-username`)
- [x] รันให้เขียว + gate ของ UI (ADR D5) + gate ของ .NET
- [x] เดินตาม Acceptance ของ spec ด้วยมือในเบราว์เซอร์ บันทึกผลเป็น receipt

## Verification

```sh
dotnet run --project src/Webboard.Api                 # terminal 1 (ต้องตั้ง connection string ตาม README)
npm ci --prefix src/webboard-web
npm run lint --prefix src/webboard-web                # 0 problems
npm run typecheck --prefix src/webboard-web           # ไม่มี error
npm test --prefix src/webboard-web                    # ผ่านทั้งหมด
npm run build --prefix src/webboard-web               # built in …
npm run dev --prefix src/webboard-web                 # terminal 2
grep -rn "dangerouslySetInnerHTML\|sessionStorage" src/webboard-web/src                 # ไม่มีผลลัพธ์
grep -rn "localStorage" src/webboard-web/src | grep -vE 'webboard-(theme|username)|STORAGE_KEY' # ไม่มีผลลัพธ์ (อนุญาตเฉพาะ key ธีมและชื่อผู้ใช้)
```

- เดิน flow: พิมพ์ชื่อผู้ใช้ → ตั้งกระทู้ → เขียนความเห็น → ชื่อที่พิมพ์แสดงเป็นผู้เขียน
- ใส่ `<script>alert(1)</script>` เป็นหัวข้อกระทู้ → แสดงเป็นข้อความ ไม่รัน
- DevTools Network: ทุก request ไปที่ `/api/...` เท่านั้น

## Commit

`feat(ui): add webboard pages for topics, comments and login` (commit เดิม ก่อนตัดระบบสมาชิก)

Stage: `src/webboard-web/ README.md docs/TECHSTACK.md task-plans/to-do/webboard-mvp-to-do/` (ไม่ stage `node_modules/` และ `dist/` — ต้องอยู่ใน `.gitignore`)
