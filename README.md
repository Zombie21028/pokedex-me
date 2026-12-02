# Pokédex ME · Pixel Edition

สมุดสะสม Pokémon ส่วนตัว ธีมพิกเซล ใช้บนมือถือได้ (ติดตั้งเป็นแอป + ใช้ออฟไลน์ได้)

**เว็บ:** https://zombie21028.github.io/pokedex-me/

## มีอะไรบ้าง
- National Dex ครบ #0001–#1025 พร้อมฟอร์ม 1,579 แบบ
- 40 เกมหลัก ทุกเจน: Red / Green / Blue / Yellow → Gold / Silver / Crystal → Ruby / Sapphire / Emerald / FireRed / LeafGreen → Diamond / Pearl / Platinum / HeartGold / SoulSilver → Black / White / Black 2 / White 2 → X / Y / Omega Ruby / Alpha Sapphire → Sun / Moon / Ultra Sun / Ultra Moon / Let's Go → Sword / Shield (+DLC) / BDSP / Legends: Arceus → Scarlet / Violet (+DLC) / Legends: Z-A (+Mega Dimension, Switch 2 Edition)
- Pokédex รายภาค 32 เล่ม (รวม Kalos 3 เขต, เกาะ Alola, DLC) + "National ในเกม" ของแต่ละภาค
- ภาพสไปรต์ตามยุคของเกม (Red ใช้สไปรต์ Game Boy, Crystal ใช้สไปรต์ GBC ฯลฯ)
- บันทึกได้หลายตัวต่อชนิด: เกม ฟอร์ม เพศ Shiny ชื่อเล่น วันเวลา โน้ต
- เสียง 8-bit + เสียงร้อง Pokémon, อนิเมชันโยนบอลจับ, ฉากเปิด Pokédex, Pokémon ประจำวันในฉากตามเวลาจริง
- ไอคอนเพศและไอคอนเกมบนทุกตัวที่จับ, โหมดดูทุกฟอร์ม (1,579)
- รองรับ iPhone/iPad (safe area, ติดตั้งเป็นแอปจาก Safari)
- สำรอง/นำเข้า JSON (รองรับไฟล์จาก Pokédex ME เวอร์ชันก่อน)

ข้อมูลเก็บใน localStorage ของเบราว์เซอร์ ไม่มีบัญชี — ย้ายเครื่องด้วย SAVE → EXPORT / IMPORT

## พัฒนา
```sh
npm start            # http://127.0.0.1:4173
npm test             # ตรวจข้อมูล + logic
npm run build        # สร้าง docs/data.json จาก work/csv (ดาวน์โหลดถ้าไม่มี)
npm run refresh      # ดึง PokeAPI ล่าสุดแล้วสร้างใหม่
```
เว็บอยู่ในโฟลเดอร์ `docs/` (GitHub Pages เสิร์ฟจาก `main` / `docs`)

## แหล่งข้อมูลและลิขสิทธิ์
- Pokédex/ฟอร์ม: [PokeAPI](https://github.com/PokeAPI/pokeapi) (BSD-3-Clause)
- ฟอร์มที่รองรับในเกม Switch: ตารางจาก [PKHeX](https://github.com/kwsch/PKHeX) (GPL-3.0) — เกมก่อนหน้าใช้กฎ "ฟอร์มที่เปิดตัวถึงภาคนั้น"
- สไปรต์: [PokeAPI/sprites](https://github.com/PokeAPI/sprites)
- ฟอนต์: Press Start 2P, Pixelify Sans, Chakra Petch (Google Fonts, OFL)

โค้ดเผยแพร่ภายใต้ GPL-3.0 · โปรเจกต์แฟนเมด ไม่เกี่ยวข้องกับ Nintendo / Creatures / GAME FREAK · Pokémon © เจ้าของลิขสิทธิ์
