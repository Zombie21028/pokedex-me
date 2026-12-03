# Pokédex ME · Pixel Edition — สรุปความคืบหน้า

อัปเดตล่าสุด: 2026-12-03 (รอบ 5)
อ่านไฟล์นี้ก่อนเริ่มรอบถัดไป

---

## 1. ภาพรวม

เว็บสมุดสะสม Pokémon ส่วนตัวของผู้ใช้ ธีมพิกเซลแบบเกม ทำใหม่แทนเวอร์ชันที่ Codex ทำ (เวอร์ชันนั้นเกมไม่ครบ หน้าตาดูเป็น AI slop)
ใช้บน PC (Chrome, Windows AtlasOS) และ iPad/iPhone (Safari) เป็นหลัก

- เว็บ: https://zombie21028.github.io/pokedex-me/ (GitHub Pages เสิร์ฟจาก `main` / `docs`)
- repo: `Zombie21028/pokedex-me` · โฟลเดอร์ `C:\Users\Seven\Projects\pokedex-me`
- push ขึ้น main = ขึ้นเว็บจริง (รอ Pages ประมาณ 1 นาที)
- ข้อมูลเก็บใน localStorage key `zomboy_pokedex_me_v2` (key เดียวกับเวอร์ชัน Codex ไฟล์ backup เก่าจึงนำเข้าได้) ไม่มีบัญชี ย้ายเครื่องใช้ SAVE → EXPORT/IMPORT
- เปิดทดสอบในเครื่อง: `npm start` → http://127.0.0.1:4173 · เทส: `npm test` (9 เทส)

## 2. ไฟล์ในโปรเจกต์

| ไฟล์ | หน้าที่ |
|---|---|
| `docs/index.html` | โครงหน้า, ฉากเปิด Pokédex (bootlid), `<input id="file">` สำหรับ IMPORT, toast |
| `docs/app.js` | UI ทั้งหมด: router (`#/home`, `#/national`, `#/box`, `#/trainer`, `#/save`, `#/game/<id>/<tab>`), ฉาก Pokémon ประจำวัน, กล่อง (grid/list โหลดทีละ 150), แผ่นรายละเอียด (sheet) + ฟอร์มบันทึก, import/export |
| `docs/core.js` | logic ล้วนไม่มี DOM (ใช้ร่วมกับเทส): index, `gameEntries`, `formsInGame`, `caughtSet`, `parseBackup` (รองรับไฟล์ schema 2 และไฟล์เก่าแบบ array), `mergeRecords`, `spriteUrls` |
| `docs/gifplay.js` | ตัวเล่น GIF เอง: ถอดเฟรม GIF (LZW + disposal + interlace) แล้ววาดบน `<canvas>` แทน `<img class="anim">` (ใช้กับ sprite Showdown) |
| `docs/sfx.js` | เสียง 8-bit สังเคราะห์ด้วย WebAudio + เสียงร้องจาก PokeAPI/cries |
| `docs/style.css` | ธีมพิกเซลทั้งหมด + อนิเมชัน |
| `docs/sw.js` | service worker (PWA ออฟไลน์): ไฟล์เว็บ network-first (cache `pdx-shell-vN`), สไปรต์/ฟอนต์ cache-first (`pdx-art-v1`) |
| `docs/data.json` | ข้อมูล 1,025 ชนิด 1,579 ฟอร์ม, 32 Pokédex รายภาค, 40 เกม, ตาราง support ต่อเกม (`support[fam]`) |
| `scripts/build-data.mjs`, `build-game-forms.mjs` | สร้าง data.json จาก PokeAPI CSV (`work/csv`) + ตาราง PKHeX |
| `scripts/serve.mjs`, `make-icons.mjs` | เซิร์ฟเวอร์ทดสอบ / สร้างไอคอน |
| `tests/core.test.mjs` | เทสข้อมูลและ logic |
| `work/` | ไฟล์ทดสอบ/แหล่งข้อมูลระหว่างทำ (harness, csv, shots, source) ไม่ขึ้นเว็บ |

## 3. ความสามารถตอนนี้

- National Dex ครบ #0001–#1025 + โหมดทุกฟอร์ม 1,579 แบบ
- 40 เกมหลัก Red/Green → Legends: Z-A, Pokédex รายภาค 32 เล่ม + แท็บ "National ในเกม"
- ค้นในหน้าเกมแล้วเจอทุกตัวที่มีในเกมนั้น รวมตัวที่อยู่นอก Dex ภูมิภาค (เช่น Jirachi ใน BDSP/Diamond)
- สไปรต์ในกล่องเป็นภาพตามยุคเกม (ภาพนิ่ง) · ตัวในฉาก/แผ่นรายละเอียด/การ์ดเทรนเนอร์เป็น GIF Showdown ที่ขยับ (เล่นผ่าน canvas)
- บันทึกได้หลายตัวต่อชนิด: เกม ฟอร์ม เพศ Shiny ชื่อเล่น วันเวลา โน้ต · ไอคอนเพศ+ไอคอนเกมบนตัวที่จับ
- ตัวที่ยังไม่จับเป็นสีจาง (เงาดำเป็นตัวเลือกใน SAVE)
- เสียง 8-bit + เสียงร้อง, อนิเมชันโยนบอลจับ, ฉากตามเวลาจริง (เช้า/กลางวัน/เย็น/กลางคืน)
- IMPORT: ถ้ายังไม่มีข้อมูล นำเข้าทันที / ถ้ามีแล้ว เลื่อนไปกล่องให้เลือก "รวมกับของเดิม" หรือ "แทนที่ทั้งหมด"
- PWA ติดตั้งจาก Safari ได้ ใช้ออฟไลน์ได้

## 4. วิธีทำงานที่ควรรู้ก่อนแก้

- แก้ไฟล์ใน `docs/` แล้วต้อง **bump `SHELL` ใน `docs/sw.js`** (ตอนนี้ `pdx-shell-v5`) และถ้าเพิ่มไฟล์ใหม่ต้องใส่ใน `FILES`
- `gifplay.js` ทำงานด้วย MutationObserver บน `document.body`: `<img class="anim">` ที่ src ลงท้าย `.gif` จะถูกแทนด้วย canvas (class เดิม + `live`) หลัง 650ms เพื่อไม่ให้อนิเมชัน appear เล่นซ้ำ · fetch ใช้ URL ต่อท้าย `?gp=1` เพื่อไม่ให้ SW ส่ง response แบบ opaque กลับมา · เล่นเฉพาะตัวที่อยู่บนจอ
- CSS ที่เล็งตัวขยับต้องใช้ `.anim` ไม่ใช่ `img` (`.foe .anim`, `.stage .anim`, `.avatar .anim`) เพราะเป็น canvas แล้ว
- ฉาก HOME หยุดอนิเมชันเมื่อเลื่อนพ้นจอ (`.scene.off`) และเมื่อสลับแอป (`html.idle`)
- เทสภาพด้วย Chrome headless: ค่าเริ่มต้นเป็น reduced-motion ต้องใส่ `--force-prefers-no-reduced-motion` ถึงเห็นอนิเมชัน และต้องเทสแบบ `--force-prefers-reduced-motion` ด้วยเพื่อจำลอง PC ผู้ใช้
- วัดภาระเครื่องด้วย CDP `Performance.getMetrics` (LayoutCount, RecalcStyleCount, TaskDuration) ก่อน/หลังแก้
- path ไฟล์ในสคริปต์เทส JS ให้ใช้ `/` (ใส่ `\` เดี่ยวแล้ว path เพี้ยน เคยทำให้สรุปบั๊กปลอม)

## 5. บทเรียน / กฎที่ห้ามลืม

- **แก้อย่างหนึ่งห้ามทำอีกอย่างพัง** (ผู้ใช้สั่งให้จำ): เทส regression ทั้ง PC (AtlasOS → Chrome รายงาน `prefers-reduced-motion: reduce`) และ iPad Safari ก่อนส่งทุกครั้ง
- ตัว Pokémon ต้องขยับเสมอ แม้เครื่องตั้ง reduced-motion (รอบ 4 ใส่เงื่อนไขนี้แล้ว PC ตัวค้าง)
- ห้ามอนิเมชันที่เปลี่ยน `left/top/box-shadow/filter` แบบวนไม่หยุด และห้ามเลเยอร์เต็มจอที่ขยับตลอด (ทำ iPad ร้อนจัด) → ใช้ `transform`/`translate`/`scale` + `steps()`
- iPad Safari ไม่เล่น GIF ใน `<img>` อย่างน่าเชื่อถือ → ใช้ `gifplay.js`
- อย่าให้การนำเข้าต้องกดยืนยันซ้ำในกล่องที่มองไม่เห็น (ผู้ใช้คิดว่านำเข้าแล้วแต่ไม่ได้บันทึก)
- ผู้ใช้ไม่ชอบเงาดำล้วนสำหรับตัวที่ยังไม่จับ (ดูไม่ออก) → สีจางเป็นค่าเริ่มต้น

## 6. ประวัติรอบ

| รอบ | สิ่งที่ทำ |
|---|---|
| 1 | สร้างใหม่ธีมพิกเซล: 40 เกม, 32 Dex รายภาค, สไปรต์ตามยุค, PWA, import ไฟล์เก่า, ใส่ซอร์ส PKHeX adapter (GPL) |
| 2 | v2: เสียง 8-bit + เสียงร้อง, อนิเมชันจับ, ฉาก Pokémon ประจำวัน, ไอคอนเพศ/เกม, โหมดทุกฟอร์ม, ปรับ iOS · ผู้ใช้ชมว่า "ทำได้ดีมาก" |
| 3 | iPad ร้อน: ลายพื้นหลังเลิกเลื่อน, เมฆ/นกใช้ transform+steps, นกกระพือปีกใช้ `scale` แทน box-shadow, หยุดฉากเมื่อพ้นจอ, จำกัดอนิเมชันช่องกล่อง · ภาระหน้า HOME 2.03s → 0.004s ต่อ 10 วิ · ผู้ใช้ยืนยันว่า iPad ไม่ร้อนแล้ว |
| 4 | `gifplay.js` เล่น GIF บน canvas (เทียบ Pillow ตรงทุกพิกเซล 403 เฟรม), import นำเข้าทันทีถ้ายังไม่มีข้อมูล (ไฟล์ผู้ใช้ 16 รายการ: BD 12/151, Diamond 2/151), ค้นในหน้าเกมเจอตัวนอก Dex ภูมิภาค (Jirachi) |
| 5 | แก้ PC ตัวขยับแป๊บเดียวแล้วค้าง (reduced-motion จาก AtlasOS) → เล่น GIF เสมอ · ผู้ใช้ยืนยันว่า "ใช้ได้แล้ว" |

## 7. สถานะ / สิ่งที่ค้าง

- ผู้ใช้ยืนยันแล้ว: iPad ไม่ร้อน (รอบ 3), PC ตัวขยับปกติ (รอบ 5)
- ยังไม่ยืนยันจากผู้ใช้บน iPad จริง: ตัวขยับแบบ canvas, การ import ไฟล์ `pokedex-me-2026-12-03-00-07.json`, ค้นหา Jirachi
- ยังไม่ได้ทดสอบบน iPhone หลังรอบ 3–5
- ไอเดียต่อยอดถ้าผู้ใช้ขอ: ซิงก์ข้อมูลข้ามเครื่อง (ตอนนี้ใช้ EXPORT/IMPORT), ให้ตัวในกล่องขยับ (ต้องระวังเครื่องร้อน)
