/**
 * Client half of the StyleKit styles bundle.
 *
 * Registers one `conversation.view` entry, which the Conversation header renders
 * as a View tab beside Chat, Trajectory and Statistics. The tab shows the style
 * library with a cover image per style; opening a card shows that style's detail,
 * and "立即使用" writes the style's design prompt into the composer and submits
 * it, so the prompt enters the conversation as one ordinary user message.
 *
 * Every visual uses the host theme tokens (`--dsw-alias-*`); no Harness Client
 * package is imported. Covers are inlined as data URIs, so the tab needs no asset
 * route and no network request.
 */
window.__ModuleLoader__.load({
  id: '@local/stylekit-styles',
  factory(require) {
    const React = require('react')
    const h = React.createElement

    /** Inlined by scripts/emit-client.mjs from the StyleKit style registry. */
    const STYLES = __STYLE_DATA__

    const IS_ZH = /^zh/i.test(String((typeof navigator !== 'undefined' && navigator.language) || 'zh'))
    const L = IS_ZH ? {
      tab: '样式',
      title: '样式库',
      hint: '点「立即使用」把该风格的提示词作为一条消息发进当前对话',
      hintDraft: '点「立即使用」会发送该风格的提示词，并替换输入框里现有的草稿',
      search: '搜索风格名称、关键词，例如 极简、赛博、复古',
      empty: '没有匹配的风格，换个关键词试试',
      use: '立即使用',
      busy: '提交中',
      useTitle: '把该风格的提示词发送到当前对话',
      busyTitle: '消息正在提交，稍后再用',
      unit: '种风格',
      detail: '查看详情',
      back: '返回风格库',
      rules: '设计规则',
      colors: '配色',
      category: '分类',
      keywords: '关键词',
      scenes: '适合场景',
      focus: '设计重点',
      caution: '注意事项',
      philosophy: '设计哲学',
      sample: '实时示例页',
      openSample: '打开示例页',
      copyLink: '复制链接',
      copied: '已复制',
      applied: '样式已更新',
      appliedPlaced: '提示词已放入输入框，补上你的需求再发送',
      appliedKept: '输入框已有内容，提示词没有覆盖它',
      expand: '展开提示词',
      collapse: '收起提示词',
      clear: '清除',
      active: '使用中',
      categories: { all: '全部', minimal: '极简', modern: '现代', retro: '复古', expressive: '表现' },
      prompt: name => '请使用「' + name + '」设计风格来完成接下来的界面设计。以下是该风格的硬性设计规则，必须全部遵守：\n\n',
      wait: '\n\n规则先读进去：确认收到并记住这套风格即可，不要现在就开始设计，等我在下一条消息里说清楚要做哪个界面。',
    } : {
      tab: 'Styles',
      title: 'Style library',
      hint: 'Use a style to send its design prompt into this conversation as one message',
      hintDraft: 'Using a style sends its prompt and replaces the draft currently in the composer',
      search: 'Search a style or keyword, for example minimal, cyber, retro',
      empty: 'No matching style. Try another keyword.',
      use: 'Use style',
      busy: 'Sending',
      useTitle: 'Send this style prompt into the current conversation',
      busyTitle: 'A message is being submitted. Try again shortly.',
      unit: 'styles',
      detail: 'View details',
      back: 'Back to styles',
      rules: 'Design rules',
      colors: 'Palette',
      category: 'Category',
      keywords: 'Keywords',
      scenes: 'Best for',
      focus: 'Design focus',
      caution: 'Watch out',
      philosophy: 'Design philosophy',
      sample: 'Live showcase page',
      openSample: 'Open showcase',
      copyLink: 'Copy link',
      copied: 'Copied',
      applied: 'Style updated',
      appliedPlaced: 'The prompt is in the composer; add your request and send',
      appliedKept: 'The composer had text, so it was left unchanged',
      expand: 'Show prompt',
      collapse: 'Hide prompt',
      clear: 'Clear',
      active: 'In use',
      categories: { all: 'All', minimal: 'Minimal', modern: 'Modern', retro: 'Retro', expressive: 'Expressive' },
      prompt: name => 'Use the design style "' + name + '" for the interface work that follows. Follow every rule below strictly:\n\n',
      wait: '\n\nRead the rules and remember this style only. Do not start designing yet; wait for my next message to say which interface to build.',
    }

    const CATEGORY_IDS = ['all', 'minimal', 'modern', 'retro', 'expressive']

    // The View is unmounted whenever the tab changes, so browsing state lives here.
    const browsing = { query: '', category: 'all', selected: null }
    /** Scroll positions captured when a detail opens, restored when it closes. */
    let savedScroll = []

    /** Collect every ancestor that is actually scrolled, innermost first. */
    function snapshotScroll(node) {
      const saved = []
      let element = node
      while (element) {
        if (element.scrollTop > 0) saved.push({ element, top: element.scrollTop })
        element = element.parentElement
      }
      return saved
    }

    /** Reset our own scroller and every ancestor, including the document scroller. */
    function clearScroll(node) {
      let element = node
      while (element) {
        element.scrollTop = 0
        element = element.parentElement
      }
      if (typeof document !== 'undefined' && document.scrollingElement) {
        document.scrollingElement.scrollTop = 0
      }
    }

    function restoreScroll(saved) {
      for (const entry of saved) entry.element.scrollTop = entry.top
    }

    /**
     * The style currently in force. Shared by the library tab and the composer dock,
     * so both surfaces stay in sync without a Host round trip.
     */
    const applied = { slug: null, listeners: new Set() }

    function setAppliedSlug(slug) {
      applied.slug = slug
      for (const listener of Array.from(applied.listeners)) listener()
    }

    function useAppliedSlug() {
      const [slug, setSlug] = React.useState(applied.slug)
      React.useEffect(() => {
        const listener = () => { setSlug(applied.slug) }
        applied.listeners.add(listener)
        return () => { applied.listeners.delete(listener) }
      }, [])
      return slug
    }

    function styleBySlug(slug) {
      if (slug === null) return null
      for (const style of STYLES) { if (style.slug === slug) return style }
      return null
    }

    const CSS = [
      '.sk-root{height:100%;min-height:0;overflow-y:auto;overflow-anchor:none;box-sizing:border-box;padding:18px 24px 88px;color:var(--dsw-alias-label-primary);font-family:inherit;background:var(--dsw-alias-bg-base)}',
      '.sk-inner{max-width:1040px;margin:0 auto}',
      '.sk-head{position:sticky;top:0;z-index:2;display:flex;flex-direction:column;gap:10px;padding:2px 0 12px;background:var(--dsw-alias-bg-base)}',
      '.sk-title-row{display:flex;align-items:baseline;gap:10px;flex-wrap:wrap}',
      '.sk-title{margin:0;font-size:15px;font-weight:600;letter-spacing:.01em}',
      '.sk-count{font-size:12px;color:var(--dsw-alias-label-secondary)}',
      '.sk-hint{font-size:11.5px;line-height:1.5;color:var(--dsw-alias-label-secondary)}',
      '.sk-search{width:100%;box-sizing:border-box;padding:7px 10px;font:inherit;font-size:13px;color:var(--dsw-alias-label-primary);background:var(--dsw-alias-bg-base);border:1px solid var(--dsw-alias-border-l2);border-radius:8px;outline:none}',
      '.sk-search:focus{border-color:var(--dsw-alias-brand-primary)}',
      '.sk-search:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:1px}',
      '.sk-search::placeholder{color:var(--dsw-alias-label-secondary)}',
      '.sk-tabs{display:flex;gap:6px;flex-wrap:wrap}',
      '.sk-tab{padding:4px 12px;font:inherit;font-size:12px;line-height:1.5;cursor:pointer;color:var(--dsw-alias-label-secondary);background:transparent;border:1px solid var(--dsw-alias-border-l2);border-radius:999px}',
      '.sk-tab:hover{color:var(--dsw-alias-label-primary);border-color:var(--dsw-alias-label-secondary)}',
      '.sk-tab[data-active="true"]{color:var(--dsw-alias-bg-base);background:var(--dsw-alias-label-primary);border-color:var(--dsw-alias-label-primary)}',
      '.sk-tab:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:2px}',
      '.sk-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(238px,1fr));gap:12px;margin-top:2px}',
      '.sk-card{display:flex;flex-direction:column;min-width:0;overflow:hidden;background:var(--dsw-alias-bg-base);border:1px solid var(--dsw-alias-border-l2);border-radius:12px}',
      '.sk-card:hover{border-color:var(--dsw-alias-label-secondary)}',
      '.sk-open{display:block;width:100%;padding:0;font:inherit;color:inherit;text-align:left;background:none;border:none;cursor:pointer}',
      '.sk-open:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:-2px}',
      '.sk-cover{display:block;width:100%;aspect-ratio:16/10;object-fit:cover;background:var(--dsw-alias-bg-layer-2);border-bottom:1px solid var(--dsw-alias-border-l1);transition:transform .5s ease-out,opacity .5s ease-out}',
      '.sk-card:hover .sk-cover{opacity:.92;transform:scale(1.03)}',
      '.sk-card-body{display:block;padding:12px 14px 0}',
      '.sk-name{display:block;font-size:13.5px;font-weight:600;line-height:1.35;overflow-wrap:anywhere}',
      '.sk-name-en{display:block;margin-top:1px;font-size:11px;font-weight:400;color:var(--dsw-alias-label-secondary)}',
      '.sk-desc{margin:6px 0 0;font-size:12px;line-height:1.55;color:var(--dsw-alias-label-secondary);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}',
      '.sk-tags{display:flex;flex-wrap:wrap;gap:4px;padding:8px 14px 0}',
      '.sk-tag{padding:1px 6px;font-size:10.5px;line-height:1.5;border-radius:4px;color:var(--dsw-alias-label-secondary);background:var(--dsw-alias-bg-layer-2);border:1px solid var(--dsw-alias-border-l1)}',
      '.sk-use{margin:12px 14px 14px;padding:6px 12px;font:inherit;font-size:12px;font-weight:600;line-height:1.5;cursor:pointer;color:var(--dsw-alias-bg-base);background:var(--dsw-alias-brand-primary);border:none;border-radius:8px}',
      '.sk-use:hover:not(:disabled){opacity:.86}',
      '.sk-use:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:2px}',
      '.sk-use:disabled{cursor:not-allowed;opacity:.45}',
      '.sk-empty{padding:44px 0;text-align:center;font-size:13px;color:var(--dsw-alias-label-secondary)}',
      '.sk-card[data-applied="true"]{border-color:var(--dsw-alias-brand-primary);box-shadow:inset 0 0 0 1px var(--dsw-alias-brand-primary)}',
      '.sk-flag{display:inline-block;margin-top:4px;padding:0 6px;font-size:10.5px;line-height:1.8;border-radius:4px;color:var(--dsw-alias-bg-base);background:var(--dsw-alias-brand-primary)}',
      '.sk-applied{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin:0 0 10px;padding:10px 12px;background:var(--dsw-alias-bg-layer-2);border:1px solid var(--dsw-alias-brand-primary);border-radius:10px}',
      '.sk-applied-label{font-size:12px;font-weight:600;color:var(--dsw-alias-label-primary)}',
      '.sk-applied-hint{font-size:11.5px;color:var(--dsw-alias-label-secondary)}',
      '.sk-applied-pre{margin:0;flex:1 0 100%;max-height:240px;overflow:auto;font-family:inherit;font-size:11px;line-height:1.7;white-space:pre-wrap;overflow-wrap:anywhere;color:var(--dsw-alias-label-secondary)}',
      '.sk-linkbtn{padding:3px 8px;font:inherit;font-size:11px;line-height:1.6;cursor:pointer;color:var(--dsw-alias-label-secondary);background:transparent;border:1px solid var(--dsw-alias-border-l2);border-radius:6px}',
      '.sk-linkbtn:hover{color:var(--dsw-alias-label-primary)}',
      '.sk-linkbtn:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:2px}',
      '.sk-cmd{display:flex;flex-direction:column;gap:6px;width:100%;font-family:inherit;color:var(--dsw-alias-label-primary)}',
      '.sk-cmd-row{display:flex;align-items:center;gap:8px;flex-wrap:wrap}',
      '.sk-cmd-tag{padding:0 6px;font-size:10.5px;line-height:1.8;border-radius:4px;color:var(--dsw-alias-label-secondary);border:1px solid var(--dsw-alias-border-l1);font-family:ui-monospace,SFMono-Regular,Menlo,monospace}',
      '.sk-cmd-text{font-size:12px;line-height:1.6}',
      '.sk-cmd-rules{margin:0;padding:10px 12px;max-height:280px;overflow:auto;font-family:inherit;font-size:11px;line-height:1.7;white-space:pre-wrap;overflow-wrap:anywhere;color:var(--dsw-alias-label-secondary);background:var(--dsw-alias-bg-layer-2);border:1px solid var(--dsw-alias-border-l1);border-radius:8px}',
      '.sk-dock{margin:0 auto 8px;max-width:1040px;padding:8px 12px;background:var(--dsw-alias-bg-layer-2);border:1px solid var(--dsw-alias-border-l2);border-radius:10px;font-family:inherit;color:var(--dsw-alias-label-primary)}',
      '.sk-dock-row{display:flex;align-items:center;gap:8px;flex-wrap:wrap}',
      '.sk-dock-label{font-size:12px;font-weight:600}',
      '.sk-dock-rules{margin:8px 0 0;max-height:240px;overflow:auto;font-family:inherit;font-size:11px;line-height:1.7;white-space:pre-wrap;overflow-wrap:anywhere;color:var(--dsw-alias-label-secondary)}',
      '.sk-detail-head{display:flex;align-items:center;gap:12px;flex-wrap:wrap;padding:0 0 14px}',
      '.sk-back{padding:4px 10px;font:inherit;font-size:12px;line-height:1.5;cursor:pointer;color:var(--dsw-alias-label-secondary);background:transparent;border:1px solid var(--dsw-alias-border-l2);border-radius:999px}',
      '.sk-back:hover{color:var(--dsw-alias-label-primary);border-color:var(--dsw-alias-label-secondary)}',
      '.sk-back:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:2px}',
      '.sk-detail-name{margin:0;font-size:18px;font-weight:600;line-height:1.3}',
      '.sk-detail-name-en{font-size:12px;font-weight:400;color:var(--dsw-alias-label-secondary)}',
      '.sk-detail-use{margin-left:auto}',
      '.sk-detail-cover{display:block;width:100%;height:100%;object-fit:contain;background:var(--dsw-alias-bg-layer-2);animation:sk-drift 18s ease-in-out infinite}',
      '.sk-cover-frame{position:relative;overflow:hidden;max-height:360px;border:1px solid var(--dsw-alias-border-l1);border-radius:12px}',
      '.sk-shot-frame{overflow:hidden;border:1px solid var(--dsw-alias-border-l1);border-radius:12px;background:var(--dsw-alias-bg-layer-2)}',
      '.sk-shot{display:block;width:100%;height:auto}',
      '.sk-sample{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-top:10px;padding:10px 12px;background:var(--dsw-alias-bg-layer-2);border:1px solid var(--dsw-alias-border-l1);border-radius:10px}',
      '.sk-sample-label{font-size:11.5px;line-height:1.6;color:var(--dsw-alias-label-secondary)}',
      '.sk-sample-link{margin-left:auto;font-size:12px;font-weight:600;line-height:1.6;color:var(--dsw-alias-brand-primary);text-decoration:none}',
      '.sk-sample-link:hover{text-decoration:underline}',
      '.sk-sample-link:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:2px}',
      '.sk-sample-copy{padding:3px 8px;font:inherit;font-size:11px;line-height:1.6;cursor:pointer;color:var(--dsw-alias-label-secondary);background:transparent;border:1px solid var(--dsw-alias-border-l2);border-radius:6px}',
      '.sk-sample-copy:hover{color:var(--dsw-alias-label-primary)}',
      '.sk-sample-copy:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:2px}',
      '@keyframes sk-drift{0%{transform:scale(1)}50%{transform:scale(1.05) translate3d(-1%,-.6%,0)}100%{transform:scale(1)}}',
      '@media (prefers-reduced-motion: reduce){.sk-detail-cover{animation:none}.sk-cover{transition:none}.sk-card:hover .sk-cover{transform:none}}',
      '.sk-meta{display:flex;flex-wrap:wrap;gap:16px;margin:14px 0 0;font-size:11.5px;line-height:1.6;color:var(--dsw-alias-label-secondary)}',
      '.sk-meta b{display:block;font-weight:600;font-size:11px;letter-spacing:.04em;color:var(--dsw-alias-label-secondary)}',
      '.sk-detail-desc{margin:14px 0 0;font-size:13px;line-height:1.7;color:var(--dsw-alias-label-primary)}',
      '.sk-swatch{display:flex;gap:6px;flex-wrap:wrap;margin-top:6px}',
      '.sk-chip{display:inline-flex;align-items:center;gap:6px;padding:2px 8px 2px 4px;font-size:11px;line-height:1.6;border-radius:999px;color:var(--dsw-alias-label-secondary);border:1px solid var(--dsw-alias-border-l1)}',
      '.sk-dot{display:inline-block;width:12px;height:12px;border-radius:50%;border:1px solid var(--dsw-alias-border-l2)}',
      '.sk-rules{margin:8px 0 0;padding:14px;max-height:460px;overflow:auto;font-family:inherit;font-size:11.5px;line-height:1.7;white-space:pre-wrap;overflow-wrap:anywhere;color:var(--dsw-alias-label-secondary);background:var(--dsw-alias-bg-layer-2);border:1px solid var(--dsw-alias-border-l1);border-radius:8px}',
      '.sk-scene{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px}',
      '.sk-scene span{padding:2px 10px;font-size:11.5px;line-height:1.7;border-radius:999px;color:var(--dsw-alias-label-primary);border:1px solid var(--dsw-alias-border-l2)}',
      '.sk-two{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:12px;margin-top:12px}',
      '.sk-panel{border:1px solid var(--dsw-alias-border-l1);border-radius:10px;padding:14px;background:var(--dsw-alias-bg-base)}',
      '.sk-panel h4{margin:0 0 8px;font-size:12px;font-weight:600;letter-spacing:.04em;color:var(--dsw-alias-label-secondary)}',
      '.sk-list{margin:0;padding:0;list-style:none;display:flex;flex-direction:column;gap:7px}',
      '.sk-list li{position:relative;padding-left:14px;font-size:12px;line-height:1.65;color:var(--dsw-alias-label-primary)}',
      '.sk-list li::before{content:"";position:absolute;left:0;top:8px;width:5px;height:5px;border-radius:50%;background:var(--dsw-alias-label-secondary)}',
      '.sk-list[data-kind="dont"] li::before{background:var(--dsw-alias-state-warn-primary)}',
      '.sk-philosophy{margin:8px 0 0;font-size:12px;line-height:1.75;white-space:pre-wrap;color:var(--dsw-alias-label-secondary)}',
      '.sk-section-title{margin:20px 0 0;font-size:12px;font-weight:600;letter-spacing:.04em;color:var(--dsw-alias-label-secondary)}',
    ].join('\n')

    /** The one message text a style contributes: identity, its rules, then the hold instruction. */
    function promptTextFor(style) {
      return L.prompt(style.name) + style.rules + L.wait
    }

    function colorChips(style) {
      const chips = [
        { label: style.colors.primary, color: style.colors.primary },
        { label: style.colors.secondary, color: style.colors.secondary },
      ].concat((style.colors.accent || []).map(color => ({ label: color, color })))
      return h('div', { className: 'sk-swatch' }, chips.slice(0, 6).map((chip, index) =>
        h('span', { key: index, className: 'sk-chip' },
          h('span', { className: 'sk-dot', style: { background: chip.color } }),
          chip.label)))
    }

    function Cover({ style, className }) {
      return h('img', {
        className,
        src: style.preview,
        alt: style.name + ' (' + style.nameEn + ')',
        loading: 'lazy',
        decoding: 'async',
        draggable: false,
      })
    }

    function StyleCard({ style, busy, onUse, onOpen, isApplied }) {
      return h('article', { className: 'sk-card', 'data-applied': isApplied ? 'true' : 'false' },
        h('button', {
          type: 'button',
          className: 'sk-open',
          'aria-label': L.detail + ': ' + style.name,
          onClick: () => { onOpen(style) },
        },
        h(Cover, { style, className: 'sk-cover' }),
        h('span', { className: 'sk-card-body' },
          h('span', { className: 'sk-name' }, style.name),
          h('span', { className: 'sk-name-en' }, style.nameEn),
          h('span', { className: 'sk-desc', title: style.description }, style.description),
          isApplied ? h('span', { className: 'sk-flag' }, L.active) : null)),
        style.keywords.length > 0
          ? h('div', { className: 'sk-tags' }, style.keywords.slice(0, 3).map((keyword, index) =>
            h('span', { key: index, className: 'sk-tag' }, keyword)))
          : null,
        h('button', {
          type: 'button',
          className: 'sk-use',
          disabled: busy,
          'aria-label': L.use + ' ' + style.name,
          title: busy ? L.busyTitle : L.useTitle,
          onClick: () => { onUse(style) },
        }, busy ? L.busy : L.use))
    }

    function bulletList(title, values, kind) {
      if (values.length === 0) return null
      return h('div', { className: 'sk-panel' },
        h('h4', null, title),
        h('ul', { className: 'sk-list', 'data-kind': kind }, values.map((value, index) =>
          h('li', { key: index }, value))))
    }

    /** Official showcase page for one style. The site answers X-Frame-Options: SAMEORIGIN. */
    function showcaseUrl(slug) {
      return 'https://www.stylekit.top/styles/' + slug + '/showcase'
    }

    const PACKAGE_ID = '@local/stylekit-styles'

    /**
     * Package-asset URL of the captured showcase screenshot, or null when this shell has
     * no asset helper. The package name stays verbatim (a scoped name keeps its slash, as
     * `packageAssetReference` emits it); only the path below `assets/` is percent-encoded.
     */
    function shotUrl(slug) {
      try {
        if (typeof require.asset === 'function') {
          return require.asset(
            'plugins/' + PACKAGE_ID + '/assets/shots/' + encodeURIComponent(slug) + '.webp',
          )
        }
      } catch (error) {
        // Older shells expose no asset helper; the cover stays as the preview.
      }
      return null
    }

    function copyText(text) {
      try {
        if (typeof navigator !== 'undefined' && navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text)
        }
      } catch (error) {
        // Clipboard access is optional; the link itself stays selectable.
      }
    }

    function SampleBar({ style }) {
      const [copied, setCopied] = React.useState(false)
      const url = showcaseUrl(style.slug)
      return h('div', { className: 'sk-sample' },
        h('span', { className: 'sk-sample-label' }, L.sample + ': /styles/' + style.slug + '/showcase'),
        h('a', {
          className: 'sk-sample-link',
          href: url,
          target: '_blank',
          rel: 'noreferrer noopener',
        }, L.openSample + ' ↗'),
        h('button', {
          type: 'button',
          className: 'sk-sample-copy',
          onClick: () => { copyText(url); setCopied(true) },
        }, copied ? L.copied : L.copyLink))
    }

    function StyleDetail({ style, busy, isApplied, onUse, onBack }) {
      const [shotBroken, setShotBroken] = React.useState(false)
      const shot = shotUrl(style.slug)
      return h('div', null,
        h('div', { className: 'sk-detail-head' },
          h('button', {
            type: 'button',
            className: 'sk-back',
            onClick: onBack,
          }, '← ' + L.back),
          h('h2', { className: 'sk-detail-name' },
            style.name,
            h('span', { className: 'sk-detail-name-en' }, ' ' + style.nameEn),
            isApplied ? h('span', { className: 'sk-flag' }, L.active) : null),
          h('button', {
            type: 'button',
            className: 'sk-use sk-detail-use',
            disabled: busy,
            'aria-label': L.use + ' ' + style.name,
            title: busy ? L.busyTitle : L.useTitle,
            onClick: () => { onUse(style) },
          }, busy ? L.busy : L.use)),
        shot !== null && !shotBroken
          ? h('div', { className: 'sk-shot-frame' },
            h('img', {
              className: 'sk-shot',
              src: shot,
              alt: style.name + ' showcase',
              loading: 'lazy',
              decoding: 'async',
              draggable: false,
              onError: () => { setShotBroken(true) },
            }))
          : h('div', { className: 'sk-cover-frame' },
            h(Cover, { style, className: 'sk-detail-cover' })),
        h(SampleBar, { style }),
        h('p', { className: 'sk-detail-desc' }, style.description),
        h('div', { className: 'sk-meta' },
          h('div', null,
            h('b', null, L.category),
            L.categories[style.category] || style.category),
          h('div', null,
            h('b', null, L.colors),
            [style.colors.primary, style.colors.secondary].concat(style.colors.accent || []).join(' · '))),
        style.keywords.length > 0
          ? h('div', null,
            h('h3', { className: 'sk-section-title' }, L.scenes),
            h('div', { className: 'sk-scene' }, style.keywords.slice(0, 8).map((keyword, index) =>
              h('span', { key: index }, keyword))))
          : null,
        style.doList.length > 0 || style.dontList.length > 0
          ? h('div', { className: 'sk-two' },
            bulletList(L.focus, style.doList, 'do'),
            bulletList(L.caution, style.dontList, 'dont'))
          : null,
        style.philosophy.length > 0
          ? h('div', null,
            h('h3', { className: 'sk-section-title' }, L.philosophy),
            h('p', { className: 'sk-philosophy' }, style.philosophy))
          : null,
        h('h3', { className: 'sk-section-title' }, L.colors),
        colorChips(style),
        h('h3', { className: 'sk-section-title' }, L.rules),
        h('pre', { className: 'sk-rules' }, style.rules))
    }

    function StylekitView(props) {
      const inputActions = props.inputActions
      const openView = props.openView
      const useInput = props.useInput
      const phase = typeof useInput === 'function' ? useInput(state => state.phase) : 'plain'
      const draft = typeof useInput === 'function' ? useInput(state => state.draft) : ''
      const busy = phase !== 'plain'
      const appliedSlug = useAppliedSlug()
      const appliedStyle = styleBySlug(appliedSlug)

      const [query, setQuery] = React.useState(browsing.query)
      const [category, setCategory] = React.useState(browsing.category)
      const [selected, setSelected] = React.useState(browsing.selected)
      const rootRef = React.useRef(null)
      const mountedRef = React.useRef(false)

      const visible = React.useMemo(() => {
        const needle = query.trim().toLowerCase()
        const list = STYLES.filter(style => {
          if (category !== 'all' && style.category !== category) return false
          if (needle.length === 0) return true
          const haystack = [style.name, style.nameEn, style.slug, style.description]
            .concat(style.keywords)
            .join(' ')
            .toLowerCase()
          return haystack.indexOf(needle) !== -1
        })
        // The style in force moves to the front so the next visit starts from it.
        if (appliedSlug !== null) {
          const index = list.findIndex(style => style.slug === appliedSlug)
          if (index > 0) list.unshift(list.splice(index, 1)[0])
        }
        return list
      }, [query, category, appliedSlug])

      const current = React.useMemo(() => {
        if (selected === null) return null
        for (const style of STYLES) { if (style.slug === selected) return style }
        return null
      }, [selected])

      /**
       * Applying a style runs the host `/style <slug>` command: the host records the style
       * and renders its rules into every later model step, and the command row lands in the
       * transcript. No prompt text is put in the composer and no message is sent.
       */
      const send = React.useCallback(style => {
        setAppliedSlug(style.slug)
        if (inputActions === undefined) return
        inputActions.setDraft('/style ' + style.slug)
        window.requestAnimationFrame(() => {
          inputActions.submit()
          if (typeof openView === 'function') openView('chat', '')
        })
      }, [inputActions, openView])

      const clear = React.useCallback(() => {
        setAppliedSlug(null)
        if (inputActions === undefined) return
        inputActions.setDraft('/style clear')
        window.requestAnimationFrame(() => { inputActions.submit() })
      }, [inputActions])

      const open = React.useCallback(style => {
        savedScroll = snapshotScroll(rootRef.current)
        browsing.selected = style.slug
        setSelected(style.slug)
      }, [])

      const back = React.useCallback(() => {
        browsing.selected = null
        setSelected(null)
      }, [])

      // Runs before paint. On mount the tab always starts at the top, because the shell
      // reuses the Chat scroll position (usually the bottom) for this view; afterwards a
      // detail starts at the top and closing it restores where the grid was left.
      React.useLayoutEffect(() => {
        const root = rootRef.current
        if (root === null) return
        if (!mountedRef.current) {
          mountedRef.current = true
          savedScroll = []
          clearScroll(root)
          return
        }
        if (selected !== null) clearScroll(root)
        else restoreScroll(savedScroll)
      }, [selected])

      // The mounted view commits inside the shell's own layout pass, so re-assert the
      // reset on the next frame in case that pass wrote the shared scroller afterwards.
      React.useEffect(() => {
        if (typeof window === 'undefined' || !window.requestAnimationFrame) return
        window.requestAnimationFrame(() => {
          if (mountedRef.current) clearScroll(rootRef.current)
        })
      }, [])

      if (current !== null) {
        return h('div', { className: 'sk-root', ref: rootRef },
          h('style', null, CSS),
          h('div', { className: 'sk-inner' },
            h(StyleDetail, {
              style: current,
              busy,
              isApplied: appliedSlug === current.slug,
              onUse: send,
              onBack: back,
            })))
      }

      return h('div', { className: 'sk-root', ref: rootRef },
        h('style', null, CSS),
        h('div', { className: 'sk-inner' },
          h('header', { className: 'sk-head' },
            h('div', { className: 'sk-title-row' },
              h('h2', { className: 'sk-title' }, L.title),
              h('span', { className: 'sk-count', role: 'status', 'aria-live': 'polite' },
                visible.length + ' / ' + STYLES.length + ' ' + L.unit),
              h('span', { className: 'sk-hint' }, draft !== '' ? L.hintDraft : L.hint)),
            h('input', {
              className: 'sk-search',
              type: 'text',
              value: query,
              'aria-label': L.title,
              placeholder: L.search,
              onChange: event => {
                browsing.query = event.target.value
                setQuery(browsing.query)
              },
            }),
            h('div', { className: 'sk-tabs', role: 'group', 'aria-label': L.title }, CATEGORY_IDS.map(id =>
              h('button', {
                key: id,
                type: 'button',
                className: 'sk-tab',
                'data-active': String(category === id),
                'aria-pressed': category === id,
                onClick: () => {
                  browsing.category = id
                  setCategory(id)
                },
              }, L.categories[id])))),
          visible.length === 0
            ? h('div', { className: 'sk-empty' }, L.empty)
            : h('div', { className: 'sk-grid' }, visible.map(style =>
              h(StyleCard, {
                key: style.slug,
                style,
                busy,
                isApplied: appliedSlug === style.slug,
                onUse: send,
                onOpen: open,
              })))))
    }

    /**
     * Transcript row for the host `/style` command: one line with the outcome, expandable
     * to the design prompt that is now in force. This is the confirmation the user sees in
     * the conversation, modelled on the command rows the shell already renders.
     */
    function StyleCommandCard(props) {
      const node = props.node
      const [open, setOpen] = React.useState(false)
      const slug = node !== undefined && node !== null && typeof node.args === 'string'
        ? node.args.trim().split(/\s+/)[0]
        : ''
      const style = styleBySlug(slug === '' || slug === 'clear' ? null : slug)
      const outcome = node !== undefined && node !== null ? node.outcome : undefined
      const text = outcome !== undefined && outcome !== null && typeof outcome.text === 'string' && outcome.text !== ''
        ? outcome.text
        : (L.applied + (style === null ? '' : ' · ' + style.name))
      return h('div', { className: 'sk-cmd' },
        h('style', null, CSS),
        h('div', { className: 'sk-cmd-row' },
          h('span', { className: 'sk-cmd-tag' }, '/style'),
          h('span', { className: 'sk-cmd-text' }, text),
          style !== null
            ? h('button', {
              type: 'button',
              className: 'sk-linkbtn',
              'aria-expanded': open,
              onClick: () => { setOpen(!open) },
            }, open ? L.collapse : L.expand)
            : null),
        open && style !== null ? h('pre', { className: 'sk-cmd-rules' }, promptTextFor(style)) : null)
    }

    return {
      name: 'stylekit-styles',
      inject: ['slots'],
      apply(ctx) {
        ctx.slots.inject('conversation.view', () => ctx.slots.register({
          name: 'conversation.view',
          id: 'stylekit',
          order: 50,
          label: () => L.tab,
        }, StylekitView))
        ctx.slots.inject('conversation.chat.commandview', () => ctx.slots.register({
          name: 'conversation.chat.commandview',
          key: 'style',
        }, StyleCommandCard))
      },
    }
  },
})
