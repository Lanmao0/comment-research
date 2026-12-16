"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

// No network, DOM, browser translation globals, package manager or dynamic code.
const target = {};
const source = fs.readFileSync(require.resolve("../docs/detect.js"), "utf8");
vm.runInNewContext(source, {window: target}, {
  filename: "detect.js", codeGeneration: {strings: false, wasm: false}
});
assert.deepEqual(Object.keys(target), ["detectLocal"]);
const {detectLocal} = target;

const examples = {
  zh: "这部剧的画面太精彩了，期待下一集。",
  en: "I found this series through a video my sister sent me.",
  ja: "この作品を友達にも紹介したいです。",
  ko: "이 드라마를 친구들에게도 추천하고 싶어요.",
  de: "Ich habe die Serie gestern auf einer anderen Plattform gefunden.",
  fr: "J’ai découvert cette série grâce à une amie qui me l’a envoyée.",
  es: "Me encanta esta serie, por favor añadan subtítulos en español.",
  pt: "Adorei essa série e já compartilhei com todos os meus amigos.",
  it: "Mi piace questo film, i costumi sono bellissimi.",
  ar: "أحببت هذا المسلسل وأرسلته إلى أصدقائي.",
  ru: "Мне понравился этот сериал, я отправил его друзьям.",
  th: "ฉันชอบเรื่องนี้มาก อยากดูตอนต่อไปแล้ว",
  id: "Saya sangat suka cerita ini dan ingin membagikannya kepada teman saya.",
  vi: "Tôi thích bộ phim này và muốn chia sẻ với bạn bè.",
  hi: "मुझे यह कहानी पसंद आई और मैंने इसे अपने दोस्तों के साथ साझा किया।",
  tr: "Bu diziyi arkadaşıma gönderdim, çok beğendi.",
  fa: "این سریال را برای دوستم فرستادم و خیلی خوشش آمد.",
  uk: "Дякую за українські субтитри!",
  pl: "Bardzo podoba mi się ten serial, czy mogę go udostępnić znajomym?",
  el: "Θα ήθελα να δω αυτό το επεισόδιο με ελληνικούς υπότιτλους.",
  nl: "Ik heb deze serie naar mijn vriendin gestuurd.",
  bn: "আমি এই গল্পটি আমার বন্ধুদের কাছে পাঠিয়েছি।"
};
const reactions = {
  en: "Amazing!!! 🔥", es: "¡Gracias!", pt: "Amei!", fr: "Merci", it: "Grazie",
  de: "Danke schön", ja: "すごい！", ko: "좋아요", th: "ดีมาก", id: "Bagus banget",
  ru: "Привет!", ar: "مرحبا", hi: "धन्यवाद", vi: "Cảm ơn".normalize("NFD"), tr: "Çok güzel!"
};
for (const [lang, text] of [...Object.entries(examples), ...Object.entries(reactions)]) {
  assert.equal(detectLocal(text), lang, text);
  assert.equal(detectLocal("@viewer21 " + text + " https://example.org/series"), lang, text);
}
for (const empty of [null, 1, {}, "", "👍🏼😂", "123!!", "@hello https://example.org", "ok", "lol", "ha ha ha", "TikTok"]) {
  assert.equal(detectLocal(empty), "");
}
console.log("PASS: offline detection for %d sample languages, %d reactions, noise and metadata", Object.keys(examples).length, Object.keys(reactions).length);
