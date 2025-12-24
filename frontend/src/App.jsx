import { useState, useEffect, useCallback, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import CodeMirror from '@uiw/react-codemirror'
import { javascript } from '@codemirror/lang-javascript'
import { python } from '@codemirror/lang-python'
import { java } from '@codemirror/lang-java'
import { cpp } from '@codemirror/lang-cpp'
import { go } from '@codemirror/lang-go'
import { rust } from '@codemirror/lang-rust'
import { sql } from '@codemirror/lang-sql'
import { html } from '@codemirror/lang-html'
import { css } from '@codemirror/lang-css'
import { json } from '@codemirror/lang-json'
import { markdown } from '@codemirror/lang-markdown'
import { php } from '@codemirror/lang-php'
import ReactMarkdown from 'react-markdown'
import Particles, { initParticlesEngine } from '@tsparticles/react'
import { loadSlim } from '@tsparticles/slim'

// API 基础路径
const API_BASE = '/api'

// 语言配置
const LANGUAGES = [
  { id: 'javascript', name: 'JavaScript', icon: 'JS' },
  { id: 'typescript', name: 'TypeScript', icon: 'TS' },
  { id: 'python', name: 'Python', icon: 'PY' },
  { id: 'java', name: 'Java', icon: 'JV' },
  { id: 'cpp', name: 'C++', icon: 'C+' },
  { id: 'go', name: 'Go', icon: 'GO' },
  { id: 'rust', name: 'Rust', icon: 'RS' },
  { id: 'php', name: 'PHP', icon: 'HP' },
  { id: 'sql', name: 'SQL', icon: 'SQ' },
  { id: 'html', name: 'HTML', icon: 'HT' },
  { id: 'css', name: 'CSS', icon: 'CS' },
  { id: 'shell', name: 'Shell', icon: 'SH' },
]

// 分析模式
const MODES = [
  { id: 'explain', name: '代码解释', icon: '📖', desc: '详细解释代码功能和逻辑' },
  { id: 'bugs', name: 'Bug检测', icon: '🐛', desc: '发现潜在问题和安全漏洞' },
  { id: 'optimize', name: '优化建议', icon: '⚡', desc: '提供性能和代码质量改进' },
  { id: 'convert', name: '语言转换', icon: '🔄', desc: '转换为其他编程语言' },
]

// 示例代码
const EXAMPLE_CODES = {
  javascript: `// 快速排序算法
function quickSort(arr) {
  if (arr.length <= 1) return arr;

  const pivot = arr[Math.floor(arr.length / 2)];
  const left = arr.filter(x => x < pivot);
  const middle = arr.filter(x => x === pivot);
  const right = arr.filter(x => x > pivot);

  return [...quickSort(left), ...middle, ...quickSort(right)];
}

// 使用示例
const numbers = [64, 34, 25, 12, 22, 11, 90];
console.log(quickSort(numbers));`,

  python: `# 二分查找算法
def binary_search(arr, target):
    left, right = 0, len(arr) - 1

    while left <= right:
        mid = (left + right) // 2
        if arr[mid] == target:
            return mid
        elif arr[mid] < target:
            left = mid + 1
        else:
            right = mid - 1

    return -1

# 使用示例
numbers = [1, 3, 5, 7, 9, 11, 13, 15]
result = binary_search(numbers, 7)
print(f"找到目标在索引: {result}")`,

  java: `// 单例模式实现
public class Singleton {
    private static volatile Singleton instance;
    private String data;

    private Singleton(String data) {
        this.data = data;
    }

    public static Singleton getInstance(String data) {
        if (instance == null) {
            synchronized (Singleton.class) {
                if (instance == null) {
                    instance = new Singleton(data);
                }
            }
        }
        return instance;
    }

    public String getData() {
        return data;
    }
}`,
}

// 语言扩展映射
const getLanguageExtension = (lang) => {
  const extensions = {
    javascript: javascript({ jsx: true }),
    typescript: javascript({ jsx: true, typescript: true }),
    python: python(),
    java: java(),
    cpp: cpp(),
    go: go(),
    rust: rust(),
    sql: sql(),
    html: html(),
    css: css(),
    json: json(),
    markdown: markdown(),
    php: php(),
  }
  return extensions[lang] || javascript()
}

// 粒子配置
const particlesOptions = {
  background: {
    color: { value: 'transparent' },
  },
  fpsLimit: 60,
  particles: {
    color: { value: '#58a6ff' },
    links: {
      color: '#58a6ff',
      distance: 150,
      enable: true,
      opacity: 0.15,
      width: 1,
    },
    move: {
      enable: true,
      speed: 0.8,
      direction: 'none',
      random: true,
      straight: false,
      outModes: { default: 'out' },
    },
    number: {
      density: { enable: true, area: 1000 },
      value: 60,
    },
    opacity: { value: 0.3 },
    shape: { type: 'circle' },
    size: { value: { min: 1, max: 3 } },
  },
  detectRetina: true,
}

// 开场动画组件
function IntroAnimation({ onComplete }) {
  const [step, setStep] = useState(0)

  useEffect(() => {
    const timers = [
      setTimeout(() => setStep(1), 500),
      setTimeout(() => setStep(2), 1500),
      setTimeout(() => setStep(3), 2500),
      setTimeout(() => onComplete(), 3500),
    ]
    return () => timers.forEach(clearTimeout)
  }, [onComplete])

  return (
    <motion.div
      className="fixed inset-0 z-50 flex items-center justify-center bg-editor-bg"
      exit={{ opacity: 0 }}
      transition={{ duration: 0.5 }}
    >
      <div className="text-center">
        <motion.div
          initial={{ scale: 0, rotate: -180 }}
          animate={{ scale: step >= 1 ? 1 : 0, rotate: step >= 1 ? 0 : -180 }}
          transition={{ type: 'spring', stiffness: 200, damping: 15 }}
          className="w-24 h-24 mx-auto mb-8 rounded-2xl bg-gradient-to-br from-editor-accent to-editor-success flex items-center justify-center"
        >
          <span className="text-5xl">{'</>'}</span>
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: step >= 2 ? 1 : 0, y: step >= 2 ? 0 : 20 }}
          className="text-4xl font-bold text-white mb-4"
        >
          CodeLens
        </motion.h1>

        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: step >= 3 ? 1 : 0 }}
          className="text-editor-muted text-lg"
        >
          AI驱动的代码解读器
        </motion.p>

        <motion.div
          initial={{ scaleX: 0 }}
          animate={{ scaleX: step >= 3 ? 1 : 0 }}
          className="w-48 h-1 mx-auto mt-8 bg-gradient-to-r from-editor-accent to-editor-success rounded-full origin-left"
        />
      </div>
    </motion.div>
  )
}

// 主应用
export default function App() {
  const [init, setInit] = useState(false)
  const [showIntro, setShowIntro] = useState(true)
  const [code, setCode] = useState(EXAMPLE_CODES.javascript)
  const [language, setLanguage] = useState('javascript')
  const [mode, setMode] = useState('explain')
  const [targetLanguage, setTargetLanguage] = useState('python')
  const [result, setResult] = useState('')
  const [loading, setLoading] = useState(false)
  const [edgeInfo, setEdgeInfo] = useState(null)
  const [history, setHistory] = useState([])

  // 初始化粒子引擎
  useEffect(() => {
    initParticlesEngine(async (engine) => {
      await loadSlim(engine)
    }).then(() => setInit(true))
  }, [])

  // 获取边缘信息
  useEffect(() => {
    fetch(`${API_BASE}/edge-info`)
      .then(res => res.json())
      .then(data => setEdgeInfo(data))
      .catch(console.error)
  }, [])

  // 切换语言时更新示例代码
  const handleLanguageChange = (lang) => {
    setLanguage(lang)
    if (EXAMPLE_CODES[lang]) {
      setCode(EXAMPLE_CODES[lang])
    }
  }

  // 分析代码
  const analyzeCode = async () => {
    if (!code.trim()) return

    setLoading(true)
    setResult('')

    try {
      const res = await fetch(`${API_BASE}/analyze`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code,
          language,
          mode,
          targetLanguage: mode === 'convert' ? targetLanguage : undefined,
        }),
      })

      const data = await res.json()

      if (data.success) {
        setResult(data.result)
        setHistory(prev => [
          {
            code: code.substring(0, 100) + '...',
            mode,
            language,
            time: new Date().toISOString(),
            processingTime: data.meta?.processingTime,
          },
          ...prev.slice(0, 9),
        ])
      } else {
        setResult(`错误: ${data.error || '分析失败'}`)
      }
    } catch (error) {
      setResult(`请求失败: ${error.message}`)
    } finally {
      setLoading(false)
    }
  }

  const particlesLoaded = useCallback((container) => {
    console.log('Particles loaded', container)
  }, [])

  const currentMode = MODES.find(m => m.id === mode)

  return (
    <>
      {/* 粒子背景 */}
      {init && (
        <Particles
          id="tsparticles"
          particlesLoaded={particlesLoaded}
          options={particlesOptions}
        />
      )}

      {/* 开场动画 */}
      <AnimatePresence>
        {showIntro && (
          <IntroAnimation onComplete={() => setShowIntro(false)} />
        )}
      </AnimatePresence>

      {/* 主内容 */}
      <div className="relative z-10 min-h-screen">
        {/* 头部 */}
        <header className="border-b border-editor-border bg-editor-surface/80 backdrop-blur-sm sticky top-0 z-40">
          <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-editor-accent to-editor-success flex items-center justify-center text-white font-bold text-sm">
                {'</>'}
              </div>
              <div>
                <h1 className="text-lg font-semibold text-white">CodeLens</h1>
                <p className="text-xs text-editor-muted hidden sm:block">AI代码解读器</p>
              </div>
            </div>

            {edgeInfo && (
              <div className="flex items-center gap-3 text-sm">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 bg-editor-success rounded-full animate-pulse"></span>
                  <span className="text-editor-muted hidden md:inline">边缘节点:</span>
                  <span className="text-editor-text font-mono">{edgeInfo.edge?.node}</span>
                </div>
              </div>
            )}
          </div>
        </header>

        {/* 主体 */}
        <main className="max-w-7xl mx-auto px-4 py-6">
          {/* 控制栏 */}
          <div className="flex flex-wrap gap-4 mb-6">
            {/* 语言选择 */}
            <div className="flex-1 min-w-[200px]">
              <label className="block text-sm text-editor-muted mb-2">编程语言</label>
              <div className="flex flex-wrap gap-2">
                {LANGUAGES.slice(0, 8).map((lang) => (
                  <button
                    key={lang.id}
                    onClick={() => handleLanguageChange(lang.id)}
                    className={`px-3 py-1.5 rounded-md text-sm font-mono transition-all ${
                      language === lang.id
                        ? 'bg-editor-accent text-white'
                        : 'bg-editor-surface text-editor-muted hover:text-editor-text border border-editor-border'
                    }`}
                  >
                    {lang.icon}
                  </button>
                ))}
                <select
                  value={language}
                  onChange={(e) => handleLanguageChange(e.target.value)}
                  className="px-2 py-1.5 rounded-md text-sm bg-editor-surface border border-editor-border text-editor-text"
                >
                  {LANGUAGES.map((lang) => (
                    <option key={lang.id} value={lang.id}>{lang.name}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* 分析模式 */}
            <div className="flex-1 min-w-[200px]">
              <label className="block text-sm text-editor-muted mb-2">分析模式</label>
              <div className="flex flex-wrap gap-2">
                {MODES.map((m) => (
                  <button
                    key={m.id}
                    onClick={() => setMode(m.id)}
                    className={`px-3 py-1.5 rounded-md text-sm transition-all flex items-center gap-1.5 ${
                      mode === m.id
                        ? 'bg-editor-accent text-white'
                        : 'bg-editor-surface text-editor-muted hover:text-editor-text border border-editor-border'
                    }`}
                    title={m.desc}
                  >
                    <span>{m.icon}</span>
                    <span className="hidden sm:inline">{m.name}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* 目标语言（转换模式） */}
            {mode === 'convert' && (
              <div className="w-full sm:w-auto">
                <label className="block text-sm text-editor-muted mb-2">转换为</label>
                <select
                  value={targetLanguage}
                  onChange={(e) => setTargetLanguage(e.target.value)}
                  className="w-full px-3 py-1.5 rounded-md text-sm bg-editor-surface border border-editor-border text-editor-text"
                >
                  {LANGUAGES.filter(l => l.id !== language).map((lang) => (
                    <option key={lang.id} value={lang.id}>{lang.name}</option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {/* 编辑器和结果区域 */}
          <div className="grid lg:grid-cols-2 gap-6">
            {/* 代码编辑器 */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-medium text-editor-text flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full bg-editor-accent"></span>
                  代码输入
                </h2>
                <span className="text-xs text-editor-muted font-mono">
                  {code.length} 字符
                </span>
              </div>

              <div className="rounded-lg overflow-hidden border border-editor-border bg-editor-bg">
                <CodeMirror
                  value={code}
                  height="400px"
                  theme="dark"
                  extensions={[getLanguageExtension(language)]}
                  onChange={(value) => setCode(value)}
                  basicSetup={{
                    lineNumbers: true,
                    highlightActiveLineGutter: true,
                    highlightActiveLine: true,
                    foldGutter: true,
                  }}
                />
              </div>

              <button
                onClick={analyzeCode}
                disabled={loading || !code.trim()}
                className={`w-full py-3 rounded-lg font-medium transition-all flex items-center justify-center gap-2 ${
                  loading || !code.trim()
                    ? 'bg-editor-border text-editor-muted cursor-not-allowed'
                    : 'bg-gradient-to-r from-editor-accent to-editor-success text-white hover:opacity-90'
                }`}
              >
                {loading ? (
                  <>
                    <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
                    <span>分析中<span className="loading-dots"></span></span>
                  </>
                ) : (
                  <>
                    <span>{currentMode?.icon}</span>
                    <span>{currentMode?.name}</span>
                  </>
                )}
              </button>
            </div>

            {/* 分析结果 */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-medium text-editor-text flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full bg-editor-success"></span>
                  分析结果
                </h2>
                {result && (
                  <button
                    onClick={() => navigator.clipboard.writeText(result)}
                    className="text-xs text-editor-muted hover:text-editor-accent transition-colors"
                  >
                    复制结果
                  </button>
                )}
              </div>

              <div className="rounded-lg border border-editor-border bg-editor-surface min-h-[400px] max-h-[600px] overflow-y-auto p-4">
                {loading ? (
                  <div className="flex items-center justify-center h-full">
                    <div className="text-center">
                      <div className="w-12 h-12 border-3 border-editor-accent/30 border-t-editor-accent rounded-full animate-spin mx-auto mb-4"></div>
                      <p className="text-editor-muted">AI正在分析代码<span className="loading-dots"></span></p>
                    </div>
                  </div>
                ) : result ? (
                  <div className="markdown-body">
                    <ReactMarkdown>{result}</ReactMarkdown>
                  </div>
                ) : (
                  <div className="flex items-center justify-center h-full text-editor-muted">
                    <div className="text-center">
                      <div className="text-4xl mb-4">{'</>'}</div>
                      <p>粘贴代码并点击分析按钮</p>
                      <p className="text-sm mt-2">支持 {LANGUAGES.length} 种编程语言</p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* 历史记录 */}
          {history.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-8"
            >
              <h3 className="text-sm font-medium text-editor-text mb-3">最近分析</h3>
              <div className="flex gap-3 overflow-x-auto pb-2">
                {history.map((item, i) => (
                  <div
                    key={i}
                    className="flex-shrink-0 px-4 py-2 rounded-lg bg-editor-surface border border-editor-border text-sm"
                  >
                    <div className="flex items-center gap-2 text-editor-text">
                      <span>{MODES.find(m => m.id === item.mode)?.icon}</span>
                      <span className="font-mono text-xs">{item.language.toUpperCase()}</span>
                    </div>
                    <div className="text-xs text-editor-muted mt-1">
                      {item.processingTime}
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          )}
        </main>

        {/* 页脚 */}
        <footer className="border-t border-editor-border mt-12">
          <div className="max-w-7xl mx-auto px-4 py-6">
            <div className="flex flex-col md:flex-row items-center justify-between gap-4">
              <div className="text-sm text-editor-muted">
                CodeLens - AI代码解读器 | 边缘计算驱动
              </div>
              <div className="flex items-center gap-4 text-sm text-editor-muted">
                <span>Powered by</span>
                <a
                  href="https://www.aliyun.com/product/esa"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-editor-accent hover:underline"
                >
                  阿里云 ESA
                </a>
              </div>
            </div>
          </div>
        </footer>
      </div>
    </>
  )
}
