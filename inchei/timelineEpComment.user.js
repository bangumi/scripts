// ==UserScript==
// @name         进度时间线显示评论
// @namespace    https://bgm.tv/group/topic/
// @homepage     https://bgm.tv/group/topic/418549
// @homepageURL  https://bgm.tv/group/topic/418549
// @version      0.1.11
// @description  在班固米显示动画进度时间线的对应评论
// @author       oov
// @match        https://bangumi.tv/
// @match        https://bgm.tv/
// @match        https://chii.in/
// @match        https://bangumi.tv/user/*/timeline*
// @match        https://bgm.tv/user/*/timeline*
// @match        https://chii.in/user/*/timeline*
// @icon         https://bgm.tv/img/favicon.ico
// @grant        unsafeWindow
// @grant        GM_xmlhttpRequest
// @connect      next.bgm.tv
// @license      MIT
// @connect      bgm.tv
// @gf           https://greasyfork.org/zh-CN/scripts/529610
// @gadget       https://bgm.tv/dev/app/3654
// ==/UserScript==

(function () {
  'use strict';

  if (typeof GM_xmlhttpRequest !== 'function') return;

  const page = typeof unsafeWindow === 'undefined' ? window : unsafeWindow;

  const musumeCN = {
    '10': '紧张 1',
    '11': '紧张 2',
    '12': '惊吓',
    '13': '汗',
    '14': '生气',
    '15': '庆祝',
    '16': '自我安慰',
    '17': '哭 1',
    '18': '哭 2',
    '19': '哭 3',
    '20': '死亡',
    '21': '头晕',
    '22': '呆 1',
    '23': '呆 2',
    '24': '呆 3',
    '25': '呆(贴纸) 1',
    '26': '呆(贴纸) 2',
    '27': '呆(贴纸) 3',
    '28': '催眠',
    '29': '笑',
    '30': '笑(指)',
    '31': '害羞 1',
    '32': '害羞 2',
    '33': '睡觉(普通)',
    '34': '睡觉(准备阶段1)',
    '35': '睡觉(准备阶段2)',
    '36': '睡觉 (UU)',
    '37': '闲置',
    '38': '闲置 2',
    '39': '说话',
    '40': '说话 2',
    '41': '期待',
    '42': '唱歌',
    '43': '到达',
    '44': '到达(拿筷子)',
    '45': '到达(拿勺子)',
    '46': '摇铃',
    '47': '敲头',
    '48': '蛋糕',
    '49': '抓拍(手机)',
    '50': '抓拍(摄像机)',
    '51': '驾驶',
    '52': '喝(饮料杯)',
    '53': '馋(筷子)',
    '54': '馋(刀叉)',
    '55': '撬棍 1',
    '56': '撬棍 2',
    '57': '撬棍 3',
    '58': '坐牢 1',
    '59': '坐牢 2',
    '60': '刀 1',
    '61': '刀 2',
    '62': '荧光棒 1',
    '63': '荧光棒 2',
    '64': '冒泡 1',
    '65': '冒泡 2',
    '66': '爱心 1',
    '67': '爱心 2',
    '68': '爱心 3',
    '69': '静音 1',
    '70': '静音 2',
    '71': '记录 1',
    '72': '记录 2',
    '73': '红包 1',
    '74': '红包 2',
    '75': '玫瑰',
    '76': '情书',
    '77': '钱',
    '78': '要米',
    '79': '摸头',
    '80': '说教',
    '81': '指',
    '82': '吃',
    '83': '画板',
    '84': '反向点赞',
    '85': '点赞',
    '86': '行',
    '87': '打字(普通)',
    '88': '打字(生气)',
    '89': '打字(恼怒)',
    '90': '工作(普通)',
    '91': '工作(生气)',
    '92': '工作(小睡)',
    '93': '工作(疲倦)',
    '94': 'Raid 1',
    '95': 'Raid 2',
    '96': '舔舔',
    '99': 'Bug',
    '100': '加油',
    '101': '复活节',
    '102': '枪',
    '103': '扩音器',
    '104': '带薪拉屎(简单模式)',
    '105': '带薪拉屎(困难模式)',
    '106': '加载',
    '107': '喷剂',
    '108': '停止工作',
    '109': '墨镜',
    '110': '像素墨镜',
    '111': '墨镜拿下来',
    '112': '拍蝇',
    '113': '胶带',
    '114': '垃圾桶',
    '115': '垃圾桶(闲置)',
    '116': '垃圾桶(说话)',
    '117': '垃圾桶(说教)',
    '118': '主意',
    '06': '叹号',
    '07': '问号',
    '08': '点头',
    '09': '摇头',
    '01': 'Bits',
    '02': '硬币',
    '03': '喜欢',
    '04': '点赞',
    '05': '收藏'
  };

  const escapeHtml = text => text.replace(/[&<>"]/g, char => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;'
  })[char]);

  function bbcodeToHtml(bbcode, depth = 0, maxDepth = 10) {
    const codeBlocks = [];
    if (!depth) {
      bbcode = bbcode.replace(/\[code\]([\s\S]*?)\[\/code\]/g, (_, content) => {
        codeBlocks.push(content);
        return `\x01CODE_${codeBlocks.length - 1}_CODE\x01`;
      });
      // 转义原始内容（包括属性引号）；递归处理的内容已经转义过。
      bbcode = escapeHtml(bbcode);
      const p = [];
      bbcode = bbcode.replace(/\[(img|url)(?:=[^\]]*)?\].*?\[\/(img|url)\]/g, m => `\x00${p.push(m)-1}\x00`)
        .replace(/https?:\/\/[^\s[\]]+/g, '[url=$&]$&[/url]')
      // eslint-disable-next-line no-control-regex
        .replace(/\x00(\d+)\x00/g, (_, i) => p[i]);
      const gifIds = new Set([11, 23, 500, 501, 505, 515, 516, 517, 518, 519, 521, 522, 523]);
      bbcode = bbcode
        .replace(/\(bgm(\d+)\)/g, (_, n) => {
          const num = +n;
          const url = num <= 23
            ? `/img/smiles/bgm/${num.toString().padStart(2, '0')}.${gifIds.has(num) ? 'gif' : 'png'}`
            : num < 200
              ? `/img/smiles/tv/${(num - 23).toString().padStart(2, '0')}.gif`
              : num < 500
                ? `/img/smiles/tv_vs/bgm_${num}.png`
                : `/img/smiles/tv_500/bgm_${num}.${gifIds.has(num) ? 'gif' : 'png'}`;
          return `<img src="${url}" smileid="${num + 16}" alt="(bgm${num})"${[124, 125].includes(num) ? ' width="21"' : ''}>`;
        })
        .replace(/\(bmo([A-Za-z0-9-]+)\)/g, (_, code) => {
          return `<span class="bmo" data-code="(bmo${code})"><canvas class="bmoji-canvas" style="width: 21px; height: 21px;" width="63" height="63"></canvas></span>`;
        })
        .replace(/\((musume|blake)_(\d+)\)/g, (_, role, num) => {
          const padded = num.toString().padStart(2, '0');
          return `<img src="//lain.bgm.tv/img/smiles/${role}/${role}_${padded}.gif" class="smile smile-dynamic smile-musume" smileid="${role}_${padded}" alt="(${role}_${padded})" title="${
            musumeCN[padded]
          }" />`;
        })
        .replace(/\[img(?:=(\d+),(\d+))?\]([^[]+)\[\/img\]/g, (_, w, h, url) =>
          `<img class="code" src="${url.trim()}" rel="noreferrer" referrerpolicy="no-referrer" alt="${url.trim()}" loading="lazy"${w && h ? ` width="${w}" height="${h}"` : ''}>`
        )
        .replace(/\[photo(?:=\d+)?\]([^[]+)\[\/photo\]/g, (_, c) =>
          `<img class="code" src="//lain.bgm.tv/pic/photo/l/${c}" rel="noreferrer" referrerpolicy="no-referrer" alt="photo" loading="lazy">`
        )
        .replace(/\n/g, '<br>');
    }

    if (depth >= maxDepth) return bbcode;

    const tags = {
      'float': (v, c) => `<span style="float:${v}">${c}</span>`,
      'size': (v, c) => `<span style="font-size:${v}px">${c}</span>`,
      'url': (v, c) => {
        const reg = /^https?:\/\/(chii\.in|bgm\.tv|bangumi\.tv)/;
        v = v.replace(reg, location.origin);
        c &&= c.replace(reg, location.origin);
        if (!/^(?:https?:\/\/|\/(?!\/))/i.test(v)) return c ?? v;
        return `<a class="l" href="${v}" target="_blank" rel="nofollow external noopener noreferrer">${c ?? v}</a>`;
      },
      'align': (v, c) => `<p align="${v}">${c}</p>`,
      'color': (v, c) => `<span style="color:${v};">${c}</span>`,
      'b': c => `<span style="font-weight:bold">${c}</span>`,
      'i': c => `<span style="font-style:italic">${c}</span>`,
      'u': c => `<span style="text-decoration:underline">${c}</span>`,
      's': c => `<span style="text-decoration:line-through">${c}</span>`,
      'mask': c => `<span class="text_mask" style="background-color:#555;color:#555;border:1px solid #555;"><span class="inner">${c}</span></span>`,
      'quote': c => `<div class="quote"><q>${c}</q></div>`,
      'left': c => `<p style="text-align:left">${c}</p>`,
      'right': c => `<p style="text-align:right">${c}</p>`,
      'center': c => `<p style="text-align:center">${c}</p>`,
      'code': c => `<div class="codeHighlight"><pre>${c}</pre></div>`,
    };

    let updated = false;
    let processed = bbcode
      .replace(/\[([a-z]+)=([^\]]+)\]([\s\S]*?)\[\/\1\]/gi, (m, t, v, c) => {
        if (tags[t]) {
          updated = true;
          return tags[t](v, bbcodeToHtml(c, depth + 1, maxDepth));
        }
        return m;
      })
      .replace(/\[([a-z]+)\]([\s\S]*?)\[\/\1\]/gi, (m, t, c) => {
        if (tags[t]) {
          updated = true;
          return tags[t](bbcodeToHtml(c, depth + 1, maxDepth));
        }
        return m;
      });

    if (!depth) {
      // eslint-disable-next-line no-control-regex
      processed = processed.replace(/\x01CODE_(\d+)_CODE\x01/g, (_, i) => {
        console.log(codeBlocks[i]);
        const escaped = codeBlocks[i].replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
        return `<div class="codeHighlight"><pre>${escaped.replaceAll('\n', '\n<br>')}</pre></div>`;
      });
    }

    return updated ? bbcodeToHtml(processed, depth + 1, maxDepth) : processed;
  }

  async function renderBMO(root) {
    if (!page.Bmoji) {
      const version = page.CHOBITS_VER;
      const script = document.createElement('script');
      script.src = `/js/lib/bmo/bmo.js${version ? `?${version}` : ''}`;
      document.head.appendChild(script);
      await new Promise((resolve, reject) => {
        script.onload = () => {
          resolve();
        };
        script.onerror = () => {
          reject(new Error('failed to load bmo'));
        };
      });
    }
    page.Bmoji.renderAll(root);
  }

  page.bbcodeToHtml = bbcodeToHtml;
  page.renderBMO = renderBMO;
})();

/*
 * 兼容性：
 * - [加载更多](https://bgm.tv/dev/app/432)
 */

(async function () {
  'use strict';

  const page = typeof unsafeWindow === 'undefined' ? window : unsafeWindow;
  const cloudSettings = typeof GM_info === 'undefined' ? page.chiiApp?.cloud_settings : null;
  if (cloudSettings && page.chiiLib?.ukagaka?.addGeneralConfig) {
    page.chiiLib.ukagaka.addGeneralConfig({
      title: '进度时间线模糊防剧透',
      name: 'eptlNetabare',
      type: 'radio',
      defaultValue: 'on',
      getCurrentValue: () => cloudSettings.get('eptlNetabare') || 'on',
      onChange: v => {
        cloudSettings.update({ eptlNetabare: v });
        updateStyle(v === 'off');
      },
      options: [
        { value: 'on', label: '关闭' },
        { value: 'off', label: '开启' }
      ]
    });
  }

  const FACE_KEY_GIF_MAPPING = {
    '0': '44',
    '140': '101',
    '80': '41',
    '54': '15',
    '85': '46',
    '104': '65',
    '88': '49',
    '62': '23',
    '79': '40',
    '53': '14',
    '122': '83',
    '92': '53',
    '118': '79',
    '141': '102',
    '90': '51',
    '76': '37',
    '60': '21',
    '128': '89',
    '47': '08',
    '68': '29',
    '137': '98',
    '132': '93'
  };

  const style = document.createElement('style');
  const css = (strings, ...values) => strings.reduce((res, str, i) => res + str + (values[i] ?? ''), '');
  function updateStyle(shouldntNetabare) {
    style.textContent = css`
      .skeleton {
        background-color: #e0e0e0;
        border-radius: 4px;
        position: relative;
        overflow: hidden;
      }
      .skeleton::after {
        content: '';
        position: absolute;
        top: 0;
        left: 0;
        right: 0;
        bottom: 0;
        background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.5), transparent);
        animation: shimmer 1.5s infinite;
      }
      @keyframes shimmer {
        0% { transform: translateX(-100%); }
        100% { transform: translateX(100%); }
      }
      html[data-theme="dark"] .skeleton {
        background-color: #333;
      }
      html[data-theme="dark"] .skeleton::after {
        background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.2), transparent);
      }
      .comment-skeleton {
        max-width: 500px;
        height: 32.4px;
        margin-top: 5px;
        margin-bottom: 5px;
        border-radius: 5px;
        border: 1px solid transparent;
      }

      .netabare-comment-container {
        max-height: 200px;
        overflow: auto;
        scrollbar-width: thin;
      }
      ${shouldntNetabare ? css`
        .netabare-comment-container .netabare-comment {
          filter: blur(4px);
          transition: filter 200ms cubic-bezier(1, 0, 0, 1) 100ms;
        }
        .netabare-comment-container .netabare-comment img:not([smileid]) {
          filter: blur(3em);
          clip-path: inset(0);
          transition: filter 200ms cubic-bezier(1, 0, 0, 1) 100ms;
        }` : ''}
      ${shouldntNetabare ? css`
        .netabare-comment-container:is(:hover, :focus) .netabare-comment {
          filter: blur(0);
        }
        .netabare-comment-container:is(:hover, :focus) .netabare-comment img:not([smileid]) {
          filter: blur(0);
        }` : ''}
      .comment.comment-failed {
        opacity: .4;
      }
      .comment.comment-failed:is(:hover, :focus) {
        opacity: 1;
      }
    `;
  }
  updateStyle(cloudSettings ? cloudSettings.get('eptlNetabare') === 'off' : localStorage.getItem('incheijs_eptl_nonetabare') === 'true');
  document.head.appendChild(style);

  class LocalStorageWithExpiry {
    constructor() {
      this.prefix = 'incheijs_eptl_';
      this.initialize();
      this.ttl = 240; // 分钟
    }

    // 初始化时清理过期项
    initialize() {
      Object.keys(localStorage).forEach((key) => {
        if (key.startsWith(this.prefix)) {
          const item = JSON.parse(localStorage.getItem(key));
          if (this.isExpired(item)) localStorage.removeItem(key);
        }
      });
    }

    isExpired(item) {
      return item && item.expiry && Date.now() > item.expiry;
    }

    setItem(key, value) {
      const storageKey = `${this.prefix}${key}`;
      const expiry = Date.now() + this.ttl * 60 * 1000;
      const item = { value, expiry };
      localStorage.setItem(storageKey, JSON.stringify(item));
    }

    getItem(key) {
      const storageKey = `${this.prefix}${key}`;
      const item = JSON.parse(localStorage.getItem(storageKey));
      if (this.isExpired(item)) {
        localStorage.removeItem(storageKey);
        return null;
      }
      return item ? item.value : null;
    }

    removeItem(key) {
      const storageKey = `${this.prefix}${key}`;
      localStorage.removeItem(storageKey);
    }
  }
  const storage = new LocalStorageWithExpiry();

  const epCommentsCache = new Map();
  const subjectEpIdCache = new Map();

  const myUsername = document.querySelector('#dock a').href.split('/').pop();
  const menu = document.querySelector('#timelineTabs');
  const tmlContent = document.querySelector('#tmlContent');

  const epExists = focused => ['tab_all', 'tab_progress'].includes(focused.id);
  const isEpTl = li => {
    const subjectOrEpLink = li.querySelector(`a.l[href^="${location.origin}/subject/"]`);
    return subjectOrEpLink?.href.includes('/ep/') || subjectOrEpLink?.previousSibling.textContent.trim() === '完成了'; // 主页和时光机前后空格不同
  };
  const hasGMRequest = typeof GM_xmlhttpRequest === 'function';
  const getCommentData = hasGMRequest ? getEpComments : getDOM;
  const superGetEpComments = beDistinctConcurrentRetryCached(getCommentData, {
    cacheMap: epCommentsCache,
    genKey: arg => hasGMRequest ? arg : arg.split('/').pop(),
    maxRetries: hasGMRequest ? 3 : 2,
    maxCacheSize: hasGMRequest ? 5 : 3
  });
  const superGetSubjectEpId = beDistinctConcurrentRetryCached(getSubjectEpId, { maxCacheSize: 10, cacheMap: subjectEpIdCache, genKey: (subjectId, epNum) => `${subjectId}_${epNum}` });
  let loading = false; // 兼容加载更多，避免连续点击导致重复

  // 初始
  const initialTab = document.querySelector('#timelineTabs .focus');
  if (epExists(initialTab)) {
    lazyLoadLis([...tmlContent.querySelectorAll('li')].filter(isEpTl));
  }

  // 翻页
  tmlContent.addEventListener('click', e => {
    if (loading || !e.target.classList.contains('p')) return;
    const text = e.target.textContent;

    let toObserve, getLis;
    if (['下一页 ››', '‹‹上一页'].includes(text)) {
      superGetEpComments.abortAll();
      toObserve = tmlContent;
      getLis = addedNodes => [...addedNodes].find((node) => node.id === 'timeline')?.querySelectorAll(':scope li');
    } else if (['加载更多', '再来点'].includes(text)) {
      // 兼容加载更多
      toObserve = document.querySelector('#timeline');
      getLis = addedNodes => [...addedNodes].filter((node) => node.tagName === 'UL').flatMap((ul) => [...ul.children]);
    } else {
      return;
    }

    const observer = new MutationObserver(mutations => {
      const focused = document.querySelector('#timelineTabs .focus');
      if (!epExists(focused)) return;
      for (const mutation of mutations) {
        const { addedNodes } = mutation;
        let addedLis = getLis(addedNodes);
        addedLis &&= [...addedLis].filter(isEpTl);
        if (!addedLis || addedLis.length === 0) continue;
        observer.disconnect();
        lazyLoadLis(addedLis);
        loading = false;
      }
    });
    observer.observe(toObserve, { childList: true });
    loading = true;
  }, true);

  // 切换Tab
  let loadedObserver, currentResolve;
  const loadbarRemoved = (mutations) => mutations.some(mutation => [...mutation.removedNodes].some(node => node.classList?.contains('loading')));
  const initLoadedObserver = () => {
    if (loadedObserver) return;
    loadedObserver = new MutationObserver(mutations => {
      if (loadbarRemoved(mutations)) {
        loadedObserver.disconnect();
        currentResolve();
        currentResolve = null;
      }
    });
  };
  menu.addEventListener('click', async (e) => {
    loadedObserver?.disconnect();
    if (e.target.tagName !== 'A' || !epExists(e.target)) return;
    superGetEpComments.abortAll();
    await (new Promise(resolve => {
      currentResolve = resolve;
      initLoadedObserver();
      loadedObserver.observe(tmlContent, { childList: true });
    }));
    let originalItems = [...document.querySelectorAll('#timeline li')].filter(isEpTl);
    lazyLoadLis(originalItems);
  }, true);

  function lazyLoadLis(lis) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const li = entry.target;
            loadComments(li);
            observer.unobserve(li);
          }
        });
      },
      { threshold: 0.1 }
    );
    lis.forEach((li) => observer.observe(li));
  }

  async function loadComments(tl) {
    let comment = storage.getItem(tl.id);
    const inexist = comment?.inexist;
    let epA, epUrl, epId = comment?.epId;
    if (inexist && !epId) return;

    const subjectOrEpLink = tl.querySelector(`a.l[href^="${location.origin}/subject/"]`);
    const card = tl.querySelector('.card');
    const isWcl = !!epId || !subjectOrEpLink.href.includes('/ep/');

    const skeleton = document.createElement('div');
    skeleton.className = 'comment-skeleton skeleton';

    if (isWcl) {
      const subjectId = subjectOrEpLink.href.split('/').pop();
      const progText = subjectOrEpLink.nextSibling;
      const progTextFrag = progText.textContent.split(' ');
      const epNum = +progTextFrag[1];
      if (Number.isNaN(epNum)) return;

      try {
        if (!epId) {
          card.before(skeleton);
          epId = await superGetSubjectEpId(subjectId, epNum);
        }
        epUrl = `/subject/ep/${epId}`;
        epA = document.createElement('a');
        epA.className = 'l';
        epA.href = epUrl;
        epA.textContent = epNum;
        const newProgText = document.createTextNode(` ${progTextFrag.slice(2).join(' ')}`);
        progText.replaceWith(' ', epA, newProgText);

        if (inexist) {
          skeleton.remove();
          return;
        }
      } catch (error) {
        console.error(tl, error);
        card.before(makeReloadBtn(tl, '获取章节 ID 失败，点击重试'));
        skeleton.remove();
        return;
      }
    } else {
      epA = subjectOrEpLink;
      epUrl = epA.href;
      epId = epUrl.split('/').pop();
    }

    const footer = tl.querySelector('.post_actions.date');
    const userId = tl.dataset.itemUser || location.pathname.split('/')?.[2];

    card.before(skeleton);

    try {
      if (!comment || epCommentsCache.has(epId)
        || Object.keys(comment).length === 1 && Object.keys(comment)[0] === 'epId') {
        const data = await superGetEpComments(hasGMRequest ? epId : epUrl);
        const rawComment = hasGMRequest
          ? data.find(comment => comment.user.username === userId && comment.content)
          : getUserCommentFromDom(userId, data);
        if (!rawComment) {
          storage.setItem(tl.id, { inexist: true, ...(isWcl && { epId }) });
          throw new Error('No comment found');
        }
        const id = hasGMRequest ? rawComment.id : rawComment.id.slice(5);
        comment = {
          html: hasGMRequest ? page.bbcodeToHtml(rawComment.content) : rawComment.querySelector('.message').innerHTML.trim(),
          id,
          tietie: hasGMRequest ? rawComment.reactions?.length ? getDataLikesList(epId, rawComment.reactions) : null : getTietieFromDom(id, data),
          ...(isWcl && { epId })
        };
        storage.setItem(tl.id, comment);
      }

      const { html, id, tietie } = comment;
      const commentBlock = document.createElement('div');
      commentBlock.className = 'comment netabare-comment-container';
      commentBlock.role = 'button';
      commentBlock.tabIndex = '0';
      commentBlock.innerHTML = `<span class="netabare-comment">${html}</span>`;
      card.before(commentBlock);
      page.renderBMO?.(commentBlock);

      epA.href = `${epUrl}#post_${id}`;

      footer.insertAdjacentHTML('beforebegin', `<div class="likes_grid" id="likes_grid_${id}"></div>`);
      footer.insertAdjacentHTML('afterbegin', /* html */`
        <div class="action dropdown dropdown_right">
        <a href="javascript:void(0);" class="icon like_dropdown"
          data-like-type="11"
          data-like-main-id="${epId}"
          data-like-related-id="${id}"
          data-like-tpl-id="likes_reaction_menu">
          <span class="ico ico_like">&nbsp;</span>
          <span class="title">贴贴</span>
        </a>
        </div>
      `);
      page.chiiLib.likes.updateGridWithRelatedID(id, tietie);
      page.chiiLib.likes.init();
    } catch (error) {
      if (error.message !== 'No comment found') {
        console.error(tl, error);
        if (isWcl) storage.setItem(tl.id, { epId });
        card.before(makeReloadBtn(tl, '获取章节评论失败，点击重试'));
      } else {
        console.log(tl, '未找到评论');
      }
    } finally {
      skeleton.remove();
    }
  }

  function makeReloadBtn(tl, message) {
    const btn = document.createElement('div');
    btn.className = 'comment comment-failed';
    btn.textContent = message;
    btn.style.cursor = 'pointer';
    btn.role = 'button';
    btn.tabIndex = 0;
    btn.onclick = () => {
      btn.remove();
      loadComments(tl);
    };
    return btn;
  }

  async function getEpComments(episodeId) {
    return new Promise((resolve, reject) => {
      GM_xmlhttpRequest({
        method: 'GET',
        url: `https://next.bgm.tv/p1/episodes/${episodeId}/comments`,
        onload: function (response) {
          if (response.status >= 200 && response.status < 300) {
            resolve(JSON.parse(response.responseText));
          } else {
            reject(new Error(`请求 ${episodeId} 评论区失败，状态码: ${response.status}`));
          }
        },
        onerror: function (e) {
          reject(new Error(`请求出错: ${e.status}`));
        }
      });
    });
  }

  function getUserCommentFromDom(userId, dom) {
    return [...dom.querySelectorAll('#comment_list .row_reply')]
      .find(comment => comment.dataset.itemUser === userId && !comment.querySelector('.message .tip_collapsed'));
  }

  function getTietieFromDom(postId, dom) {
    const script = dom.querySelector('#likes_reaction_grid_item + script');
    const line = script?.textContent.trim().split('\n')[0];
    if (line?.includes('data_likes_list')) {
      return JSON.parse(line.slice('var data_likes_list = '.length, -1))[postId];
    }
  }

  async function getDOM(url) {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return new DOMParser().parseFromString(await response.text(), 'text/html');
  }

  function getSubjectEpIdFromDOM(subjectId, epNum) {
    if (location.pathname.includes('/user/')) return null;
    try {
      const epEles = [...document.querySelectorAll('.load-epinfo')];
      const epTlEles = [...document.querySelectorAll('.tml_item')].filter(isEpTl);
      return (epEles.find(epEle => {
        const epEleSubjectId = epEle.getAttribute('subject_id');
        const epEleEpNum = +epEle.textContent;
        return (epEleSubjectId === subjectId && epEleEpNum === epNum);
      }) || epTlEles.find(epTlEle => {
        const epLink = epTlEle.querySelector(':is(.info, .info_full) a.l:last-of-type');
        const epTlEleSubjectId = epTlEle.querySelector('.card a').href.split('/').pop();
        const epTlEleEpNum = +epLink.textContent.split(' ')[0].split('.')[1];
        if (Number.isNaN(epTlEleEpNum)) return false;
        return (epTlEleSubjectId === subjectId && epTlEleEpNum === epNum);
      }))?.href.split('/').pop();
    } catch (e) {
      console.error(e);
    }
  }

  async function getSubjectEpId(subjectId, epNum) {
    const epIdInDOM = getSubjectEpIdFromDOM(subjectId, epNum);
    if (epIdInDOM) return epIdInDOM;
    const response = await fetch(`https://api.bgm.tv/v0/episodes?subject_id=${subjectId}&limit=1&offset=${epNum - 1}`);
    if (!response.ok) throw new Error(`请求 ${subjectId} ep${epNum} ID 失败，状态码: ${response.status}`);
    const { data } = await response.json();
    // https://github.com/bangumi/api/issues/242
    if (!data.length) throw new Error(`未找到 ${subjectId} ep${epNum}`);
    return data[0].id;
  }

  function getDataLikesList(mainID, reactions) {
    return reactions.reduce((acc, i) => {
      acc[i.value] = {
        type: 11,
        main_id: mainID,
        value: i.value,
        total: i.users.length,
        emoji: FACE_KEY_GIF_MAPPING[i.value],
        users: i.users,
        selected: i.users.some(user => user.id === page.CHOBITS_UID)
      };
      return acc;
    }, {});
  }

  function beDistinctConcurrentRetryCached(requestFunction, options = {}) {
    const {
      maxConcurrency = 3,
      maxRetries = 3,
      retryDelay = 1000,
      maxCacheSize = 5,
      cacheMap, // ep comments 缓存会在外部调用
      genKey = (arg1) => arg1,
    } = options;

    const pendingRequests = new Map();
    const activeRequests = new Set();
    const abortControllers = new Map();

    const wrapped = async (...args) => {
      const key = genKey(...args);
      if (cacheMap.has(key)) {
        console.log(`Returning cached result for ${key}`);
        const result = cacheMap.get(key);
        cacheMap.delete(key);
        cacheMap.set(key, result);
        return result;
      }

      if (pendingRequests.has(key)) {
        console.log(`Request to ${key} is already pending, waiting...`);
        return pendingRequests.get(key);
      }

      while (activeRequests.size >= maxConcurrency) {
        console.log(`Max concurrency (${maxConcurrency}) reached, waiting...`);
        await Promise.race([...activeRequests]);
      }

      try {
        const requestPromise = (async () => {
          let retries = 0;
          while (retries <= maxRetries) {
            try {
              const result = await requestFunction(...args);
              if (cacheMap.size > maxCacheSize) {
                const oldestKey = cacheMap.keys().next().value;
                cacheMap.delete(oldestKey);
              }
              cacheMap.set(key, result);
              return result;
            } catch (error) {
              retries++;
              if (retries > maxRetries) {
                throw new Error(`Request to ${key} failed after ${maxRetries} retries: ${error.message}`, { cause: error });
              }
              console.log(`Request to ${key} failed: ${error.message}, retrying(${retries} / ${maxRetries})...`);
              await new Promise((resolve) => setTimeout(resolve, retryDelay));
            }
          }
        })();

        const manageActiveRequests = (async () => {
          activeRequests.add(requestPromise);
          try {
            return await requestPromise;
          } finally {
            activeRequests.delete(requestPromise);
          }
        })();

        pendingRequests.set(key, manageActiveRequests);
        return await manageActiveRequests;
      } finally {
        pendingRequests.delete(key);
      }
    };

    wrapped.abortAll = () => {
      abortControllers.forEach((controller) => controller.abort());
      abortControllers.clear();
      activeRequests.clear();
      pendingRequests.clear();
    };

    return wrapped;
  }

  // 键盘操作
  document.addEventListener('click', e => {
    if (e.target.classList.contains('netabare-comment-container')) e.target.focus();
  }, true);

  // 保存贴贴变化
  const originalReq = page.chiiLib.likes.req;
  page.chiiLib.likes.req = (ele) => {
    const tlId = ele.closest('.tml_item').id;
    const comment = storage.getItem(tlId);
    if (!comment) return originalReq.call(this, ele);

    const id = new URLSearchParams(ele.href).get('id');
    const originalAjax = $.ajax;
    $.ajax = (options) => {
      const originalSuccess = options.success;
      options.success = function (json) {
        originalSuccess.call(this, json);
        const tietie = json.data?.[id];
        if (tietie) {
          comment.tietie = tietie;
        } else {
          const originalTietie = comment.tietie;
          const onlyValue = (arr, filter) => arr.length === 1 && filter(arr[0]);

          // 频繁贴贴会导致返回 undefined，此时不应该清除贴贴数据
          if (!originalTietie || onlyValue(Object.keys(originalTietie), key => onlyValue(originalTietie[key].users, user => user.username === myUsername))) {
            comment.tietie = null;
          }
        };
        storage.setItem(tlId, comment);
      };
      const result = originalAjax.call(this, options);
      $.ajax = originalAjax;
      return result;
    };
    originalReq.call(this, ele);
  };
})();
