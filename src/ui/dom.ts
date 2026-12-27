/**
 * 极简 DOM 工具：只通过 DOM API 创建节点与设置文本。
 * 动态内容一律走 textContent / createElement，不拼接 HTML 字符串。
 */

/** 按 id 取元素；页面结构缺失时尽早抛出明确错误。 */
export function mustGet<T extends HTMLElement>(id: string): T {
  const element = document.getElementById(id);
  if (element === null) throw new Error(`缺少页面元素 #${id}`);
  return element as T;
}

export interface ElOptions {
  className?: string;
  text?: string;
  /** 写入 element.dataset（键名保持原样，例如 locationId → data-location-id）。 */
  dataset?: Record<string, string>;
  /** 其它静态属性（aria-*、title 等）。 */
  attrs?: Record<string, string>;
}

/** 创建元素：className / textContent / dataset / attrs / 子节点一次完成。 */
export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  options: ElOptions = {},
  children: Array<Node | string> = [],
): HTMLElementTagNameMap[K] {
  const element = document.createElement(tag);
  if (options.className !== undefined) element.className = options.className;
  if (options.text !== undefined) element.textContent = options.text;
  if (options.dataset !== undefined) {
    for (const [key, value] of Object.entries(options.dataset)) {
      element.dataset[key] = value;
    }
  }
  if (options.attrs !== undefined) {
    for (const [key, value] of Object.entries(options.attrs)) {
      element.setAttribute(key, value);
    }
  }
  if (children.length > 0) element.append(...children);
  return element;
}

/** 创建 type="button" 的按钮，文本即 label（可选附加 className / dataset / attrs）。 */
export function button(label: string, options: Omit<ElOptions, 'text'> = {}): HTMLButtonElement {
  const btn = el('button', { ...options, text: label });
  btn.type = 'button';
  return btn;
}
