import fs from "node:fs/promises";

const HOST = "vozov-musora-spb.ru";
const KEY = "79c50d58-4ba2-414e-8c5f-1353de4b6be7";
const KEY_LOCATION = `https://${HOST}/${KEY}.txt`;
const SITEMAP_PATH = new URL("../dist/sitemap.xml", import.meta.url);

async function readUrls(source) {
  if (source === "--sitemap") {
    const sitemap = await fs.readFile(SITEMAP_PATH, "utf8");
    return [...sitemap.matchAll(/<loc>(.*?)<\\/loc>/g)].map((match) => match[1].trim());
  }
  const input = await fs.readFile(source, "utf8");
  return input.split(/\\r?\\n/).map((line) => line.trim()).filter((line) => line && !line.startsWith("#"));
}

async function mapWithConcurrency(items, limit, callback) {
  const results = [];
  let cursor = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (cursor < items.length) {
      const index = cursor++;
      results[index] = await callback(items[index]);
    }
  });
  await Promise.all(workers);
  return results;
}

const source = process.argv[2];
if (!source) {
  console.error("Использование: node scripts/submit-indexnow.mjs urls.txt");
  console.error("Или для проверки всех URL карты сайта: node scripts/submit-indexnow.mjs --sitemap");
  process.exit(1);
}

const urls = [...new Set(await readUrls(source))];
if (urls.length === 0) throw new Error("Список URL пуст.");
if (urls.length > 10_000) throw new Error("IndexNow принимает не более 10 000 URL за один запрос.");

for (const value of urls) {
  const url = new URL(value);
  if (url.protocol !== "https:" || url.hostname !== HOST || url.username || url.password || url.search || url.hash) {
    throw new Error(`Недопустимый URL: ${value}`);
  }
}

console.log(`Проверяю доступность ${urls.length} URL перед отправкой...`);
const checks = await mapWithConcurrency(urls, 10, async (url) => {
  const response = await fetch(url, { method: "HEAD", redirect: "follow" });
  if (!response.ok || response.url !== url) {
    throw new Error(`URL недоступен или перенаправляется: ${url} (HTTP ${response.status}, итоговый адрес: ${response.url})`);
  }
  return url;
});

const response = await fetch("https://yandex.com/indexnow", {
  method: "POST",
  headers: { "content-type": "application/json; charset=utf-8" },
  body: JSON.stringify({
    host: HOST,
    key: KEY,
    keyLocation: KEY_LOCATION,
    urlList: checks,
  }),
});
const responseText = await response.text();

if (response.status === 200) {
  console.log(`Яндекс принял ${checks.length} URL через IndexNow (HTTP 200).`);
} else if (response.status === 202) {
  console.log(`Яндекс принял запрос на проверку ключа (HTTP 202). Повторите отправку нескольких URL позже для подтверждения ключа.`);
} else {
  throw new Error(`IndexNow вернул HTTP ${response.status}: ${responseText}`);
}

console.log("Важно: принятие URL не гарантирует их включение в поисковую базу.");
