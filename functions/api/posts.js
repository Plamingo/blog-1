export async function onRequest(context) {
  const { env } = context;

  // 1. Cloudflare 환경변수 확인
  const NOTION_API_KEY = env.NOTION_API_KEY;
  const NOTION_DATABASE_ID = env.NOTION_DATABASE_ID;

  // 2. 환경변수가 설정되지 않은 경우 에러 반환
  if (!NOTION_API_KEY || !NOTION_DATABASE_ID) {
    return new Response(
      JSON.stringify({ error: 'NOTION_API_KEY or NOTION_DATABASE_ID is not set' }),
      { status: 500 }
    );
  }

  try {
    // 3. Notion Database 쿼리 요청 (발행된 글만 최신순으로 가져오기)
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

    // 4. Notion API 응답에서 필요한 필드만 추출하여 반환
    const posts = data.results.map((post) => {
      const props = post.properties;
      
      // 블로그에 필요한 필드만 추출하여 반환 : id, title, content, created
      // return {
      //   id : post.id,
      //   title: props.Title ? props.Title.title[0].plain_text : 'Untitled',
      //   content: props.Content?.rich_text[0]?.plain_text || '',
      //   created: post.created_time,
      // }

      // 커버 이미지 추출 (외부 URL 또는 노션 업로드 파일)
      const coverUrl =
        post.cover?.external?.url ||
        post.cover?.file?.url ||
        "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=800&q=80"; // 기본 썸네일

      return {
        id: post.id,
        title: props.Title?.title?.[0]?.plain_text || "제목없음",
        slug: props.Slug?.rich_text?.[0]?.plain_text || post.id,
        summary: props.Summary?.rich_text?.[0]?.plain_text || "",
        date: props.Date?.date?.start || post.created_time.split("T")[0],
        tags: props.Tags?.multi_select?.map((tag) => ({
          name: tag.name,
          color: tag.color,
        })) || [],
        cover: coverUrl,
      };
    });

    // 5. CORS 및 캐시 헤더와 함께 응답 반환 (1분 캐시, 백그라운드 재검증)
    return new Response(JSON.stringify({ posts }), {
      status: 200,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Access-Control-Allow-Origin": "*",
        "Cache-Control": "public, max-age=60, stale-while-revalidate=300",
      },
    });

  } catch (error) {
    return new Response(
      JSON.stringify({ error: 'Failed to fetch Notion posts' }),
      { status: 500 }
    );
  }
  
}