// WriteFlow AI - Content Script

let writeflowButton = null;
let writeflowPanel = null;
let activeElement = null;
let selectedText = '';

function createButton() {
  if (writeflowButton) return;
  writeflowButton = document.createElement('div');
  writeflowButton.id = 'writeflow-btn';
  writeflowButton.innerHTML = `
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
      <path d="M13 2L3 14H12L11 22L21 10H12L13 2Z" fill="white" stroke="white" stroke-width="1.5" stroke-linejoin="round"/>
    </svg>
  `;
  writeflowButton.title = 'WriteFlow AI';
  document.body.appendChild(writeflowButton);
  writeflowButton.addEventListener('click', (e) => {
    e.stopPropagation();
    togglePanel();
  });
}

function createPanel() {
  if (writeflowPanel) return;
  writeflowPanel = document.createElement('div');
  writeflowPanel.id = 'writeflow-panel';
  writeflowPanel.innerHTML = `
    <div class="wf-header">
      <div class="wf-logo">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
          <path d="M13 2L3 14H12L11 22L21 10H12L13 2Z" fill="white" stroke="white" stroke-width="1.5" stroke-linejoin="round"/>
        </svg>
        WriteFlow AI
      </div>
      <button class="wf-close" id="wf-close-btn">✕</button>
    </div>

    <div class="wf-content" id="wf-main-view">
      <div class="wf-text-area">
        <textarea id="wf-input" placeholder="Paste or type your text here..."></textarea>
      </div>
      <div class="wf-actions-label">Choose action:</div>
      <div class="wf-actions">
        <button class="wf-action-btn" data-mode="improve">✨ Improve</button>
        <button class="wf-action-btn" data-mode="grammar">🔧 Fix Grammar</button>
        <button class="wf-action-btn" data-mode="professional">💼 Professional</button>
        <button class="wf-action-btn" data-mode="casual">😊 Casual</button>
        <button class="wf-action-btn" data-mode="shorter">📉 Shorter</button>
        <button class="wf-action-btn" data-mode="longer">📈 Longer</button>
        <button class="wf-action-btn" data-mode="friendly">🤝 Friendly</button>
        <button class="wf-action-btn" data-mode="persuasive">🎯 Persuasive</button>
      </div>
    </div>

    <div class="wf-content wf-hidden" id="wf-loading-view">
      <div class="wf-loading">
        <div class="wf-spinner"></div>
        <p>Improving your text...</p>
      </div>
    </div>

    <div class="wf-content wf-hidden" id="wf-result-view">
      <div class="wf-result-label">✅ Result:</div>
      <div class="wf-result-text" id="wf-result-text"></div>
      <div class="wf-result-actions">
        <button class="wf-btn-primary" id="wf-copy-btn">📋 Copy</button>
        <button class="wf-btn-primary" id="wf-replace-btn">↩ Replace</button>
        <button class="wf-btn-secondary" id="wf-back-btn">← Back</button>
      </div>
    </div>

    <div class="wf-content wf-hidden" id="wf-nokey-view">
      <div class="wf-nokey">
        <p>⚙️ Set your OpenAI API key to get started!</p>
        <button class="wf-btn-primary" id="wf-settings-btn">Open Extension Settings</button>
      </div>
    </div>

    <div class="wf-footer">
      <span id="wf-usage-info">Free: loading...</span>
      <a href="#" id="wf-upgrade-link">Upgrade Pro →</a>
    </div>
  `;
  document.body.appendChild(writeflowPanel);
  setupPanelEvents();
}

function setupPanelEvents() {
  document.getElementById('wf-close-btn').addEventListener('click', hidePanel);

  document.querySelectorAll('.wf-action-btn').forEach(btn => {
    btn.addEventListener('click', async () => {
      const mode = btn.getAttribute('data-mode');
      const text = document.getElementById('wf-input').value.trim();
      if (!text) { alert('Please enter some text first!'); return; }
      await processText(text, mode);
    });
  });

  document.getElementById('wf-copy-btn').addEventListener('click', () => {
    const result = document.getElementById('wf-result-text').innerText;
    navigator.clipboard.writeText(result);
    document.getElementById('wf-copy-btn').textContent = '✅ Copied!';
    setTimeout(() => { document.getElementById('wf-copy-btn').textContent = '📋 Copy'; }, 2000);
  });

  document.getElementById('wf-replace-btn').addEventListener('click', () => {
    const result = document.getElementById('wf-result-text').innerText;
    if (activeElement) {
      if (activeElement.tagName === 'INPUT' || activeElement.tagName === 'TEXTAREA') {
        activeElement.value = result;
        activeElement.dispatchEvent(new Event('input', { bubbles: true }));
      } else if (activeElement.contentEditable === 'true') {
        activeElement.innerText = result;
        activeElement.dispatchEvent(new Event('input', { bubbles: true }));
      }
    }
    navigator.clipboard.writeText(result);
    hidePanel();
  });

  document.getElementById('wf-back-btn').addEventListener('click', () => showView('wf-main-view'));

  document.getElementById('wf-settings-btn')?.addEventListener('click', () => {
    chrome.runtime.sendMessage({ action: 'openSettings' });
  });

  // ✅ CORRECT URL
  document.getElementById('wf-upgrade-link').addEventListener('click', (e) => {
    e.preventDefault();
    window.open('https://prosepal-ai.lovable.app/#pricing', '_blank');
  });
}

async function processText(text, mode) {
  const storage = await chrome.storage.sync.get(['openai_api_key', 'usage_count', 'usage_date', 'subscription_tier']);
  const apiKey = storage.openai_api_key;

  if (!apiKey) { showView('wf-nokey-view'); return; }

  const today = new Date().toDateString();
  let usageCount = storage.usage_date === today ? (storage.usage_count || 0) : 0;
  const tier = storage.subscription_tier || 'free';

  if (tier === 'free' && usageCount >= 10) {
    alert('Daily limit reached (10/10)! Upgrade to Pro for unlimited use.');
    return;
  }

  showView('wf-loading-view');

  try {
    const response = await chrome.runtime.sendMessage({ action: 'improveText', text, mode, apiKey });

    if (response.success) {
      await chrome.storage.sync.set({ usage_count: usageCount + 1, usage_date: today });
      document.getElementById('wf-result-text').innerText = response.result;
      showView('wf-result-view');
      updateUsageDisplay();
    } else {
      alert('Error: ' + response.error);
      showView('wf-main-view');
    }
  } catch (err) {
    alert('Something went wrong. Check your API key in extension settings.');
    showView('wf-main-view');
  }
}

function showView(viewId) {
  ['wf-main-view', 'wf-loading-view', 'wf-result-view', 'wf-nokey-view'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.classList.add('wf-hidden');
  });
  const target = document.getElementById(viewId);
  if (target) target.classList.remove('wf-hidden');
}

async function updateUsageDisplay() {
  const storage = await chrome.storage.sync.get(['usage_count', 'usage_date', 'subscription_tier']);
  const today = new Date().toDateString();
  const usageCount = storage.usage_date === today ? (storage.usage_count || 0) : 0;
  const tier = storage.subscription_tier || 'free';
  const el = document.getElementById('wf-usage-info');
  if (el) {
    if (tier === 'pro') {
      el.textContent = '⚡ Pro: Unlimited';
      el.style.color = '#7C3AED';
    } else {
      el.textContent = `Free: ${usageCount}/10 today`;
    }
  }
}

function togglePanel() {
  if (writeflowPanel && !writeflowPanel.classList.contains('wf-hidden')) {
    hidePanel();
  } else {
    showPanel();
  }
}

function showPanel() {
  if (!writeflowPanel) createPanel();
  writeflowPanel.classList.remove('wf-hidden');
  const input = document.getElementById('wf-input');
  if (input) {
    if (selectedText) {
      input.value = selectedText;
    } else if (activeElement) {
      if (activeElement.tagName === 'INPUT' || activeElement.tagName === 'TEXTAREA') {
        input.value = activeElement.value;
      } else if (activeElement.contentEditable === 'true') {
        input.value = activeElement.innerText;
      }
    }
  }
  showView('wf-main-view');
  updateUsageDisplay();
}

function hidePanel() {
  if (writeflowPanel) writeflowPanel.classList.add('wf-hidden');
}

document.addEventListener('focusin', (e) => {
  const el = e.target;
  if (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.contentEditable === 'true') {
    activeElement = el;
  }
});

document.addEventListener('mouseup', () => {
  const sel = window.getSelection();
  if (sel && sel.toString().trim().length > 10) {
    selectedText = sel.toString().trim();
    positionButtonNearSelection();
  } else {
    selectedText = '';
  }
});

function positionButtonNearSelection() {
  const sel = window.getSelection();
  if (!sel.rangeCount) return;
  const range = sel.getRangeAt(0);
  const rect = range.getBoundingClientRect();
  if (writeflowButton) {
    writeflowButton.style.top = `${window.scrollY + rect.top - 50}px`;
    writeflowButton.style.left = `${window.scrollX + rect.left}px`;
    writeflowButton.style.position = 'absolute';
  }
}

document.addEventListener('click', (e) => {
  if (writeflowPanel && !writeflowPanel.contains(e.target) && e.target !== writeflowButton) {
    hidePanel();
  }
});

createButton();
createPanel();