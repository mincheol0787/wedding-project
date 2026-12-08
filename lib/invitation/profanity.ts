// shortcut: 짧은 고정 목록만 거른다. 우회 표현이 늘면 목록을 늘리거나 외부 필터를 붙인다.
const BLOCKED = [
  "시발", "씨발", "씨빨", "씨바", "ㅅㅂ", "ㅆㅂ", "병신", "븅신", "ㅂㅅ", "좆", "존나", "졸라",
  "개새끼", "개새", "개색", "미친놈", "미친년", "지랄", "ㅈㄹ", "닥쳐", "꺼져", "엿먹",
  "fuck", "shit", "bitch"
];
// 욕설과 글자가 겹치는 평범한 낱말
const ALLOWED = ["시발점", "시발역"];

export function hasProfanity(text: string) {
  // 띄어쓰기·기호·숫자를 끼워 넣는 우회를 막는다.
  let flat = text.toLowerCase().replace(/[^a-z가-힣ㄱ-ㅎ]/g, "");
  for (const word of ALLOWED) flat = flat.replaceAll(word, "");
  return BLOCKED.some((word) => flat.includes(word));
}

export const PROFANITY_ERROR = "부적절한 표현이 있어 등록할 수 없습니다.";
