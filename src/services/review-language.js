// Keep ambiguous words accented. For example, "lớn" and "lợn" both fold to "lon".
const explicit = new Set([
  'địt', 'đụ', 'đéo', 'đếch', 'đệch', 'đệt', 'đù', 'đĩ', 'đỹ', 'lồn', 'l0n', 'c4c', 'bu0i', 'đ1t', 'd1t', 'đjt',
  'cặc', 'cặk', 'buồi', 'đít', 'cứt', 'ỉa', 'đái', 'vãi', 'đm', 'đmm', 'đcm', 'đkm',
  'mấtdạy', 'đồngu', 'đồđần', 'đồchó', 'chóđẻ', 'khốnnạn', 'súcvật', 'ócchó',
  'mẹkiếp', 'chếttiệt', 'mẹmày', 'bốmày', 'đồrácrưởi'
]);

// Match whole words and phrases, including initials and unaccented chat spelling.
const phrases = new Set([
  'nhucc', 'nhucac', 'nhucak', 'nhukak', 'nhucuccac', 'nhucaiconcac', 'nhuconcac',
  'nhulon', 'nhuloz', 'nhubuoi', 'nhucut', 'nhucuccut', 'nhuhach',
  'caidb', 'caidaubuoi', 'daubuoi', 'caiconcac', 'concac', 'conkak', 'concak',
  'cailon', 'cailoz', 'matlon', 'hamlon', 'xamlon', 'xamloz',
  'vailon', 'vaicac', 'vaicut', 'vaidai', 'vaichuong', 'vcl', 'vkl', 'vcc', 'vch',
  'dmm', 'dcm', 'dkm', 'dcmm', 'dkmm', 'dmcm', 'clmm', 'clgt', 'duma', 'dume',
  'ditme', 'ditma', 'ditconme', 'duconme', 'duconma', 'ditmemay', 'dumemay', 'dmmay',
  'ditcu', 'ditbo', 'ditmay', 'memay', 'bomay', 'mekiep', 'hayvl', 'dovl', 'chanvl', 'tevl', 'nguvl', 'nhucl', 'nhudb', 'nhucutcho',
  'condiem', 'khonnan', 'occho', 'oclon', 'ocbuoi', 'occut',
  'ngunhucho', 'ngunhubo', 'nguvai', 'nguvcl', 'thangngu', 'mayngu',
  'cutdi', 'cutme', 'cammom', 'chetdi',
  'fuck', 'fck', 'fuk', 'fucking', 'fuckyou', 'fuckoff', 'motherfucker', 'wtf', 'stfu',
  'shit', 'bullshit', 'shitty', 'asshole', 'bitch', 'bastard', 'dickhead', 'cunt', 'pussy',
  'loz', 'lolme', 'djt', 'djtme', 'djtma', 'djtmemay', 'djtconme', 'deohay', 'deora', 'deoco'
]);

const substitutions = { '0': 'o', '1': 'i', '3': 'e', '4': 'a', '5': 's', '7': 't', '@': 'a', '$': 's' };
const shorten = s => s.replace(/(.)\1{2,}/gu, '$1$1');
const collapse = s => s.replace(/(.)\1+/gu, '$1');

const stretched = new Set([...phrases].map(collapse));

// Match attacks on readers and authors in context. Animal names alone are common in stories.
const readerInsults = [
  /^(?:danhcho|cho)(?:(?:may|nhung)?(?:bon|lu|dam|dua|thang|ke|con))?(?:cho|lon|heo|sucvat|ngu|ngudot|ngudan)(?:moi)?(?:doc|xem)$/,
  /^(?:chi(?:co)?)?(?:bon|lu|dam|dua|thang|ke|con)?(?:cho|sucvat|ngu|ngudot)(?:moi|moithem|moichiu)(?:doc|thich|khen)$/,
  /^(?:aidoc|aithich|aikhen|nguoidoc|docgia|tacgia|nguoidich|nguoiviet)(?:cuonnay|sachnay|truyennay)?(?:deu|cung|chinh)?la(?:do|con|lu|bon|thang)?(?:cho|sucvat|ngu|ngudot)$/
];

function hasProfanity(text) {
  const normalized = text.normalize('NFKC').toLowerCase()
    .replace(/[\p{Cf}\u034f\ufe00-\ufe0f]/gu, '').normalize('NFC');
  if (/^(?:cc|dm|vl|cl|lon|cac|buoi|deo)[.!?]*$/u.test(normalized.trim())) return true;
  if (/(?:^|[^\p{L}])(?:l[*#]+n|c[*#]+[ck]|đ[*#]+t|f[*#]+ck|sh[*#]+t)(?!\p{L})/u.test(normalized)) return true;
  const tokens = normalized.match(/[\p{L}\p{N}@$]+/gu) || [];
  // Bound the scan even for long strings of separated letters.
  for (let i = 0; i < tokens.length; i++) {
    let word = '';
    for (let j = i; j < tokens.length && j < i + 14; j++) {
      word += tokens[j];
      if (word.length > 40) break;
      if (explicit.has(word) || explicit.has(collapse(word))) return true;
      // Avoid turning neutral Vietnamese words into unaccented insults.
      if (/(?:các|lớn|lợn|buổi|bưởi|điểm|ngủ|dài|dạy|chếtđi|dùmẹ|dùmà|vài|mẹmay|bộmáy)$/u.test(word)) continue;
      const plain = word.replace(/[013457@$]/g, c => substitutions[c]).normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/g, 'd');
      // Preserve "chờ", "chợ", "chỗ" and "chở" even though they fold to "cho".
      if (!/(?:chờ|chợ|chỗ|chở|ngủ|lớn|lọn|chọn|chơi)/u.test(word)
        && readerInsults.some(pattern => pattern.test(plain))) return true;
      if (phrases.has(plain) || phrases.has(shorten(plain)) || (/(.)\1/u.test(plain) && stretched.has(collapse(plain)))) return true;
    }
  }
  return false;
}

module.exports = { hasProfanity };
