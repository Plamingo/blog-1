export async function onRequest(context) {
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

  try {

    // 2. Notion Database 쿼리 요청 (발행된 글만 최신순으로 가져오기)
    const response = await fetch(
      `https://api.notion.com/v1/databases/${NOTION_DATABASE_ID}/query`,
      {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${NOTION_API_KEY}`,
          'Notion-Version': '2022-06-28', // Notion API 공식 버전 명시 (필수 헤더)
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          filter: {
            property: 'Published',
            checkbox: {
              equals: true
            }
          },
          sorts: [
            {
              property: 'Created',
              direction: 'descending'
            }
          ]
        })
      }
    );

    if (!response.ok) {
      const errorData = await response.json();
      return new Response(JSON.stringify({ error: errorData }), {
        status: response.status,
        headers: { "Content-Type": "application/json" },
      });
    }

    const data = await response.json();

    const posts = data.results.map((post) => {
      const titleProperty = Object.values(post.properties).find((prop) => prop.type === 'title');

      return {
        id : post.id,
        title: titleProperty ? titleProperty.title[0].plain_text : 'Untitled',
        created: post.created_time,
      }
    });

    return new Response(JSON.stringify(posts), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });

  } catch (error) {
    return new Response(
      JSON.stringify({ error: 'Failed to fetch Notion posts' }),
      { status: 500 }
    );
  }
  
}