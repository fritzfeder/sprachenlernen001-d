export interface WordResearchLink {
  id: string;
  label: string;
  url: string;
  isCustom?: boolean;
}

const DEEPL_SUPPORTED = new Set(['pl', 'en', 'it', 'ro', 'es', 'fr', 'ar', 'tr', 'zh']);
const DICTCC_SUPPORTED = new Set(['pl', 'en', 'it', 'ro', 'es', 'fr', 'tr']);
const REVERSO_LANG_SLUGS: Record<string, string> = {
  pl: 'polish',
  en: 'english',
  it: 'italian',
  ro: 'romanian',
  es: 'spanish',
  fr: 'french',
  ar: 'arabic',
  tr: 'turkish',
  zh: 'chinese',
};

export function buildSafeCustomWordUrl(template: string | undefined, word: string): string | null {
  const trimmed = (template || '').trim();
  if (!trimmed || !/^https?:\/\//i.test(trimmed)) {
    return null;
  }
  const encoded = encodeURIComponent(word);
  if (trimmed.includes('{word}')) {
    return trimmed.replaceAll('{word}', encoded);
  }
  return `${trimmed}${encoded}`;
}

export function buildWordResearchLinks(
  word: string,
  langCode: string,
  langName: string,
  customTemplate?: string
): WordResearchLink[] {
  const clean = word.trim();
  if (!clean) return [];

  const enc = encodeURIComponent(clean);
  const baseLang = (langCode.split('-').at(0) || 'en').toLowerCase();
  const gTranslateSl = baseLang === 'zh' ? 'zh-CN' : baseLang;
  const links: WordResearchLink[] = [];

  const customUrl = buildSafeCustomWordUrl(customTemplate, clean);
  if (customUrl) {
    links.push({
      id: 'custom',
      label: 'Eigene Webapp',
      url: customUrl,
      isCustom: true,
    });
  }

  links.push({
    id: 'gtranslate',
    label: 'Google Übersetzer',
    url: `https://translate.google.com/?sl=${encodeURIComponent(gTranslateSl)}&tl=de&text=${enc}&op=translate`,
  });

  if (DEEPL_SUPPORTED.has(baseLang)) {
    links.push({
      id: 'deepl',
      label: 'DeepL',
      url: `https://www.deepl.com/translator#${encodeURIComponent(baseLang)}/de/${enc}`,
    });
  }

  if (DICTCC_SUPPORTED.has(baseLang)) {
    links.push({
      id: 'dictcc',
      label: 'dict.cc',
      url: `https://${encodeURIComponent(baseLang)}-de.dict.cc/?s=${enc}`,
    });
  }

  const reversoSlug = REVERSO_LANG_SLUGS[baseLang];
  if (reversoSlug) {
    links.push({
      id: 'reverso',
      label: 'Reverso Context',
      url: `https://context.reverso.net/translation/${reversoSlug}-german/${enc}`,
    });
  }

  links.push(
    {
      id: 'wiktionary',
      label: 'Wiktionary',
      url: `https://de.wiktionary.org/wiki/${enc}`,
    },
    {
      id: 'google',
      label: 'Web-Suche',
      url: `https://www.google.com/search?q=${encodeURIComponent(`${clean} ${langName} Bedeutung`)}`,
    }
  );

  return links;
}
