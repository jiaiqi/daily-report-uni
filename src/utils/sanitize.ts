/**
 * HTML 白名单过滤工具
 * 过滤危险标签和属性，防止 XSS 攻击
 */

/** 允许的 HTML 标签白名单 */
const ALLOWED_TAGS = new Set([
  'p', 'br', 'b', 'i', 'u', 'strong', 'em', 'span',
  'div', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
  'ul', 'ol', 'li', 'a', 'img',
  'table', 'tr', 'td', 'th', 'thead', 'tbody', 'tfoot', 'caption',
])

/** 允许的属性白名单及其值校验规则 */
const ALLOWED_ATTRS: Record<string, (value: string) => boolean> = {
  href: (v) => /^https?:\/\//i.test(v),
  src: (v) => /^https?:\/\//i.test(v),
  style: (v) => {
    // 仅允许 color/background/font 相关样式，拒绝 url() 和 expression() 防 CSS 注入
    const safeProps = /^(color|background|font|text-align|text-decoration|font-size|font-weight|font-style|font-family|line-height|background-color)\s*:/i
    const declarations = v.split(';').map((d) => d.trim()).filter(Boolean)
    return declarations.every((d) => safeProps.test(d) && !/url\s*\(|expression\s*\(/i.test(d))
  },
  class: () => true,
  target: () => true,
  alt: () => true,
  width: () => true,
  height: () => true,
}

/**
 * 清洗 HTML 字符串，过滤危险标签和属性
 * @param html - 原始 HTML 字符串
 * @returns 安全的 HTML 字符串
 */
export function sanitizeHtml(html: string): string {
  if (!html || typeof html !== 'string') return ''

  // 1. 移除 script / iframe / object / embed 标签及内容
  let result = html.replace(
    /<(script|iframe|object|embed)[^>]*>[\s\S]*?<\/\1\s*>/gi,
    '',
  )

  // 2. 移除 on* 事件属性（onclick, onload, onerror 等）
  result = result.replace(/\s+on\w+\s*=\s*(['"][^'"]*['"]|[^\s>]*)/gi, '')

  // 3. 移除 javascript: 协议
  result = result.replace(/href\s*=\s*['"]?\s*javascript\s*:/gi, 'href="about:blank"')
  result = result.replace(/src\s*=\s*['"]?\s*javascript\s*:/gi, 'src="about:blank"')

  // 4. 处理所有标签，过滤不允许的标签和属性
  result = result.replace(/<\/?(\w+)([^>]*)\/?>/g, (match, tagName, attrs) => {
    const tag = tagName.toLowerCase()

    // 不在白名单中的标签，移除标签但保留内容（对自闭合标签移除整个标签）
    if (!ALLOWED_TAGS.has(tag)) {
      // 自闭合标签如 <img /> 直接移除
      if (match.match(/\/>$/)) return ''
      // 闭合标签 </xxx> 移除
      if (match.startsWith('</')) return ''
      // 开标签替换为空
      return ''
    }

    // 过滤属性
    const safeAttrs = filterAttrs(attrs)
    const isSelfClose = match.match(/\/>$/)

    if (match.startsWith('</')) {
      return `</${tag}>`
    }

    if (safeAttrs) {
      return isSelfClose ? `<${tag} ${safeAttrs}/>` : `<${tag} ${safeAttrs}>`
    }

    return isSelfClose ? `<${tag}/>` : `<${tag}>`
  })

  return result
}

/**
 * 过滤标签属性，仅保留白名单中的安全属性
 */
function filterAttrs(attrStr: string): string {
  if (!attrStr || !attrStr.trim()) return ''

  const safeList: string[] = []
  // 匹配属性名="属性值" 或 属性名='属性值' 或 属性名=属性值
  const attrRegex = /(\w[\w-]*)\s*=\s*(?:(['"])([^'"]*?)\2|([^\s>]+))/g

  let match: RegExpExecArray | null
  while ((match = attrRegex.exec(attrStr)) !== null) {
    const attrName = match[1].toLowerCase()
    const attrValue = match[3] ?? match[4] ?? ''

    const validator = ALLOWED_ATTRS[attrName]
    if (validator && validator(attrValue)) {
      safeList.push(`${attrName}="${attrValue.replace(/"/g, '&quot;')}"`)
    }
  }

  return safeList.join(' ')
}
