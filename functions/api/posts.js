const NOTION_VERSION = '2022-06-28';

// Notion rich_text 배열 -> 인라인 마크다운 변환
function richTextToMd(richText = []) {
  return richText
    .map((item) => {
      let text = item.plain_text || '';
      if (!text) return '';

      const ann = item.annotations || {};
      if (ann.code) text = `\`${text}\``;
      if (ann.bold) text = `**${text}**`;
      if (ann.italic) text = `*${text}*`;
      if (ann.strikethrough) text = `~~${text}~~`;
      if (item.href) text = `[${text}](${item.href})`;
      return text;
    })
    .join('');
}

// Notion blocks 배열 -> 마크다운 문자열 변환 (marked.js / highlight.js / TOC 호환)
function blocksToMarkdown(blocks = []) {
  const lines = [];

  for (const block of blocks) {
    const { type } = block;
    const data = block[type];
    if (!data) continue;

    switch (type) {
      case 'heading_1':
        lines.push(`# ${richTextToMd(data.rich_text)}`, '');
        break;
      case 'heading_2':
        lines.push(`## ${richTextToMd(data.rich_text)}`, '');
        break;
      case 'heading_3':
        lines.push(`### ${richTextToMd(data.rich_text)}`, '');
        break;
      case 'paragraph': {
        const text = richTextToMd(data.rich_text);
        lines.push(text, '');
        break;
      }
      case 'bulleted_list_item':
        lines.push(`- ${richTextToMd(data.rich_text)}`);
        break;
      case 'numbered_list_item':
        lines.push(`1. ${richTextToMd(data.rich_text)}`);
        break;
      case 'to_do': {
        const mark = data.checked ? 'x' : ' ';
        lines.push(`- [${mark}] ${richTextToMd(data.rich_text)}`);
        break;
      }
      case 'quote':
        lines.push(`> ${richTextToMd(data.rich_text)}`, '');
        break;
      case 'callout': {
        const icon = data.icon?.emoji ? `${data.icon.emoji} ` : '';
        lines.push(`> ${icon}${richTextToMd(data.rich_text)}`, '');
        break;
      }
      case 'code': {
        const lang = data.language && data.language !== 'plain text' ? data.language : '';
        const code = (data.rich_text || []).map((t) => t.plain_text).join('');
        lines.push(`\`\`\`${lang}\n${code}\n\`\`\``, '');
        break;
      }
      case 'divider':
        lines.push('---', '');
        break;
      case 'image': {
        const url = data.type === 'external' ? data.external?.url : data.file?.url;
        const caption = richTextToMd(data.caption || []);
        if (url) lines.push(`![${caption}](${url})`, '');
        break;
      }
      default:
        break;
    }
  }

  return lines.join('\n').trim();
}

// Notion 페이지 객체 -> archive-data.js 포맷으로 매핑
function mapPageToPost(page) {
  const props = page.properties || {};
  const rawDate = props.Date?.date?.start || page.created_time?.split('T')[0] || '';

  return {
    id: page.id,
    parent: props.Parent?.select?.name || '미분류',
    child: props.Child?.select?.name || '일반',
    title: props.Title?.title?.map((t) => t.plain_text).join('') || '제목 없음',
    summary: props.Summary?.rich_text?.map((t) => t.plain_text).join('') || '',
    date: rawDate.replaceAll('-', '.'),
    tags: props.Tags?.multi_select?.map((t) => t.name) || [],
  };
}

// 페이지 본문 블록 전체 조회 (페이지네이션)
async function fetchAllBlocks(pageId, notionHeaders) {
  const blocks = [];
  let cursor;

  do {
    const blockUrl = new URL(`https://api.notion.com/v1/blocks/${pageId}/children`);
    blockUrl.searchParams.set('page_size', '100');
    if (cursor) blockUrl.searchParams.set('start_cursor', cursor);

    const blockRes = await fetch(blockUrl.toString(), { headers: notionHeaders });
    if (!blockRes.ok) throw new Error(`Notion Blocks Error: ${blockRes.status}`);

    const blockData = await blockRes.json();
    blocks.push(...(blockData.results || []));
    cursor = blockData.has_more ? blockData.next_cursor : undefined;
  } while (cursor);

  return blocks;
}

export async function onRequest(context) {
  const headers = {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, OPTIONS',
    'Cache-Control': 'public, max-age=60, stale-while-revalidate=300',
  };

  if (context.request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers });
  }

  const { NOTION_API_KEY, NOTION_DATABASE_ID, ARCHIVE_DATA } = context.env;
  const url = new URL(context.request.url);
  const dbParam = url.searchParams.get('db') || 'archive';
  const databaseId = dbParam === 'default' ? NOTION_DATABASE_ID : (ARCHIVE_DATA ||
  NOTION_DATABASE_ID);

  if (!NOTION_API_KEY || !databaseId) {
    return new Response(
      JSON.stringify({ error: 'NOTION_API_KEY 또는 ARCHIVE_DATA 환경변수가 설정되지 않았습니다.'
      }),
      { status: 500, headers }
    );
  }

  const notionHeaders = {
    Authorization: `Bearer ${NOTION_API_KEY}`,
    'Notion-Version': NOTION_VERSION,
    'Content-Type': 'application/json',
  };

  const postId = url.searchParams.get('id')?.trim();

  try {
    // 1) 단건 상세 조회: GET /api/posts?id=<page-id>
    if (postId) {
      const pageRes = await fetch(`https://api.notion.com/v1/pages/${postId}`, {
        headers: notionHeaders,
      });
      if (!pageRes.ok) {
        return new Response(
          JSON.stringify({ error: `게시글을 찾을 수 없습니다. (${pageRes.status})` }),
          { status: pageRes.status === 404 ? 404 : 500, headers }
        );
      }

      const page = await pageRes.json();
      const blocks = await fetchAllBlocks(page.id, notionHeaders);
      const post = {
        ...mapPageToPost(page),
        content: blocksToMarkdown(blocks),
      };

      return new Response(JSON.stringify({ post }), { status: 200, headers });
    }

    // 2) 목록 조회: GET /api/posts
    const pages = [];
    let cursor;

    do {
      const body = {
        filter: {
          property: 'Published',
          checkbox: { equals: true },
        },
        sorts: [{ property: 'Date', direction: 'descending' }],
        page_size: 100,
      };
      if (cursor) body.start_cursor = cursor;

      const queryRes = await fetch(
        `https://api.notion.com/v1/databases/${databaseId}/query`,
        {
          method: 'POST',
          headers: notionHeaders,
          body: JSON.stringify(body),
        }
      );

      if (!queryRes.ok) {
        const errText = await queryRes.text();
        throw new Error(`Notion Query Error (${queryRes.status}): ${errText}`);
      }

      const queryData = await queryRes.json();
      pages.push(...(queryData.results || []));
      cursor = queryData.has_more ? queryData.next_cursor : undefined;
    } while (cursor);

    const posts = pages.map(mapPageToPost);
    return new Response(JSON.stringify({ posts }), { status: 200, headers });
  } catch (error) {
    return new Response(
      JSON.stringify({ error: 'Failed to fetch Notion posts', detail: error.message }),
      { status: 500, headers }
    );
  }
}