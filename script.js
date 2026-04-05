/* ===== HERO SLIDER ===== */
let slideIdx = 0;
const slides = document.querySelectorAll('.hero img');
const dotsEl = document.getElementById('dots');

slides.forEach((_, i) => {
  const d = document.createElement('button');
  d.className = 'dot' + (i === 0 ? ' active' : '');
  d.onclick = () => goSlide(i);
  dotsEl.appendChild(d);
});

function goSlide(i) {
  slides[slideIdx].classList.remove('active');
  document.querySelectorAll('.dot')[slideIdx].classList.remove('active');
  slideIdx = i;
  slides[slideIdx].classList.add('active');
  document.querySelectorAll('.dot')[slideIdx].classList.add('active');
}

setInterval(() => goSlide((slideIdx + 1) % slides.length), 4000);

/* ===== MENU POPUP ===== */
function openMenu() { document.getElementById('menuOverlay').classList.add('open'); }
function closeMenu() { document.getElementById('menuOverlay').classList.remove('open'); }

/* ===== DARK MODE ===== */
function toggleTheme() {
  const isDark = document.body.classList.toggle('dark');
  document.querySelector('.theme-btn').textContent = isDark ? '☀️ Light' : '🌙 Dark';
}

/* ===== SCROLL ANIMATION ===== */
const scrollObserver = new IntersectionObserver(entries => {
  entries.forEach(e => { if (e.isIntersecting) e.target.classList.add('show'); });
}, { threshold: 0.15 });
document.querySelectorAll('.animate').forEach(el => scrollObserver.observe(el));

/* ===== STATS COUNTER ===== */
const statsObserver = new IntersectionObserver(entries => {
  entries.forEach(e => {
    if (!e.isIntersecting) return;
    const el = e.target;
    const target = parseInt(el.dataset.target);
    const suffix = el.dataset.suffix;
    let current = 0;
    const step = Math.ceil(target / (1800 / 16));
    const timer = setInterval(() => {
      current = Math.min(current + step, target);
      el.textContent = current.toLocaleString() + suffix;
      if (current >= target) clearInterval(timer);
    }, 16);
    statsObserver.unobserve(el);
  });
}, { threshold: 0.4 });
document.querySelectorAll('.stat-number').forEach(el => statsObserver.observe(el));

/* ===== AI CHATBOT ===== */
let convId = null;
let streaming = false;

async function initChat() {
  try {
    const r = await fetch('/api/openai/conversations', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'Cafe Nova Chat' })
    });
    if (!r.ok) throw new Error('Server responded ' + r.status);
    const d = await r.json();
    convId = d.id;
    return true;
  } catch (e) {
    console.error('Chat init failed', e);
    return false;
  }
}

function addMsg(role, text) {
  const wrap = document.createElement('div');
  wrap.className = 'msg ' + (role === 'user' ? 'user' : 'bot');
  if (role === 'bot') {
    wrap.innerHTML = '<div class="msg-avatar">🤖</div><div class="msg-bubble"></div>';
  } else {
    wrap.innerHTML = '<div class="msg-bubble"></div>';
  }
  const bubble = wrap.querySelector('.msg-bubble');
  bubble.textContent = text;
  document.getElementById('chatMessages').appendChild(wrap);
  scrollChat();
  return bubble;
}

function scrollChat() {
  const msgs = document.getElementById('chatMessages');
  msgs.scrollTop = msgs.scrollHeight;
}

async function sendMessage() {
  const input = document.getElementById('chatInput');
  const text = input.value.trim();
  if (!text || streaming || !convId) return;
  input.value = '';
  document.getElementById('quickReplies').style.display = 'none';
  addMsg('user', text);
  const bubble = addMsg('bot', '');
  bubble.innerHTML = '<span class="typing"><span></span><span></span><span></span></span>';
  streaming = true;
  document.getElementById('chatSend').disabled = true;

  try {
    const res = await fetch('/api/openai/conversations/' + convId + '/messages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content: text })
    });
    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buf = '', full = '';
    bubble.innerHTML = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buf += decoder.decode(value, { stream: true });
      const lines = buf.split('\n');
      buf = lines.pop() || '';
      for (const line of lines) {
        if (line.startsWith('data: ')) {
          try {
            const parsed = JSON.parse(line.slice(6));
            if (parsed.content) { full += parsed.content; bubble.textContent = full; scrollChat(); }
          } catch (e) {}
        }
      }
    }
  } catch (e) {
    bubble.textContent = "Sorry, I couldn't connect. Please try again!";
  }

  streaming = false;
  document.getElementById('chatSend').disabled = false;
  document.getElementById('chatInput').focus();
}

function sendQuick(btn) {
  document.getElementById('chatInput').value = btn.textContent;
  sendMessage();
}

function openChat() {
  document.getElementById('chatFab').style.display = 'none';
  document.getElementById('chatWindow').classList.add('open');
  if (!convId) {
    initChat().then(ok => {
      if (ok) {
        addMsg('bot', "Hi! 👋 Welcome to Cafe Novâ! I'm your AI assistant. Ask me anything about our menu, offers, hours, or location!");
      } else {
        addMsg('bot', "⚠️ Chat is temporarily unavailable. Please call us at +91 1234567890 or WhatsApp us for any queries!");
        document.getElementById('chatInput').disabled = true;
        document.getElementById('chatSend').disabled = true;
      }
    });
  }
}

function closeChat() {
  document.getElementById('chatWindow').classList.remove('open');
  document.getElementById('chatFab').style.display = 'flex';
}
