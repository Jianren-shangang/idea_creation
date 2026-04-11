const scriptInput = document.getElementById('scriptInput');
const wordSlots = document.getElementById('wordSlots');
const wordInput = document.getElementById('wordInput');
const progressText = document.getElementById('progressText');
const hintText = document.getElementById('hintText');

const voiceSelect = document.getElementById('voiceSelect');
const refreshVoicesBtn = document.getElementById('refreshVoices');
const startBtn = document.getElementById('startBtn');
const playBtn = document.getElementById('playBtn');
const rewindBtn = document.getElementById('rewindBtn');
const skipBtn = document.getElementById('skipBtn');
const stopBtn = document.getElementById('stopBtn');

let words = [];
let slots = [];
let currentIndex = 0;
let speaking = false;
let elapsedMs = 0;
let playStartedAt = 0;
let selectedVoice = null;

const normalise = (value) => value.trim().toLowerCase().replace(/[.,!?;:]+$/g, '');

function tokenize(text) {
  return text
    .split(/\s+/)
    .map((w) => w.trim())
    .filter(Boolean);
}

function updateProgress() {
  progressText.textContent = `進行状況: ${Math.min(currentIndex, words.length)} / ${words.length} 語`;
}

function renderSlots() {
  wordSlots.innerHTML = '';
  slots = words.map((word, index) => {
    const slot = document.createElement('span');
    slot.className = 'slot pending';
    slot.dataset.index = String(index);
    slot.textContent = word;
    if (index === currentIndex) slot.classList.add('current');
    wordSlots.appendChild(slot);
    return slot;
  });
}

function markCurrentTypingState() {
  wordInput.classList.remove('typing-correct', 'typing-incorrect');

  if (currentIndex >= words.length) return;

  const typed = normalise(wordInput.value);
  if (!typed) return;

  const expected = normalise(words[currentIndex]);
  if (expected.startsWith(typed)) {
    wordInput.classList.add('typing-correct');
  } else {
    wordInput.classList.add('typing-incorrect');
  }
}

function moveCurrentMarker() {
  slots.forEach((slot, index) => {
    slot.classList.toggle('current', index === currentIndex && index < words.length);
  });
}

function commitWord() {
  if (currentIndex >= words.length) return;

  const enteredRaw = wordInput.value.trim();
  if (!enteredRaw) return;

  const expected = normalise(words[currentIndex]);
  const entered = normalise(enteredRaw);
  const slot = slots[currentIndex];

  slot.classList.remove('pending');
  slot.textContent = words[currentIndex];

  if (entered === expected) {
    slot.classList.add('correct');
    slot.classList.remove('incorrect');
  } else {
    slot.classList.add('incorrect');
    slot.classList.remove('correct');
    slot.textContent = `${words[currentIndex]} (${enteredRaw})`;
  }

  currentIndex += 1;
  updateProgress();
  moveCurrentMarker();
  wordInput.value = '';
  wordInput.classList.remove('typing-correct', 'typing-incorrect');

  if (currentIndex >= words.length) {
    wordInput.disabled = true;
    hintText.textContent = '入力完了です。もう一度再生して復習しましょう。';
    speakFrom(0);
  } else {
    hintText.textContent = `次は ${currentIndex + 1} 語目です。`;
  }
}

function bestVoiceScore(voice) {
  const name = `${voice.name} ${voice.lang}`.toLowerCase();
  let score = 0;
  if (name.includes('google us english') || name.includes('samantha') || name.includes('aria')) score += 80;
  if (name.includes('natural') || name.includes('neural')) score += 40;
  if (voice.localService) score += 10;
  return score;
}

function populateVoices() {
  const voices = window.speechSynthesis.getVoices().filter((v) => v.lang.toLowerCase().startsWith('en'));
  voiceSelect.innerHTML = '';

  const preferredOrder = ['en-US', 'en-GB', 'en-AU'];
  voices
    .slice()
    .sort((a, b) => {
      const regionA = preferredOrder.indexOf(a.lang);
      const regionB = preferredOrder.indexOf(b.lang);
      const byRegion = (regionA === -1 ? 99 : regionA) - (regionB === -1 ? 99 : regionB);
      if (byRegion !== 0) return byRegion;
      return bestVoiceScore(b) - bestVoiceScore(a);
    })
    .forEach((voice) => {
      const option = document.createElement('option');
      option.value = voice.voiceURI;
      const genderHint = /female|woman|zira|samantha|ava|aria|victoria/i.test(voice.name)
        ? 'Female'
        : /male|man|david|daniel|george|james/i.test(voice.name)
          ? 'Male'
          : 'Unknown';
      option.textContent = `${voice.name} (${voice.lang}, ${genderHint})`;
      voiceSelect.appendChild(option);
    });

  const sorted = voices.slice().sort((a, b) => bestVoiceScore(b) - bestVoiceScore(a));
  selectedVoice = sorted[0] || null;
  if (selectedVoice) {
    voiceSelect.value = selectedVoice.voiceURI;
  }

  if (!voices.length) {
    const option = document.createElement('option');
    option.textContent = '英語音声が見つかりません';
    voiceSelect.appendChild(option);
  }
}

function selectedVoiceObject() {
  const voices = window.speechSynthesis.getVoices();
  const found = voices.find((v) => v.voiceURI === voiceSelect.value);
  return found || null;
}

function updateAudioButtons(enabled) {
  playBtn.disabled = !enabled;
  rewindBtn.disabled = !enabled;
  skipBtn.disabled = !enabled;
  stopBtn.disabled = !enabled;
}

function speakFrom(ms) {
  if (!words.length) return;

  window.speechSynthesis.cancel();
  elapsedMs = Math.max(0, ms);

  const utterance = new SpeechSynthesisUtterance(words.join(' '));
  utterance.lang = 'en-US';
  utterance.rate = 0.9;
  utterance.pitch = 1;
  utterance.voice = selectedVoiceObject();

  utterance.onstart = () => {
    speaking = true;
    playStartedAt = Date.now();
    hintText.textContent = `音声再生中（${Math.round(elapsedMs / 1000)}秒地点から）`;
  };

  utterance.onend = () => {
    speaking = false;
    elapsedMs = 0;
    hintText.textContent = currentIndex >= words.length ? '復習再生が終わりました。必要ならもう一度再生できます。' : '再生終了。入力を続けてください。';
  };

  window.speechSynthesis.speak(utterance);
}

function rewind3s() {
  const nowOffset = speaking ? elapsedMs + (Date.now() - playStartedAt) : elapsedMs;
  speakFrom(Math.max(0, nowOffset - 3000));
}

function skip3s() {
  const nowOffset = speaking ? elapsedMs + (Date.now() - playStartedAt) : elapsedMs;
  speakFrom(nowOffset + 3000);
}

startBtn.addEventListener('click', () => {
  words = tokenize(scriptInput.value);
  currentIndex = 0;
  elapsedMs = 0;

  if (!words.length) {
    hintText.textContent = '英語スクリプトを入力してください。';
    return;
  }

  renderSlots();
  updateProgress();
  wordInput.disabled = false;
  wordInput.focus();
  hintText.textContent = '音声を再生して、聞こえた単語を入力しましょう。';
  updateAudioButtons(true);
  speakFrom(0);
});

wordInput.addEventListener('input', markCurrentTypingState);

wordInput.addEventListener('keydown', (event) => {
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault();
    commitWord();
  }
});

voiceSelect.addEventListener('change', () => {
  selectedVoice = selectedVoiceObject();
});

refreshVoicesBtn.addEventListener('click', populateVoices);
playBtn.addEventListener('click', () => speakFrom(elapsedMs));
rewindBtn.addEventListener('click', rewind3s);
skipBtn.addEventListener('click', skip3s);
stopBtn.addEventListener('click', () => {
  window.speechSynthesis.cancel();
  speaking = false;
  hintText.textContent = '停止しました。';
});

window.speechSynthesis.onvoiceschanged = populateVoices;
populateVoices();
