let currentTab = 'home';
let meditationInterval = null;
let audioContext = null;
let musicSource = null;
let isMusicPlaying = false;
let dailyTask = null;

document.addEventListener('DOMContentLoaded', () => {
  applyMobilePreview();
  initApp();
});

function applyMobilePreview() {
  const params = new URLSearchParams(window.location.search);
  if (params.get('mobile') === 'true' || params.get('preview') === 'mobile') {
    document.body.classList.add('force-mobile');
  }
}

function initApp() {
  document.querySelectorAll('.nav-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const tabName = e.currentTarget.dataset.tab;
      switchTab(tabName);
    });
  });

  const darkToggle = document.getElementById('darkModeToggle');
  if (darkToggle) {
    darkToggle.checked = loadDarkModePreference();
    applyDarkMode(darkToggle.checked);
  }

  loadCommunityPosts();
  generateDailyTask();
  displayDailyTask();
  generateGreeting();

  setTimeout(() => {
    document.getElementById('splashScreen').classList.add('fade-out');
    document.getElementById('mainApp').style.display = 'block';
    setTimeout(() => {
      document.getElementById('splashScreen').style.display = 'none';
    }, 500);
  }, 1800);
}

function switchTab(tabName) {
  document.querySelectorAll('.tab-content').forEach(tab => tab.classList.remove('active'));
  document.querySelectorAll('.nav-btn').forEach(btn => btn.classList.remove('active'));
  document.getElementById(`${tabName}-tab`).classList.add('active');
  document.querySelector(`[data-tab="${tabName}"]`).classList.add('active');
  currentTab = tabName;
}

function startBreathing() {
  startMeditation('breathing');
}

function startMeditation(type) {
  const modal = document.getElementById('meditationModal');
  const modalTitle = document.getElementById('modalTitle');
  const breathingAnimation = document.getElementById('breathingAnimation');
  const meditationContent = document.getElementById('meditationContent');

  modal.classList.add('show');
  modal.setAttribute('aria-hidden', 'false');

  if (type === 'breathing') {
    modalTitle.textContent = '🪵 营火引导冥想';
    breathingAnimation.style.display = 'grid';
    meditationContent.style.display = 'none';
    startBreathingAnimation();
  } else {
    modalTitle.textContent = '🌅 海景冥想';
    breathingAnimation.style.display = 'none';
    meditationContent.style.display = 'block';
    meditationContent.innerHTML = '面向海洋，听着海浪，慢慢放松全身。感受呼吸像潮汐般缓慢。';
  }
}

function startBreathingAnimation() {
  let secondsPassed = 0;
  const breathingText = document.getElementById('breathingText');
  const phases = ['吸气...', '屏气...', '呼气...', '屏气...'];
  const phaseDuration = 8;

  clearInterval(meditationInterval);
  meditationInterval = setInterval(() => {
    secondsPassed += 1;
    const minutes = Math.floor(secondsPassed / 60);
    const seconds = secondsPassed % 60;
    document.getElementById('meditationTime').textContent = `${minutes}:${seconds.toString().padStart(2, '0')}`;

    const currentPhase = Math.floor((secondsPassed % (phaseDuration * phases.length)) / phaseDuration);
    breathingText.textContent = phases[currentPhase];

    if (secondsPassed >= 60) {
      clearInterval(meditationInterval);
      closeMeditationModal();
      showNotification('✨ 冥想完成！感受到放松了吗？');
    }
  }, 1000);
}

function closeMeditationModal() {
  const modal = document.getElementById('meditationModal');
  modal.classList.remove('show');
  modal.setAttribute('aria-hidden', 'true');
  clearInterval(meditationInterval);
}

function recordEmotion(emotion) {
  const emotionNames = {
    happy: '很开心',
    good: '开心',
    neutral: '还好',
    sad: '难受'
  };

  document.querySelectorAll('.emotion-option').forEach(option => option.classList.remove('active'));
  const clicked = Array.from(document.querySelectorAll('.emotion-option')).find(option => option.getAttribute('onclick').includes(emotion));
  if (clicked) {
    clicked.classList.add('active');
  }

  localStorage.setItem('healingLastMood', emotion);
  showNotification(`📊 已记录心情：${emotionNames[emotion]}`);
}

function analyzeAnxiety() {
  const input = document.getElementById('anxietyInput').value;
  if (!input.trim()) {
    showNotification('请输入你的焦虑内容');
    return;
  }
  const suggestions = [
    '试试深呼吸，每次呼吸4秒、屏气4秒、呼气4秒。',
    '出去走走，呼吸新鲜空气会让你更平静。',
    '当前情绪是暂时的，你值得温柔对待自己。',
    '把你的感觉写下来，这会帮助你理清思路。',
    '和信任的人分享你的想法，获得支持和陪伴。'
  ];
  showNotification('💡 ' + suggestions[Math.floor(Math.random() * suggestions.length)]);
}

function shareFeeling() {
  const input = document.getElementById('shareInput').value.trim();
  if (!input) {
    showNotification('请输入你的想法');
    return;
  }

  const postsContainer = document.getElementById('communityPosts');
  const postObj = { text: input, time: Date.now() };
  const post = document.createElement('article');
  post.className = 'post-item';
  post.innerHTML = `<div class="post-meta"><div class="anon-label">匿名 · 树洞</div><div class="post-time">刚刚</div></div><p>${sanitizeHtml(input)}</p>`;
  postsContainer.insertBefore(post, postsContainer.firstChild);
  saveCommunityPost(postObj);
  document.getElementById('shareInput').value = '';
  showNotification('✨ 分享成功！感谢你的分享');
}

function saveCommunityPost(postObj) {
  const savedPosts = JSON.parse(localStorage.getItem('healingCommunityPosts') || '[]');
  savedPosts.unshift(postObj);
  localStorage.setItem('healingCommunityPosts', JSON.stringify(savedPosts.slice(0, 40)));
}

function openMusic() {
  if (!audioContext) {
    audioContext = new (window.AudioContext || window.webkitAudioContext)();
  }

  if (isMusicPlaying) {
    stopMusic();
    return;
  }

  const gain = audioContext.createGain();
  gain.gain.value = 0.14;
  gain.connect(audioContext.destination);

  const oscillatorA = audioContext.createOscillator();
  oscillatorA.type = 'triangle';
  oscillatorA.frequency.value = 220;
  oscillatorA.connect(gain);

  const oscillatorB = audioContext.createOscillator();
  oscillatorB.type = 'sine';
  oscillatorB.frequency.value = 110;
  oscillatorB.connect(gain);

  oscillatorA.start();
  oscillatorB.start();

  musicSource = [oscillatorA, oscillatorB, gain];
  isMusicPlaying = true;
  // update both music button variants if present
+  const musicBtn = document.getElementById('musicButton');
+  if (musicBtn) musicBtn.textContent = '停止';
+  const musicToggleBtn = document.getElementById('musicToggleBtn');
+  if (musicToggleBtn) musicToggleBtn.textContent = '⏸';
   showNotification('🎵 海浪音已播放，闭上眼睛感受海风');
}

function stopMusic() {
  if (!musicSource) return;
  const [oscA, oscB, gain] = musicSource;
  try { oscA.stop(); oscB.stop(); } catch(e){}
  gain.disconnect();
  musicSource = null;
  isMusicPlaying = false;
  const musicBtn = document.getElementById('musicButton');
  if (musicBtn) musicBtn.textContent = '播放';
  const musicToggleBtn = document.getElementById('musicToggleBtn');
  if (musicToggleBtn) musicToggleBtn.textContent = '▶';
  showNotification('⏹️ 治愈音乐已停止');
}

function toggleDarkMode() {
  const enabled = document.getElementById('darkModeToggle').checked;
  applyDarkMode(enabled);
  localStorage.setItem('healingDarkMode', enabled ? 'true' : 'false');
}

function applyDarkMode(enabled) {
  document.body.classList.toggle('dark-mode', enabled);
}

function loadDarkModePreference() {
  return localStorage.getItem('healingDarkMode') === 'true';
}

function generateGreeting() {
  const hour = new Date().getHours();
  let greeting = '😊 平静';
  if (hour < 12) {
    greeting = '🌅 早上好';
  } else if (hour < 18) {
    greeting = '☀️ 下午好';
  } else {
    greeting = '🌙 晚上好';
  }
  document.getElementById('currentMood').textContent = greeting;
  document.getElementById('greeting').textContent = `愿你今天有个好心情，${greeting}`;
}

function loadCommunityPosts() {
  const savedPosts = JSON.parse(localStorage.getItem('healingCommunityPosts') || '[]');
  const postsContainer = document.getElementById('communityPosts');
  postsContainer.innerHTML = '';
  // Seed anonymous example posts when none exist
  const seeds = [
    { text: '我今天试着对自己温柔一点，结果心情轻松了些。', time: Date.now() - 1000 * 60 * 60 * 2 },
    { text: '刚刚完成了一个小任务，感觉自己也能做到更多。', time: Date.now() - 1000 * 60 * 60 * 24 },
    { text: '有时候深呼吸真的能帮我把注意力拉回现在。', time: Date.now() - 1000 * 60 * 30 }
  ];

  const renderList = (savedPosts.length ? savedPosts : seeds);
  renderList.slice(0, 40).forEach(postObj => {
    const post = document.createElement('article');
    post.className = 'post-item';
    const timeLabel = postObj.time ? formatTimeAgo(postObj.time) : '之前';
    post.innerHTML = `<div class="post-meta"><div class="anon-label">匿名 · 树洞</div><div class="post-time">${timeLabel}</div></div><p>${sanitizeHtml(postObj.text || postObj)}</p>`;
    postsContainer.appendChild(post);
  });
}

function formatTimeAgo(ts) {
  const diff = Math.floor((Date.now() - ts) / 1000);
  if (diff < 60) return '刚刚';
  if (diff < 3600) return `${Math.floor(diff / 60)}分钟前`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}小时前`;
  if (diff < 86400 * 2) return '昨天';
  return `${Math.floor(diff / 86400)}天前`;
}

/* Daily small task logic: psychology-backed, achievable, and confidence-building */
const dailyTasks = [
  { title: '整理桌面上一个小区域（5 分钟）', why: '小范围的整理能带来可见的成就感，降低环境带来的认知负担。' },
  { title: '给一位信任的人发一条感谢的信息', why: '表达感谢能加强社会连接，也会反向提升你的自尊和能量。' },
  { title: '在户外走 5 分钟，专注呼吸与脚步', why: '短时的体感活动能迅速调节情绪，带来明显的平静感。' },
  { title: '写下三件你今天做得好的小事', why: '记录“小胜利”会增强对自我能力的感知，建立信心。' },
  { title: '为自己准备一杯热饮并慢慢品尝', why: '这是一个温柔的自我关怀动作，提醒你值得被照顾。' },
  { title: '对着镜子微笑并对自己说一句鼓励话', why: '简单的身体动作与肯定语会触发积极的情绪循环。' }
];

function generateDailyTask() {
  const stored = JSON.parse(localStorage.getItem('healingDailyTask') || 'null');
  const storedDate = localStorage.getItem('healingDailyTaskDate');
  const today = new Date().toISOString().slice(0,10);
  if (stored && storedDate === today) {
    dailyTask = stored;
    return;
  }
  dailyTask = dailyTasks[Math.floor(Math.random() * dailyTasks.length)];
  localStorage.setItem('healingDailyTask', JSON.stringify(dailyTask));
  localStorage.setItem('healingDailyTaskDate', today);
}

function regenerateDailyTask() {
  // allow user to reshuffle task
  dailyTask = dailyTasks[Math.floor(Math.random() * dailyTasks.length)];
  localStorage.setItem('healingDailyTask', JSON.stringify(dailyTask));
  localStorage.setItem('healingDailyTaskDate', new Date().toISOString().slice(0,10));
  displayDailyTask();
}

function displayDailyTask() {
  const titleEl = document.getElementById('dailyTaskTitle');
  const whyEl = document.getElementById('dailyTaskWhy');
  const doneBtn = document.getElementById('taskDoneBtn');
  if (!dailyTask) generateDailyTask();
  titleEl.textContent = dailyTask.title;
  whyEl.textContent = dailyTask.why;
  const doneDate = localStorage.getItem('healingDailyTaskDoneDate');
  const today = new Date().toISOString().slice(0,10);
  if (doneDate === today) {
    doneBtn.textContent = '已完成';
    doneBtn.disabled = true;
    doneBtn.classList.add('task-done');
  } else {
    doneBtn.textContent = '完成这件小事';
    doneBtn.disabled = false;
    doneBtn.classList.remove('task-done');
  }
}

function markTaskDone() {
  const today = new Date().toISOString().slice(0,10);
  const doneDate = localStorage.getItem('healingDailyTaskDoneDate');
  if (doneDate === today) {
    showNotification('你今天已经完成过今日小事，做得很好！');
    return;
  }
  localStorage.setItem('healingDailyTaskDoneDate', today);
  // increment small wins counter
  const wins = parseInt(localStorage.getItem('healingSmallWins') || '0', 10) + 1;
  localStorage.setItem('healingSmallWins', String(wins));
  showNotification('🎉 太棒了！完成一次小任务，获得一次小小的胜利');
  displayDailyTask();
}

function sanitizeHtml(value) {
  const div = document.createElement('div');
  div.textContent = value;
  return div.innerHTML;
}

function showNotification(message) {
  const notification = document.createElement('div');
  notification.className = 'toast-notification';
  notification.textContent = message;
  document.body.appendChild(notification);
  setTimeout(() => notification.remove(), 3000);
}

// Collapse/expand music tile on mobile
let musicTileCollapsed = false;
function toggleMusicCard() {
  const details = document.getElementById('musicDetails');
  const btn = document.getElementById('musicCollapseBtn');
  if (!details) return;
  musicTileCollapsed = !musicTileCollapsed;
  details.style.display = musicTileCollapsed ? 'none' : 'block';
  btn.textContent = musicTileCollapsed ? '▸' : '▾';
}

const notificationStyle = document.createElement('style');
notificationStyle.textContent = `
.toast-notification {
  position: fixed;
  bottom: 90px;
  left: 50%;
  transform: translateX(-50%);
  background: linear-gradient(135deg, #6b4ce6 0%, #ff6b9d 100%);
  color: white;
  padding: 14px 22px;
  border-radius: 20px;
  z-index: 999;
  box-shadow: 0 8px 18px rgba(107, 76, 230, 0.28);
  animation: slideInNotif 0.28s ease-out;
}
@keyframes slideInNotif {
  from { opacity: 0; transform: translateX(-50%) translateY(14px); }
  to { opacity: 1; transform: translateX(-50%) translateY(0); }
}
`;
document.head.appendChild(notificationStyle);

window.addEventListener('beforeunload', () => {
  if (isMusicPlaying) {
    stopMusic();
  }
});
