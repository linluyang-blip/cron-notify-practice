import { timingSafeEqual } from "node:crypto";
import { connection } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { TimeRecordModel } from "@/models/TimeRecord";

// 檢查 Authorization: Bearer <CRON_SECRET>
function isAuthorized(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) {
    console.error("[record-time] 未設定環境變數 CRON_SECRET");
    return false;
  }

  const header = request.headers.get("authorization") ?? "";
  const expected = Buffer.from(`Bearer ${secret}`);
  const received = Buffer.from(header);

  return (
    received.length === expected.length && timingSafeEqual(received, expected)
  );
}

// 給 cron-job.org 定時呼叫：每次 GET 都新增一筆時間紀錄
export async function GET(request: Request) {
  // 確保每次請求都在執行期處理，不會在 build 時被預先產生成靜態結果
  await connection();

  if (!isAuthorized(request)) {
    return Response.json(
      { success: false, message: "Unauthorized" },
      { status: 401 }
    );
  }

  try {
    await connectDB();
    const record = await TimeRecordModel.create({ time: new Date() });
    return Response.json({ success: true, data: record }, { status: 201 });
  } catch (error) {
    console.error("[record-time] 寫入失敗:", error);
    return Response.json(
      { success: false, message: "寫入資料庫失敗" },
      { status: 500 }
    );
  }
}
