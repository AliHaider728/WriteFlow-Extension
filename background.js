// WriteFlow AI - Background Service Worker

chrome.runtime.onInstalled.addListener(() => {
  console.log('WriteFlow AI installed');
});

// Handle messages from content script and popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'improveText') {
    handleImproveText(request.text, request.mode, request.apiKey)
      .then(result => sendResponse({ success: true, result }))
      .catch(err => sendResponse({ success: false, error: err.message }));
    return true; // Keep channel open for async
  }
});

async function handleImproveText(text, mode, apiKey) {
  const prompts = {
    improve: `Improve the writing of this text. Make it clearer, more engaging, and better structured. Return only the improved text, nothing else:\n\n${text}`,
    grammar: `Fix all grammar, spelling, and punctuation errors in this text. Return only the corrected text, nothing else:\n\n${text}`,
    professional: `Rewrite this text in a professional, formal tone suitable for business communication. Return only the rewritten text, nothing else:\n\n${text}`,
    casual: `Rewrite this text in a casual, friendly, conversational tone. Return only the rewritten text, nothing else:\n\n${text}`,
    shorter: `Make this text shorter and more concise while keeping all key information. Return only the shortened text, nothing else:\n\n${text}`,
    longer: `Expand this text with more details, examples, and context. Return only the expanded text, nothing else:\n\n${text}`,
    friendly: `Rewrite this text in a warm, friendly tone. Return only the rewritten text, nothing else:\n\n${text}`,
    persuasive: `Rewrite this text to be more persuasive and compelling. Return only the rewritten text, nothing else:\n\n${text}`
  };

  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model: 'gpt-4o-mini',
      messages: [
        {
          role: 'system',
          content: 'You are a professional writing assistant. Always return only the improved text without any explanations, prefixes, or additional commentary.'
        },
        {
          role: 'user',
          content: prompts[mode] || prompts.improve
        }
      ],
      max_tokens: 1000,
      temperature: 0.7
    })
  });

  if (!response.ok) {
    const err = await response.json();
    throw new Error(err.error?.message || 'OpenAI API error');
  }

  const data = await response.json();
  return data.choices[0].message.content.trim();
}