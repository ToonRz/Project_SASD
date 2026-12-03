using Microsoft.EntityFrameworkCore;
using Webboard.DataAccess.Entities;

namespace Webboard.DataAccess;

/// <summary>
/// Seeds sample topics, tags, and nested comments across all rooms when the database has no topics yet.
/// Intended for Development startup only so integration tests start with an empty database.
/// </summary>
public static class SampleDataSeeder
{
    public static async Task SeedAsync(WebboardDbContext db, CancellationToken cancellationToken = default)
    {
        if (await db.Topics.AnyAsync(cancellationToken))
        {
            return;
        }

        var now = DateTime.UtcNow;
        DateTime Ago(int minutes) => now.AddMinutes(-minutes);

        var tagCache = new Dictionary<string, Tag>(StringComparer.Ordinal);
        Tag GetOrCreateTag(string name)
        {
            if (!tagCache.TryGetValue(name, out var tag))
            {
                tag = new Tag { Name = name };
                db.Tags.Add(tag);
                tagCache[name] = tag;
            }

            return tag;
        }

        Topic CreateTopic(int roomId, string author, string title, string body, int minutesAgo, params string[] tags)
        {
            var topic = new Topic
            {
                RoomId = roomId,
                AuthorName = author,
                Title = title,
                Body = body,
                CreatedAt = Ago(minutesAgo),
            };
            foreach (var tagName in tags)
            {
                topic.TopicTags.Add(new TopicTag { Topic = topic, Tag = GetOrCreateTag(tagName) });
            }

            db.Topics.Add(topic);
            return topic;
        }

        // 1. เทคโนโลยี (Room 3)
        var t1 = CreateTopic(
            3, "ต้นข้าว",
            "EF Core migration ชนกันตอน merge branch ทำยังไงดีครับ",
            "ทีมผมมี 4 คน ต่างคนต่างเพิ่ม entity ใน branch ตัวเองแล้วรัน dotnet ef migrations add พอ merge เข้า main ไฟล์ ModelSnapshot ชนกันทุกรอบ\n\nอยากรู้ว่าทีมอื่นจัดการเรื่องนี้กันยังไงครับ มีขั้นตอนที่ใช้กันจริงๆ ไหม",
            190, "ef-core", "dotnet", "git");

        // 2. การเรียน (Room 2)
        var t2 = CreateTopic(
            2, "มายด์",
            "สรุป Layered Architecture แบบเข้าใจง่าย สำหรับวิชา SASD",
            "สรุปจากที่อ่านมา เผื่อเป็นประโยชน์กับเพื่อนๆ\n\n1) Presentation — แสดงผลและรับ input อย่างเดียว คุยกับระบบผ่าน API\n2) Domain — ตรวจ input และ business rule ทั้งหมดอยู่ที่นี่\n3) Data Access — map ตาราง ทำ migration ไม่มี business rule\n\nกฎสำคัญคือ layer ล่างห้ามรู้จัก layer บน ถ้าสรุปตรงไหนผิดช่วยทักได้เลย",
            320, "sasd", "architecture");

        // 3. อาหาร (Room 4)
        var t3 = CreateTopic(
            4, "บีม",
            "ร้านข้าวมันไก่แถวสามย่านที่เปิดดึกๆ มีร้านไหนบ้าง",
            "อ่านหนังสือเสร็จทีไรก็สี่ทุ่มกว่าทุกที อยากได้ร้านข้าวมันไก่ที่ยังเปิดอยู่ แถวสามย่าน บรรทัดทอง ได้หมดครับ",
            460, "รีวิว", "กรุงเทพ");

        // 4. ท่องเที่ยว (Room 5)
        var t4 = CreateTopic(
            5, "ฝน",
            "เที่ยวน่านช่วงปลายฝนต้นหนาว 3 วัน 2 คืน งบ 4,000",
            "กำลังวางแผนไปน่านต้นเดือนหน้า ไม่มีรถส่วนตัว ตั้งใจนั่งรถทัวร์ไปแล้วเช่ามอเตอร์ไซค์\n\nมีใครพอแนะนำเส้นทาง ที่พักในเมือง และจุดที่ไม่ควรพลาดได้บ้างคะ",
            60 * 26, "น่าน", "งบน้อย");

        // 5. ทั่วไป (Room 1)
        var t5 = CreateTopic(
            1, "โอ๊ต",
            "ใครเคยลองอ่านหนังสือวันละ 20 นาทีบ้าง ได้ผลไหม",
            "เห็นคนแนะนำเยอะ เลยอยากรู้ว่ามีใครทำต่อเนื่องได้จริงบ้าง ทำยังไงไม่ให้เลิกกลางทาง",
            60 * 40, "นิสัย", "อ่านหนังสือ");

        // 6. ดนตรี (Room 6)
        var t6 = CreateTopic(
            6, "แจน",
            "แชร์เพลงที่ชอบเปิดฟังตอนเขียนโค้ดกันครับ",
            "ช่วงนี้ปั่นโปรเจกต์ดึกๆ เบื่อเพลย์ลิสต์เดิมแล้ว ใครมีเพลง Lo-fi, Indie หรือ Ost เกมที่ฟังแล้วโฟกัสได้ดี มาแชร์กันหน่อยครับ",
            60 * 52, "เพลง", "lofi");

        await db.SaveChangesAsync(cancellationToken);

        // Nested comments & replies
        async Task AddThreadAsync(Topic topic, (string Key, string? ParentKey, string Author, int MinutesAgo, string Body)[] items)
        {
            var map = new Dictionary<string, Comment>();
            foreach (var item in items)
            {
                var comment = new Comment
                {
                    TopicId = topic.Id,
                    ParentCommentId = item.ParentKey is null ? null : map[item.ParentKey].Id,
                    AuthorName = item.Author,
                    Body = item.Body,
                    CreatedAt = Ago(item.MinutesAgo),
                };
                db.Comments.Add(comment);
                await db.SaveChangesAsync(cancellationToken);
                map[item.Key] = comment;
            }
        }

        await AddThreadAsync(t1, [
            ("a", null, "ภูมิ", 172, "เคยเจอครับ ทีมผมตกลงกันว่าก่อนจะ add migration ต้อง pull main ให้ล่าสุดก่อนทุกครั้ง แล้วบอกในกลุ่มว่ากำลังจะเพิ่ม"),
            ("b", "a", "ต้นข้าว", 164, "แบบนี้ถ้ามีคนลืมบอก ก็ยังชนอยู่ดีใช่ไหมครับ"),
            ("c", "b", "ภูมิ", 150, "ใช่ครับ เลยให้คน review PR เช็กด้วยว่า ModelSnapshot ถูกสร้างจาก main ล่าสุดหรือเปล่า"),
            ("d", null, "แจน", 96, "ถ้าชนไปแล้ว วิธีที่ง่ายสุดคือลบ migration ของเราที่ยังไม่ merge ออก → pull main → add ใหม่อีกรอบ snapshot จะถูกต้องเอง"),
            ("e", "d", "ต้นข้าว", 81, "ลองแล้วได้ผลครับ ขอบคุณมาก"),
        ]);

        await AddThreadAsync(t2, [
            ("a", null, "ฟ้า", 300, "สรุปดีมาก ขอเสริมว่า Controller ไม่ควรแตะ DbContext ตรงๆ ให้ผ่าน Service เสมอ"),
            ("b", "a", "มายด์", 290, "จริงด้วย เดี๋ยวเพิ่มเข้าไปในสรุป ขอบคุณค่ะ"),
            ("c", null, "ต้นข้าว", 210, "ส่วน DTO กับ Entity แยกกันเพราะอะไรครับ"),
            ("d", "c", "ฟ้า", 200, "กัน navigation property วนลูปตอน serialize และกันข้อมูลที่ไม่ควรออกไปหลุดใน response"),
        ]);

        await AddThreadAsync(t3, [
            ("a", null, "โอ๊ต", 440, "ร้านหน้าซอยจุฬา 20 เปิดถึงตีหนึ่ง น้ำจิ้มเต้าเจี้ยวดีมาก"),
            ("b", null, "แพรว", 400, "ฝั่งบรรทัดทองมีร้านไก่ทอดด้วย สั่งรวมได้"),
        ]);

        await AddThreadAsync(t4, [
            ("a", null, "ภูมิ", 60 * 25, "ปัว–บ่อเกลือขับมอเตอร์ไซค์ได้ แต่ทางชันหน่อย ช่วงฝนต้องระวังมาก"),
            ("b", "a", "ฝน", 60 * 24, "ขอบคุณค่ะ งั้นอาจเช่ารถพร้อมคนขับวันนั้นแทน"),
        ]);

        await AddThreadAsync(t5, [
            ("a", null, "ฟ้า", 60 * 35, "ทำได้ปีกว่าแล้ว เคล็ดลับคือวางหนังสือไว้ข้างหมอน ไม่ต้องตั้งเป้าว่าต้องจบเล่ม"),
        ]);

        await AddThreadAsync(t6, [
            ("a", null, "นนท์", 60 * 48, "แนะนำช่อง Lofi Girl กับเพลงประกอบเกม Persona 5 ครับ ฟังเพลินมาก"),
            ("b", "a", "แจน", 60 * 45, "Persona 5 ดีจริงครับ เดี๋ยวไปเปิดฟังคืนนี้เลย"),
        ]);
    }
}
