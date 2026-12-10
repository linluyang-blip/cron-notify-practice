import dns from "node:dns";
import mongoose from "mongoose";

// 部分 Windows 環境下 Node.js 的 DNS 只抓到 127.0.0.1，導致 mongodb+srv:// 的 SRV 查詢失敗
// (querySrv ECONNREFUSED)。若只有 loopback DNS，就改用公用 DNS。
// 注意：dns 與 dns.promises 各有獨立的解析器，兩邊都要設定。
const dnsServers = dns.getServers();
if (dnsServers.length > 0 && dnsServers.every((s) => s === "127.0.0.1" || s === "::1")) {
  const fallback = ["8.8.8.8", "1.1.1.1"];
  dns.setServers(fallback);
  dns.promises.setServers(fallback);
}

const MONGODB_URI = process.env.MONGODB_URI;

if (!MONGODB_URI) {
  throw new Error("請在環境變數中設定 MONGODB_URI");
}

type MongooseCache = {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
};

// 在開發模式下 hot reload 會重新執行模組，存到 global 避免重複建立連線
const globalForMongoose = globalThis as unknown as {
  mongooseCache?: MongooseCache;
};

const cached: MongooseCache =
  globalForMongoose.mongooseCache ??
  (globalForMongoose.mongooseCache = { conn: null, promise: null });

export async function connectDB() {
  if (cached.conn) return cached.conn;

  if (!cached.promise) {
    cached.promise = mongoose.connect(MONGODB_URI!, { bufferCommands: false });
  }

  try {
    cached.conn = await cached.promise;
  } catch (err) {
    cached.promise = null;
    throw err;
  }

  return cached.conn;
}
