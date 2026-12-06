/* Shared entry for the outreach pages. The public URL never changes.
 * Page markup and all application resources live below outreach/.
 * No redirects, iframes, build service, dependencies or URL rewriting rules.
 */
(function () {
  'use strict';
  const entry = document.currentScript;
  const pageURL = new URL(entry.dataset.page, document.baseURI);
  const outreachURL = new URL('../', entry.src);

  function fail(error) {
    document.body.hidden = false;
    const box = document.createElement('section');
    box.setAttribute('role', 'alert');
    box.style.cssText = 'max-width:760px;margin:2rem auto;padding:1.5rem;font:18px/1.6 system-ui;color:#183d30;background:#fff;border:1px solid #cad7cf;border-radius:12px';
    const title = document.createElement('h1');
    title.textContent = 'Nie udało się wczytać strony / Could not load the page';
    const message = document.createElement('p');
    message.textContent = location.protocol === 'file:'
      ? 'Uruchom stronę przez lokalny serwer: w katalogu paczki wykonaj python -m http.server 8000, następnie otwórz http://localhost:8000/ i wybierz grę. / Start a local HTTP server in the package folder.'
      : 'Odśwież stronę. Jeśli problem się powtarza, sprawdź, czy przesłano także cały katalog outreach. / Refresh the page and check that the full outreach folder was uploaded.';
    const details = document.createElement('p');
    details.textContent = String(error.message || error);
    details.style.fontSize = '14px';
    box.append(title, message, details);
    document.body.prepend(box);
    console.error('Outreach entry:', error);
  }

  function resolveAttributes(page) {
    // Hash-only SVG and navigation references belong to the visible document.
    for (const element of page.querySelectorAll('[href], [src], [poster], [action]')) {
      for (const name of ['href', 'src', 'poster', 'action']) {
        const value = element.getAttribute(name);
        if (!value || value.startsWith('#') || /^(?:data|blob|mailto|tel|javascript):/i.test(value)) continue;
        element.setAttribute(name, new URL(value, pageURL).href);
      }
    }
  }

  function loadStylesheet(link) {
    return new Promise(function (resolve, reject) {
      const timeout = setTimeout(() => reject(new Error('Timeout: ' + link.href)), 20000);
      link.addEventListener('load', () => { clearTimeout(timeout); resolve(); }, {once:true});
      link.addEventListener('error', () => { clearTimeout(timeout); reject(new Error('CSS: ' + link.href)); }, {once:true});
      document.head.append(link);
    });
  }

  function runScript(source) {
    return new Promise(function (resolve, reject) {
      const script = document.createElement('script');
      for (const attribute of source.attributes) {
        if (!['async','defer'].includes(attribute.name)) script.setAttribute(attribute.name, attribute.value);
      }
      if (source.src) {
        script.async = false;
        const timeout = setTimeout(() => reject(new Error('Timeout: ' + source.src)), 20000);
        script.addEventListener('load', () => { clearTimeout(timeout); resolve(); }, {once:true});
        script.addEventListener('error', () => { clearTimeout(timeout); reject(new Error('JavaScript: ' + source.src)); }, {once:true});
        document.body.append(script);
      } else {
        script.textContent = source.textContent;
        document.body.append(script);
        resolve();
      }
    });
  }

  globalThis.OutreachReady = (async function () {
    if (location.protocol === 'file:') throw new Error('HTTP is required to load the page and its JSON files.');
    if (pageURL.origin !== location.origin || !pageURL.pathname.startsWith(outreachURL.pathname)) {
      throw new Error('The page template must be in the local outreach folder.');
    }
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 20000);
    let markup;
    try {
      const response = await fetch(pageURL, {cache:'no-cache', credentials:'same-origin', signal:controller.signal});
      if (!response.ok) throw new Error('HTML: HTTP ' + response.status);
      markup = await response.text();
      if (markup.length > 4 * 1024 * 1024) throw new Error('The page template exceeds 4 MiB.');
    } finally { clearTimeout(timeout); }
    const page = new DOMParser().parseFromString(markup, 'text/html');
    if (!page.querySelector('title') || !page.body.children.length) throw new Error('Invalid page template.');
    resolveAttributes(page);
    const scripts = Array.from(page.querySelectorAll('script'));
    for (const script of scripts) script.remove();
    for (const attribute of Array.from(document.documentElement.attributes)) document.documentElement.removeAttribute(attribute.name);
    for (const attribute of page.documentElement.attributes) document.documentElement.setAttribute(attribute.name, attribute.value);
    if (!document.documentElement.getAttribute('lang')) document.documentElement.setAttribute('lang', 'pl');
    document.head.replaceChildren();
    const styles = [];
    for (const child of Array.from(page.head.children)) {
      if (child.tagName === 'BASE') continue;
      const copy = document.importNode(child, true);
      if (copy.tagName === 'LINK' && copy.rel === 'stylesheet') styles.push(loadStylesheet(copy));
      else document.head.append(copy);
    }
    for (const attribute of Array.from(document.body.attributes)) document.body.removeAttribute(attribute.name);
    for (const attribute of page.body.attributes) document.body.setAttribute(attribute.name, attribute.value);
    document.body.hidden = true;
    document.body.replaceChildren(...Array.from(page.body.childNodes, node => document.importNode(node, true)));
    await Promise.all(styles);
    document.body.hidden = false;
    for (const script of scripts) await runScript(script);
    document.dispatchEvent(new CustomEvent('outreach:ready', {detail:{page:pageURL.pathname}}));
    if (location.hash) {
      let id;
      try { id = decodeURIComponent(location.hash.slice(1)); } catch (_) { id = location.hash.slice(1); }
      const target = document.getElementById(id);
      if (target) target.scrollIntoView();
    }
    return {page:pageURL.pathname};
  })().catch(fail);
})();
