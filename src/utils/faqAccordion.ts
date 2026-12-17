/**
 * Transforms static "Frequently Asked Questions (FAQ)" sections inside CMS/generated HTML
 * into interactive collapsible accordions with a down-arrow toggle button.
 * Works automatically on both legacy generated pages and new CMS pages.
 */
export function transformFaqAccordions(container: HTMLElement | null): void {
  if (!container) return;

  const headings = Array.from(container.querySelectorAll('h2, h3'));
  for (const heading of headings) {
    const el = heading as HTMLElement;
    if (el.dataset.faqProcessed === '1') continue;

    const text = (el.textContent || '').trim();
    if (!/frequently asked questions|\bfaq\b/i.test(text)) continue;

    el.dataset.faqProcessed = '1';
    const stopTag = el.tagName; // Stop at next heading of same or higher level (H2)

    const siblings: Element[] = [];
    let curr = el.nextElementSibling;
    while (curr) {
      if (curr.tagName === 'H2' || (stopTag === 'H3' && curr.tagName === 'H3')) {
        break;
      }
      if (curr.classList.contains('cms-faq-list')) {
        curr = null;
        break;
      }
      siblings.push(curr);
      curr = curr.nextElementSibling;
    }

    if (siblings.length === 0) continue;

    type FaqEntry = { question: string; nodes: Element[] };
    const entries: FaqEntry[] = [];
    let currentEntry: FaqEntry | null = null;

    const isQuestionNode = (node: Element): boolean => {
      const tag = node.tagName;
      if (tag === 'H3' || tag === 'H4') return true;
      if (tag === 'P') {
        const txt = (node.textContent || '').trim();
        const first = node.firstElementChild;
        if (
          first &&
          (first.tagName === 'STRONG' || first.tagName === 'B') &&
          (txt.endsWith('?') || /^\d+\.\s/.test(txt)) &&
          (first.textContent || '').trim().length >= txt.length * 0.75
        ) {
          return true;
        }
      }
      return false;
    };

    for (const node of siblings) {
      if (isQuestionNode(node)) {
        if (currentEntry) entries.push(currentEntry);
        currentEntry = {
          question: (node.textContent || '').trim(),
          nodes: [],
        };
      } else if (currentEntry) {
        currentEntry.nodes.push(node);
      }
    }
    if (currentEntry) entries.push(currentEntry);

    // Only transform if we found actual Q&A pairs
    const validEntries = entries.filter((e) => e.question && e.nodes.length > 0);
    if (validEntries.length === 0) continue;

    const listEl = document.createElement('div');
    listEl.className = 'cms-faq-list';
    listEl.style.cssText = 'display:flex;flex-direction:column;gap:10px;margin:16px 0 24px 0;';

    validEntries.forEach((entry) => {
      const itemEl = document.createElement('div');
      itemEl.className = 'cms-faq-item';
      itemEl.style.cssText =
        'border:1px solid #e2e8f0;border-radius:12px;background:#ffffff;overflow:hidden;transition:border-color 0.15s ease, box-shadow 0.15s ease;';

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.setAttribute('aria-expanded', 'false');
      btn.className = 'cms-faq-trigger';
      btn.style.cssText =
        'width:100%;display:flex;align-items:center;justify-content:space-between;gap:12px;padding:14px 16px;background:transparent;border:none;text-align:left;cursor:pointer;font-size:15px;font-weight:600;color:#0f172a;line-height:1.45;';

      const qSpan = document.createElement('span');
      qSpan.textContent = entry.question;
      qSpan.style.cssText = 'flex:1;';

      const iconWrap = document.createElement('span');
      iconWrap.style.cssText =
        'display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;border-radius:8px;background:#f1f5f9;color:#475569;flex-shrink:0;transition:transform 0.2s ease, background-color 0.15s ease, color 0.15s ease;';
      iconWrap.innerHTML =
        '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"></polyline></svg>';

      btn.appendChild(qSpan);
      btn.appendChild(iconWrap);

      const panel = document.createElement('div');
      panel.className = 'cms-faq-panel';
      panel.style.cssText =
        'display:none;padding:0 16px 14px 16px;border-top:1px solid #f1f5f9;color:#334155;font-size:14.5px;line-height:1.65;';

      entry.nodes.forEach((n) => {
        panel.appendChild(n);
      });

      btn.addEventListener('click', () => {
        const isOpen = btn.getAttribute('aria-expanded') === 'true';
        const nextOpen = !isOpen;
        btn.setAttribute('aria-expanded', nextOpen ? 'true' : 'false');
        panel.style.display = nextOpen ? 'block' : 'none';
        iconWrap.style.transform = nextOpen ? 'rotate(180deg)' : 'rotate(0deg)';
        iconWrap.style.backgroundColor = nextOpen ? '#eff6ff' : '#f1f5f9';
        iconWrap.style.color = nextOpen ? '#2563eb' : '#475569';
        itemEl.style.borderColor = nextOpen ? '#bfdbfe' : '#e2e8f0';
      });

      itemEl.appendChild(btn);
      itemEl.appendChild(panel);
      listEl.appendChild(itemEl);
    });

    // Remove any remaining ungrouped sibling nodes that were consumed into the accordion
    siblings.forEach((s) => {
      if (s.parentNode && !listEl.contains(s)) {
        // Remove question nodes; non-question orphan nodes before first question are preserved if needed
        if (isQuestionNode(s)) {
          s.parentNode.removeChild(s);
        }
      }
    });

    el.insertAdjacentElement('afterend', listEl);
  }
}
