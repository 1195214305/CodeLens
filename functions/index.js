/**
 * CodeLens - AI代码解读器 边缘函数
 *
 * 功能：
 * 1. 代码解释 - 逐行解释代码功能
 * 2. Bug检测 - 发现潜在问题和安全漏洞
 * 3. 优化建议 - 提供代码改进方案
 * 4. 代码转换 - 不同语言间转换
 *
 * 边缘计算优势：
 * - 低延迟响应，全球就近处理
 * - 流式输出，实时显示分析结果
 * - 边缘缓存常见代码模式
 */

// 阿里云通义千问 API 配置
const QWEN_API_URL = 'https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions'
const QWEN_API_KEY = 'sk-54ae495d0e8e4dfb92607467bfcdf357'

// 支持的编程语言
const SUPPORTED_LANGUAGES = {
  javascript: { name: 'JavaScript', ext: '.js' },
  typescript: { name: 'TypeScript', ext: '.ts' },
  python: { name: 'Python', ext: '.py' },
  java: { name: 'Java', ext: '.java' },
  cpp: { name: 'C++', ext: '.cpp' },
  c: { name: 'C', ext: '.c' },
  go: { name: 'Go', ext: '.go' },
  rust: { name: 'Rust', ext: '.rs' },
  php: { name: 'PHP', ext: '.php' },
  ruby: { name: 'Ruby', ext: '.rb' },
  swift: { name: 'Swift', ext: '.swift' },
  kotlin: { name: 'Kotlin', ext: '.kt' },
  sql: { name: 'SQL', ext: '.sql' },
  html: { name: 'HTML', ext: '.html' },
  css: { name: 'CSS', ext: '.css' },
  shell: { name: 'Shell', ext: '.sh' },
}

// 分析模式的提示词模板
const ANALYSIS_PROMPTS = {
  explain: (code, language) => `你是一位资深的编程专家和技术导师。请详细解释以下${language}代码的功能和工作原理。

要求：
1. 首先给出代码的整体功能概述（2-3句话）
2. 然后逐段/逐函数解释代码逻辑
3. 解释关键变量和数据结构的作用
4. 说明代码的执行流程
5. 如果有复杂的算法，请解释其原理
6. 使用通俗易懂的语言，适合初学者理解

代码：
\`\`\`${language}
${code}
\`\`\`

请用中文回答，使用Markdown格式。`,

  bugs: (code, language) => `你是一位经验丰富的代码审查专家。请仔细检查以下${language}代码，找出潜在的Bug、安全漏洞和问题。

要求：
1. 列出所有发现的问题，按严重程度排序（严重/中等/轻微）
2. 对每个问题：
   - 说明问题所在的位置（行号或代码片段）
   - 解释为什么这是一个问题
   - 提供修复建议和示例代码
3. 检查以下方面：
   - 逻辑错误
   - 边界条件处理
   - 空值/未定义检查
   - 内存泄漏风险
   - 安全漏洞（SQL注入、XSS等）
   - 性能问题
   - 代码规范问题

代码：
\`\`\`${language}
${code}
\`\`\`

请用中文回答，使用Markdown格式。如果代码没有明显问题，也请说明代码的优点。`,

  optimize: (code, language) => `你是一位代码优化专家。请分析以下${language}代码，提供优化建议。

要求：
1. 分析代码的当前状态（可读性、性能、可维护性）
2. 提供具体的优化建议：
   - 性能优化（时间复杂度、空间复杂度）
   - 代码简化（减少冗余、提高可读性）
   - 最佳实践（设计模式、代码规范）
   - 现代化改进（使用新语法特性）
3. 对于每个建议，提供优化后的代码示例
4. 说明优化的预期效果

代码：
\`\`\`${language}
${code}
\`\`\`

请用中文回答，使用Markdown格式。`,

  convert: (code, sourceLanguage, targetLanguage) => `你是一位精通多种编程语言的专家。请将以下${sourceLanguage}代码转换为${targetLanguage}代码。

要求：
1. 保持原有功能完全一致
2. 使用目标语言的最佳实践和惯用写法
3. 添加必要的注释说明转换中的关键点
4. 如果某些功能在目标语言中实现方式不同，请说明
5. 确保转换后的代码可以直接运行

原始代码（${sourceLanguage}）：
\`\`\`${sourceLanguage}
${code}
\`\`\`

请提供转换后的${targetLanguage}代码，并简要说明转换要点。使用Markdown格式。`,
}

// 调用通义千问API
async function callQwenAPI(prompt, stream = false) {
  const response = await fetch(QWEN_API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${QWEN_API_KEY}`,
    },
    body: JSON.stringify({
      model: 'qwen-plus',
      messages: [
        {
          role: 'system',
          content: '你是CodeLens，一个专业的AI代码分析助手。你的回答应该准确、详细、易于理解。始终使用中文回答，使用Markdown格式使内容更易阅读。'
        },
        {
          role: 'user',
          content: prompt
        }
      ],
      temperature: 0.7,
      max_tokens: 4000,
      stream: stream,
    }),
  })

  if (!response.ok) {
    const error = await response.text()
    throw new Error(`API调用失败: ${response.status} - ${error}`)
  }

  if (stream) {
    return response
  }

  const data = await response.json()
  return data.choices[0].message.content
}

// 主处理函数
export default async function handler(request, context) {
  const url = new URL(request.url)
  const path = url.pathname

  // CORS 头
  const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  }

  // 处理 OPTIONS 预检请求
  if (request.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  // 获取边缘节点信息
  const edgeInfo = {
    node: request.headers.get('x-edge-node') || context?.geo?.datacenter || 'edge-cn',
    country: request.headers.get('x-geo-country') || context?.geo?.country || 'CN',
    city: request.headers.get('x-geo-city') || context?.geo?.city || 'Unknown',
    timestamp: new Date().toISOString(),
  }

  try {
    // ========== API: 代码分析 ==========
    if (path === '/api/analyze') {
      if (request.method !== 'POST') {
        return new Response(JSON.stringify({ error: '请使用POST方法' }), {
          status: 405,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        })
      }

      const body = await request.json()
      const { code, language = 'javascript', mode = 'explain', targetLanguage } = body

      if (!code || code.trim().length === 0) {
        return new Response(JSON.stringify({ error: '请提供代码' }), {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        })
      }

      if (code.length > 50000) {
        return new Response(JSON.stringify({ error: '代码过长，请限制在50000字符以内' }), {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        })
      }

      const startTime = Date.now()

      // 构建提示词
      let prompt
      switch (mode) {
        case 'explain':
          prompt = ANALYSIS_PROMPTS.explain(code, SUPPORTED_LANGUAGES[language]?.name || language)
          break
        case 'bugs':
          prompt = ANALYSIS_PROMPTS.bugs(code, SUPPORTED_LANGUAGES[language]?.name || language)
          break
        case 'optimize':
          prompt = ANALYSIS_PROMPTS.optimize(code, SUPPORTED_LANGUAGES[language]?.name || language)
          break
        case 'convert':
          if (!targetLanguage) {
            return new Response(JSON.stringify({ error: '转换模式需要指定目标语言' }), {
              status: 400,
              headers: { ...corsHeaders, 'Content-Type': 'application/json' },
            })
          }
          prompt = ANALYSIS_PROMPTS.convert(
            code,
            SUPPORTED_LANGUAGES[language]?.name || language,
            SUPPORTED_LANGUAGES[targetLanguage]?.name || targetLanguage
          )
          break
        default:
          return new Response(JSON.stringify({ error: '不支持的分析模式' }), {
            status: 400,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          })
      }

      // 调用AI API
      const result = await callQwenAPI(prompt)
      const processingTime = Date.now() - startTime

      return new Response(JSON.stringify({
        success: true,
        result,
        meta: {
          mode,
          language,
          targetLanguage,
          codeLength: code.length,
          processingTime: `${processingTime}ms`,
        },
        edge: edgeInfo,
      }), {
        headers: {
          ...corsHeaders,
          'Content-Type': 'application/json',
          'X-Edge-Node': edgeInfo.node,
          'X-Processing-Time': `${processingTime}ms`,
        },
      })
    }

    // ========== API: 流式分析 ==========
    if (path === '/api/analyze/stream') {
      if (request.method !== 'POST') {
        return new Response(JSON.stringify({ error: '请使用POST方法' }), {
          status: 405,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        })
      }

      const body = await request.json()
      const { code, language = 'javascript', mode = 'explain', targetLanguage } = body

      if (!code || code.trim().length === 0) {
        return new Response(JSON.stringify({ error: '请提供代码' }), {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        })
      }

      // 构建提示词
      let prompt
      switch (mode) {
        case 'explain':
          prompt = ANALYSIS_PROMPTS.explain(code, SUPPORTED_LANGUAGES[language]?.name || language)
          break
        case 'bugs':
          prompt = ANALYSIS_PROMPTS.bugs(code, SUPPORTED_LANGUAGES[language]?.name || language)
          break
        case 'optimize':
          prompt = ANALYSIS_PROMPTS.optimize(code, SUPPORTED_LANGUAGES[language]?.name || language)
          break
        case 'convert':
          prompt = ANALYSIS_PROMPTS.convert(
            code,
            SUPPORTED_LANGUAGES[language]?.name || language,
            SUPPORTED_LANGUAGES[targetLanguage]?.name || targetLanguage
          )
          break
        default:
          prompt = ANALYSIS_PROMPTS.explain(code, language)
      }

      // 流式调用
      const apiResponse = await callQwenAPI(prompt, true)

      // 转发流式响应
      return new Response(apiResponse.body, {
        headers: {
          ...corsHeaders,
          'Content-Type': 'text/event-stream',
          'Cache-Control': 'no-cache',
          'Connection': 'keep-alive',
          'X-Edge-Node': edgeInfo.node,
        },
      })
    }

    // ========== API: 获取支持的语言列表 ==========
    if (path === '/api/languages') {
      return new Response(JSON.stringify({
        success: true,
        languages: Object.entries(SUPPORTED_LANGUAGES).map(([key, value]) => ({
          id: key,
          ...value,
        })),
      }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    // ========== API: 边缘信息 ==========
    if (path === '/api/edge-info') {
      return new Response(JSON.stringify({
        success: true,
        edge: edgeInfo,
        capabilities: [
          'AI代码解释',
          'Bug检测',
          '代码优化建议',
          '多语言转换',
          '流式输出',
        ],
        supportedLanguages: Object.keys(SUPPORTED_LANGUAGES).length,
      }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    // ========== API: 健康检查 ==========
    if (path === '/api/health') {
      return new Response(JSON.stringify({
        status: 'healthy',
        service: 'CodeLens',
        version: '1.0.0',
        edge: edgeInfo,
      }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    // ========== 默认: 404 ==========
    return new Response(JSON.stringify({
      error: 'Not Found',
      availableEndpoints: [
        'POST /api/analyze - 分析代码（explain/bugs/optimize/convert）',
        'POST /api/analyze/stream - 流式分析代码',
        'GET /api/languages - 获取支持的语言列表',
        'GET /api/edge-info - 获取边缘节点信息',
        'GET /api/health - 健康检查',
      ],
    }), {
      status: 404,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })

  } catch (error) {
    console.error('Error:', error)
    return new Response(JSON.stringify({
      error: '服务器错误',
      message: error.message,
      edge: edgeInfo,
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }
}
