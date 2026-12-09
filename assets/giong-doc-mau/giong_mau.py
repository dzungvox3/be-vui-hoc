import asyncio, edge_tts, os
async def say(t, v, r, p, out):
    for n in range(5):
        try:
            await edge_tts.Communicate(t, v, rate=r, pitch=p).save(out); return
        except Exception as e:
            print("retry", out, n, type(e).__name__); await asyncio.sleep(3 + 3 * n)
    raise SystemExit("FAIL " + out)
C = ["Bé ơi, con gì đây?", "Đúng rồi, đây là con trâu. Bé giỏi quá!", "Chưa đúng, bé thử lại nhé.",
     "Bạn nào đang buồn ngủ?", "Hoan hô bé! Bé đã hoàn thành bài học."]
V = {"hoaimy": ("vi-VN-HoaiMyNeural", "-10%", "+5Hz"), "namminh": ("vi-VN-NamMinhNeural", "-10%", "+5Hz"),
     "hoaimy_tre": ("vi-VN-HoaiMyNeural", "-15%", "+15Hz")}
async def main():
    for k, (v, r, p) in V.items():
        if os.path.getsize(f"{k}_ca_5_cau.mp3") if os.path.exists(f"{k}_ca_5_cau.mp3") else 0: continue
        for i, t in enumerate(C, 1):
            await say(t, v, r, p, f"{k}_{i}.mp3")
        await say("\n\n".join(C), v, r, p, f"{k}_ca_5_cau.mp3")
        print("ok", k)
asyncio.run(main())
