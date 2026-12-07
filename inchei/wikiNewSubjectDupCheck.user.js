// ==UserScript==
// @name         创建条目重名检查
// @namespace    bangumi.new.subject.dup.check
// @version      0.4.0
// @description  创建条目前用搜索 API 查重，存在同名条目时要求先修改条目名；书籍另用 ISBN 查重
// @author       you
// @icon         https://bgm.tv/img/favicon.ico
// @match        http*://bgm.tv/new_subject/*
// @match        http*://bangumi.tv/new_subject/*
// @match        http*://chii.in/new_subject/*
// @grant        none
// @license      MIT
// ==/UserScript==

(function () {
  'use strict';

  const form = document.querySelector('form[name=create_subject]');
  if (!form || !/^\/new_subject\/\d+$/.test(location.pathname)) return;

  // 页面顶部 secTab 的选中项即当前条目类型，如 /new_subject/1
  const secTabHref = document.querySelector('ul.secTab a.selected')?.getAttribute('href') || location.pathname;
  const subjectType = Number(secTabHref.split('/').pop());
  const titleInput = form.querySelector('[name="subject_title"]');
  const submitBtn = form.querySelector('[name=submit]');
  if (!titleInput) return;

  // 按钮"查重中……"指示
  const statusEl = document.createElement('span');
  statusEl.id = 'dupCheckStatus';
  statusEl.textContent = '';
  if (submitBtn) submitBtn.insertAdjacentElement('afterend', statusEl);

  // 旧API结果为空时会发生CORS错误，见 quickSearch；旧索引收录慢，新建条目可能搜不到（如 anime "LOVE"）。
  // 故先查旧 API，无完全同名再查新 API 补漏；新 API 用 POST，空结果也不会触发 CORS 错误
  const nameEq = (title) => (item) => norm(item.name) === norm(title) || norm(item.name_cn) === norm(title);
  async function searchLegacy(keyword, type) {
    try {
      const res = await fetch(`https://api.bgm.tv/search/subject/${encodeURIComponent(keyword)}?type=${type}&max_results=25`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return (await res.json()).list || [];
    } catch (e) {
      console.warn('重名检查：旧 API 搜索失败', e);
      return [];
    }
  }

  async function searchNeo(keyword, filter) {
    try {
      const res = await fetch('https://api.bgm.tv/v0/search/subjects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ keyword, filter })
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return (await res.json()).data || [];
    } catch (e) {
      console.warn('重名检查：新 API 搜索失败', e);
      return [];
    }
  }

  const normIsbn = (str) => String(str || '').replace(/-/g, '').trim().toUpperCase();
  const isIsbn = (value) => /^[0-9X]{10,13}$/.test(normIsbn(value));

  const isbn13Check = (body) => {
    const sum = [...body].reduce((acc, ch, i) => acc + Number(ch) * (i % 2 ? 3 : 1), 0);
    return String((10 - (sum % 10)) % 10);
  };

  const isbn10To13 = (isbn) => {
    if (!/^[0-9]{9}[0-9X]$/.test(isbn)) return '';
    const body = `978${isbn.slice(0, 9)}`;
    return body + isbn13Check(body);
  };

  const isbn13To10 = (isbn) => {
    if (!/^978[0-9]{10}$/.test(isbn)) return '';
    const body = isbn.slice(3, 12);
    const sum = [...body].reduce((acc, ch, i) => acc + Number(ch) * (10 - i), 0);
    const check = (11 - (sum % 11)) % 11;
    return body + (check === 10 ? 'X' : String(check));
  };

  const ISBN_SEP = /[\s,，;；、/|{}[\]]+/;
  const isbnTokens = (text) => String(text ?? '').split(ISBN_SEP).map(normIsbn).filter(isIsbn);

  function extractIsbns() {
    const infobox = document.querySelector('#subject_infobox')?.value || '';
    const values = [
      [...infobox.matchAll(/^\|ISBN\s*=\s*\{([\s\S]*?)^\}/gim)].map((m) => m[1]),
      [...infobox.matchAll(/^\|ISBN\s*=(.+)$/gim)].map((m) => m[1])
    ];
    return [...new Set(values.flat().flatMap(isbnTokens))];
  }

  async function fetchSubjectInfo(id) {
    try {
      const res = await fetch(`https://api.bgm.tv/v0/subjects/${id}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    } catch (e) {
      console.warn('重名检查：获取条目详情失败', id, e);
      return null;
    }
  }

  const isbnVariants = (isbn) => {
    const value = normIsbn(isbn);
    return [value, isbn10To13(value), isbn13To10(value)].filter(Boolean);
  };

  function valueTexts(value) {
    if (Array.isArray(value)) return value.flatMap(valueTexts);
    if (value && typeof value === 'object') return valueTexts(Object.values(value));
    return [String(value ?? '')];
  }

  const hasIsbn = (info, isbns) => {
    const wanted = new Set(isbns.flatMap(isbnVariants));
    return (info.infobox || [])
      .flatMap((item) => valueTexts(item.value))
      .flatMap(isbnTokens)
      .some((value) => wanted.has(value));
  };

  const norm = (str) => String(str || '').trim().toLowerCase().replace(/\s+/g, ' ');

  function dedupe(list) {
    const seen = new Set();
    return list.filter((item) => (seen.has(item.id) ? false : seen.add(item.id)));
  }

  // 样式沿用 wikiRelDiff / wikiMonoDiff 可拖动弹框的卡片外观
  const style = document.createElement('style');
  style.textContent = `
#dupCheckDialog {
  width: min(600px, 90vw);
  max-height: 80vh;
  padding: 0;
  backdrop-filter: blur(10px);
  background: rgba(254, 254, 254, .95);
  color: #000;
  border-radius: 15px;
  border: 1px solid rgba(255, 255, 255, .3);
  box-shadow: 0 5px 30px 10px rgba(80, 80, 80, .5);
  overflow: hidden;
}
#dupCheckDialog .dup-check-header {
  padding: 10px 16px;
  border-bottom: 1px solid rgba(255, 255, 255, .2);
  font-size: 14px;
  font-weight: 500;
}
#dupCheckDialog .dup-check-content {
  padding: 12px 16px;
  max-height: calc(80vh - 100px);
  overflow-y: auto;
  font-size: 13px;
  overflow-wrap: break-word;
}
#dupCheckDialog .dup-check-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  padding: 0 16px 12px;
}
html[data-theme="dark"] #dupCheckDialog {
  background: rgba(40, 40, 40, .95);
  color: #fff;
  box-shadow: 0 5px 30px 10px rgba(0, 0, 0, .2);
}
html[data-theme="dark"] #dupCheckDialog .dup-check-header {
  border-bottom-color: rgba(255, 255, 255, .05);
}
`;
  document.head.appendChild(style);

  // dialog 可用时用原生 <dialog> 展示，链接才能渲染成可点击的 <a>
  const canUseDialog = typeof HTMLDialogElement === 'function' && 'showModal' in HTMLDialogElement.prototype;

  function buildHitList(list) {
    const ul = document.createElement('ul');
    for (const item of list.slice(0, 10)) {
      const extra = [
        item.name_cn && item.name_cn !== item.name ? item.name_cn : '',
        item.date || ''
      ].filter(Boolean).join(' · ');
      const li = document.createElement('li');
      const a = document.createElement('a');
      a.className = 'l';
      a.href = `/subject/${item.id}`;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.textContent = item.name || item.name_cn || `#${item.id}`;
      li.appendChild(a);
      if (extra) li.append(`（${extra}）`);
      ul.appendChild(li);
    }
    return ul;
  }

  function showDialog(message, list) {
    return new Promise((resolve) => {
      const dialog = document.createElement('dialog');
      dialog.id = 'dupCheckDialog';

      const header = document.createElement('div');
      header.className = 'dup-check-header';
      header.textContent = message;

      const content = document.createElement('div');
      content.className = 'dup-check-content';
      content.appendChild(buildHitList(list));

      dialog.appendChild(header);
      dialog.appendChild(content);

      const actions = document.createElement('div');
      actions.className = 'dup-check-actions';
      const closeBtn = document.createElement('button');
      closeBtn.type = 'button';
      closeBtn.textContent = '知道了';
      closeBtn.autofocus = true;
      closeBtn.addEventListener('click', () => dialog.close());
      actions.appendChild(closeBtn);
      dialog.appendChild(actions);

      dialog.addEventListener('close', () => {
        dialog.remove();
        resolve();
      });

      document.body.appendChild(dialog);
      dialog.showModal();
    });
  }

  function alertBlock(message, list) {
    if (canUseDialog) return showDialog(message, list);
    const lines = list.slice(0, 10).map((item) => {
      const extra = [
        item.name_cn && item.name_cn !== item.name ? item.name_cn : '',
        item.date || ''
      ].filter(Boolean).join(' · ');
      return `${location.origin}/subject/${item.id} ${item.name || ''}${extra ? `（${extra}）` : ''}`;
    });
    alert(`${message}\n\n${lines.join('\n')}`);
  }

  function submitForm() {
    if (form.requestSubmit) {
      form.requestSubmit(submitBtn);
    } else if (submitBtn) {
      submitBtn.click();
    }
  }

  let checking = false;
  let passChecked = false;

  async function check(title) {
    checking = true;
    statusEl.textContent = '查重中……';
    try {
      // 搜索时已按类型过滤，同名即视为重名；旧 API 未命中完全同名再查新 API 补漏
      const nameHits = dedupe(await searchLegacy(title, subjectType)).filter(nameEq(title));
      if (!nameHits.length) {
        const neoHits = dedupe(await searchNeo(title, { type: [subjectType] })).filter(nameEq(title));
        if (neoHits.length) nameHits.push(...neoHits);
      }
      if (nameHits.length) {
        // 重名一律拦截，不提供"仍然创建"
        statusEl.textContent = '';
        await alertBlock('已存在同名条目，请修改条目名后再创建：', nameHits);
        return;
      }
      if (subjectType === 1) {
        const isbns = extractIsbns();
        // 新 API 不能按 ISBN 搜索：ISBN 未建关键字索引，filter.isbn 也不生效（实测连 subject 1
        // 的 ISBN 都搜不到），只能用旧 API 的关键字匹配，故可能混入误报
        const lists = await Promise.all(isbns.map((isbn) => searchLegacy(isbn, 1)));
        const candidates = dedupe(lists.flat());
        const infos = await Promise.all(candidates.map((item) => fetchSubjectInfo(item.id)));
        const isbnHits = candidates.filter((item, i) => infos[i] && hasIsbn(infos[i], isbns));
        if (isbnHits.length) {
          statusEl.textContent = '';
          await alertBlock('已存在相同 ISBN 的条目，请修改条目名后再创建：', isbnHits);
          return;
        }
      }
      passChecked = true;
      submitForm();
    } catch (e) {
      // 查重接口异常时不阻塞创建
      console.warn('重名检查失败：', e);
      passChecked = true;
      submitForm();
    } finally {
      checking = false;
      statusEl.textContent = '';
    }
  }

  document.addEventListener('submit', (e) => {
    if (e.target !== form) return;
    if (passChecked) {
      passChecked = false;
      return;
    }
    if (checking) {
      e.preventDefault();
      e.stopPropagation();
      return;
    }
    const title = titleInput.value.trim();
    if (!title) return; // 空标题交给页面自身校验

    // 文档捕获阶段先于表单上的其他脚本监听，拦截后查重再放行
    e.preventDefault();
    e.stopPropagation();
    check(title);
  }, true);
})();
