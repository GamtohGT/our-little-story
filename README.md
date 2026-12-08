# Our Little Story 🌻

เว็บเก็บความทรงจำของเรา พร้อมตัวนับวันที่คบกัน (เริ่ม 9 พฤศจิกายน 2569)

- ถ้ายังไม่ได้ตั้งค่า Firebase ความทรงจำจะเก็บอยู่ในเครื่องที่เปิดเว็บเท่านั้น
- ถ้าตั้งค่า Firebase แล้ว เราสองคนล็อกอิน เพิ่ม และเห็นความทรงจำร่วมกันได้ทันทีจากทุกเครื่อง

## 1. ตั้งค่า Firebase (ทำครั้งเดียว ฟรี)

1. เข้า <https://console.firebase.google.com> แล้วกด **Create a project** ตั้งชื่ออะไรก็ได้ ไม่ต้องเปิด Google Analytics
2. **สร้างบัญชีล็อกอิน**
   - ไปที่เมนู **Build → Authentication → Get started**
   - ในแท็บ **Sign-in method** เปิด **Email/Password**
   - ในแท็บ **Users** กด **Add user** สร้างบัญชีของเรา 1 บัญชี และของแฟน 1 บัญชี
3. **สร้างฐานข้อมูล**
   - ไปที่เมนู **Build → Firestore Database → Create database**
   - เลือก location `asia-southeast1` (สิงคโปร์) แล้วเลือก **Start in production mode**
4. **ตั้งกฎความปลอดภัย**
   - ใน Firestore เปิดแท็บ **Rules**
   - คัดลอกเนื้อหาจากไฟล์ [`firestore.rules`](firestore.rules) ไปวาง
   - เปลี่ยน `PARTNER_EMAIL@gmail.com` เป็นอีเมลของแฟน แล้วกด **Publish**
5. **เชื่อมเว็บกับ Firebase**
   - ไปที่ ⚙️ **Project settings → Your apps** แล้วกดไอคอน `</>` (Web)
   - ตั้งชื่อแอป แล้วกด Register
   - คัดลอกค่าใน `firebaseConfig` มาวางในไฟล์ [`firebase-config.js`](firebase-config.js)
6. commit แล้ว push ขึ้น GitHub

> `apiKey` ของ Firebase ไม่ใช่รหัสลับ ใส่ในโค้ดได้ ส่วนที่ปกป้องข้อมูลจริงๆ คือกฎใน `firestore.rules` ที่อนุญาตเฉพาะอีเมลของเราสองคน

## 2. เอาเว็บขึ้นออนไลน์ด้วย Vercel (ฟรี)

1. เข้า <https://vercel.com> แล้วกด **Continue with GitHub**
2. กด **Add New → Project** แล้วเลือก repo `our-little-story` แล้วกด **Deploy** โดยไม่ต้องตั้งค่าอะไรเพิ่ม
3. จะได้ลิงก์ประมาณ `our-little-story.vercel.app` ส่งลิงก์นี้ให้แฟนได้เลย
4. กลับไปที่ Firebase เมนู **Authentication → Settings → Authorized domains** แล้วกด **Add domain** ใส่โดเมนจาก Vercel

หลังจากนี้ push โค้ดขึ้น GitHub เมื่อไหร่ Vercel จะอัปเดตเว็บให้เอง

## ไฟล์ในโปรเจกต์

| ไฟล์ | หน้าที่ |
|---|---|
| `index.html` | โครงหน้าเว็บ |
| `style.css` | ธีมทานตะวัน ท้องฟ้า และทะเล |
| `script.js` | ตัวนับวัน ความทรงจำ การล็อกอิน และของตกแต่ง (แก้ข้อความหวานได้ที่ `LOVE_NOTES`) |
| `firebase-config.js` | ค่าเชื่อมต่อ Firebase |
| `firestore.rules` | กฎว่าใครเข้าถึงข้อมูลได้บ้าง |
