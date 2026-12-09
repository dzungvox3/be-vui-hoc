"""Record the praise / encouragement bank with the chosen voice (HoaiMy, rate -15%, pitch +15Hz).
Usage: python -I giong_khen.py <out_dir>   (skips files already recorded, retries on service drops)"""
import asyncio, edge_tts, os, sys, json
VOICE, RATE, PITCH = "vi-VN-HoaiMyNeural", "-15%", "+15Hz"
BANK = {
    "khen_cau": [  # after each correct answer (short)
        "Giỏi quá!", "Đúng rồi!", "Tuyệt vời!", "Hoan hô bé!", "Bé làm đúng rồi!", "Chính xác!",
        "Bé giỏi lắm!", "Đúng rồi, bé thông minh quá!", "Wow, bé nhanh quá!", "Xuất sắc!",
        "Bé chọn đúng rồi đó!", "Tuyệt quá, bé ơi!", "Đúng rồi, cô khen bé!", "Bé tài quá đi!",
        "Hay quá! Bé đúng rồi!", "A, đúng rồi! Bé giỏi ghê!", "Bé nhớ giỏi quá!", "Thật là tuyệt!",
        "Đúng rồi, bé tuyệt lắm!", "Giỏi lắm, bé yêu!",
    ],
    "dong_vien": [  # after a wrong answer (gentle, never scolding)
        "Chưa đúng, bé thử lại nhé.", "Gần đúng rồi, bé thử lần nữa nào!", "Không sao đâu, bé chọn lại nhé.",
        "Ồ, chưa phải rồi. Bé nhìn kỹ lại nhé!", "Bé thử thêm một lần nữa nào!", "Cố lên bé ơi, bé làm được mà!",
        "Hmm, bé nghĩ lại xem nào.", "Chưa đúng rồi, nhưng bé đang cố gắng lắm!",
    ],
    "xong_bai": [  # end of a lesson (warm, celebratory)
        "Hoan hô! Bé đã hoàn thành bài học rồi!", "Tuyệt vời! Bé học xong bài này rồi, giỏi quá!",
        "Yeah! Bé làm hết bài rồi! Cô tự hào về bé lắm!", "Bé giỏi quá! Thêm một bài học nữa đã xong!",
        "Xuất sắc! Bé xứng đáng được một tràng pháo tay!", "Hoan hô bé! Bé chăm chỉ quá!",
        "Bé học giỏi quá! Mình cùng vỗ tay nào!", "Tuyệt quá! Bé đã chinh phục bài học này!",
        "Giỏi lắm! Bé thật là siêu!", "Hoan hô! Bé lại học thêm được nhiều điều hay!",
        "Wow! Bé làm xong rồi! Bé thật đáng khen!", "Bé ơi, bé tuyệt vời lắm! Mình học tiếp nhé!",
    ],
    "sao": [  # stars at the end
        "Xuất sắc! Bé được ba ngôi sao!", "Hoan hô! Bé được hai ngôi sao!", "Giỏi lắm! Bé được một ngôi sao!",
    ],
}

async def say(t, out):
    for n in range(6):
        try:
            await edge_tts.Communicate(t, VOICE, rate=RATE, pitch=PITCH).save(out)
            if os.path.getsize(out) > 0: return
        except Exception as e:
            print("retry", os.path.basename(out), n, type(e).__name__)
        await asyncio.sleep(3 + 4 * n)
    print("FAIL", out)

async def main(o):
    idx = {}
    for g, lines in BANK.items():
        os.makedirs(os.path.join(o, g), exist_ok=True); idx[g] = []
        for i, line in enumerate(lines, 1):
            f = f"{g}/{g}_{i:02d}.mp3"; p = os.path.join(o, f)
            if not (os.path.exists(p) and os.path.getsize(p) > 0):
                await say(line, p); await asyncio.sleep(0.8)
            idx[g].append({"file": f, "text": line})
    json.dump({"voice": VOICE, "rate": RATE, "pitch": PITCH, "groups": idx},
              open(os.path.join(o, "danh_sach.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print("done", sum(len(v) for v in idx.values()))
asyncio.run(main(sys.argv[1]))
