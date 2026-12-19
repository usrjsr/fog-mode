export function GET() {
  return Response.json({
    status: "ok",
    service: "fog-mode",
    storageProvider: process.env.STORAGE_PROVIDER ?? "local",
    dataProvider: process.env.DATA_PROVIDER ?? "demo",
  });
}
