// WriteFlow AI - Popup Script

document.addEventListener('DOMContentLoaded', async () => {
  await loadData();
  setupEvents();
});

async function loadData() {
  const storage = await chrome.storage.sync.get([
    'openai_api_key',
    'usage_count',
    'usage_date',
    'subscription_tier'
  ]);

  if (storage.openai_api_key) {
    document.getElementById('api-key-input').value = storage.openai_api_key;
  }

  const today = new Date().toDateString();
  const usageCount = storage.usage_date === today ? (storage.usage_count || 0) : 0;
  const tier = storage.subscription_tier || 'free';

  const usageLabel = document.getElementById('usage-label');
  const usageBar   = document.getElementById('usage-bar');
  const planPill   = document.getElementById('plan-pill');
  const upgradeSection = document.getElementById('upgrade-section');

  if (tier === 'pro') {
    usageLabel.innerHTML = '∞<span style="font-size:14px;color:#4b5563"> Unlimited</span>';
    usageBar.style.width = '100%';
    usageBar.style.background = 'linear-gradient(90deg, #059669, #10b981)';
    planPill.textContent = '⚡ PRO';
    planPill.classList.add('pro');
    upgradeSection.style.display = 'none';
  } else {
    usageLabel.innerHTML = `${usageCount}<span style="font-size:14px;color:#4b5563"> / 10</span>`;
    usageBar.style.width = `${(usageCount / 10) * 100}%`;
    if (usageCount >= 8) {
      usageBar.style.background = '#ef4444';
    }
  }
}

function setupEvents() {
  const eyeBtn  = document.getElementById('toggle-eye');
  const keyInput = document.getElementById('api-key-input');

  // Toggle eye
  eyeBtn.addEventListener('click', () => {
    if (keyInput.type === 'password') {
      keyInput.type = 'text';
      eyeBtn.textContent = '🙈';
    } else {
      keyInput.type = 'password';
      eyeBtn.textContent = '👁️';
    }
  });

  // Save API key
  document.getElementById('save-key-btn').addEventListener('click', async () => {
    const key = keyInput.value.trim();
    const saveBtn = document.getElementById('save-key-btn');

    if (!key) {
      saveBtn.textContent = '⚠️ Enter a key first!';
      saveBtn.style.background = '#b45309';
      setTimeout(() => {
        saveBtn.innerHTML = `<svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="white" stroke-width="2.5"><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7"/></svg> Save API Key`;
        saveBtn.style.background = '';
      }, 2000);
      return;
    }

    saveBtn.innerHTML = `<svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="white" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"/></svg> Saving...`;
    saveBtn.disabled = true;

    try {
      await chrome.storage.sync.set({ openai_api_key: key });
      saveBtn.innerHTML = `<svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="white" stroke-width="2.5"><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7"/></svg> ✅ Saved!`;
      saveBtn.style.background = 'linear-gradient(135deg, #059669, #10b981)';
      setTimeout(() => {
        saveBtn.innerHTML = `<svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="white" stroke-width="2.5"><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7"/></svg> Save API Key`;
        saveBtn.style.background = '';
        saveBtn.disabled = false;
      }, 2500);
    } catch (err) {
      saveBtn.textContent = '❌ Error! Try again';
      saveBtn.style.background = '#ef4444';
      saveBtn.disabled = false;
    }
  });

  // Upgrade button → Lovable dashboard
  document.getElementById('upgrade-btn')?.addEventListener('click', () => {
    chrome.tabs.create({ url: 'https://prosepal-ai.lovable.app/#pricing' });
  });
}