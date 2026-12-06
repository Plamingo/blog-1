export async function onRequestGet(context) {
  const { env } = context;

  // 1. Cloudflare 환경변수 확인
  const NOTION_API_KEY = env.NOTION_API_KEY;
  const NOTION_DATABASE_ID = env.NOTION_DATABASE_ID;

  if (!NOTION_API_KEY || !NOTION_DATABASE_ID) {
    return new Response(
      JSON.stringify({ error: 'NOTION_API_KEY or NOTION_DATABASE_ID is not set' }),
      { status: 500 }
    );
  }

}