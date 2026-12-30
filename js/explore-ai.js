function initExploreAI() {
    const form = document.getElementById('ask-form');
    const questionInput = document.getElementById('question-input');
    const objectInput = document.getElementById('object-input');
    const chatHistory = document.getElementById('chat-history');

    if (!form || form.dataset.aiReady === "true") return;
    form.dataset.aiReady = "true";

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const question = questionInput.value.trim();
        const object_name = objectInput.value.trim();
        if (!question) return;

        chatHistory.innerHTML += `<div class="msg user-msg"><strong>You:</strong> ${question}</div>`;
        questionInput.value = '';

        const loadingId = 'loading-' + Date.now();
        chatHistory.innerHTML += `<div id="${loadingId}" class="msg ai-msg">Searching NASA ADS, SIMBAD & NED...</div>`;
        const BACKEND_URL = 'https://' + 'space-portal.' + 'onrender.com' + '/api/ask';

        try {
            const res = await fetch(BACKEND_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ question, object_name })
            });
            const data = await res.json();

            let citationsHTML = '';
            if (data.papers && data.papers.length > 0) {
                citationsHTML = '<div class="citations"><strong>Verified Sources (NASA ADS):</strong><ul>' +
                    data.papers.map(p => {
                        const title = p.title ? p.title[0] : p.bibcode;
                        const year = p.year || '';
                        const url = 'https://' + 'ui.adsabs.' + 'harvard.edu' + `/abs/${p.bibcode}/abstract`;
                        return `<li><a href="${url}" target="_blank">${title} (${year})</a> — <em>${p.pub || p.bibcode}</em></li>`;
                    }).join('') +
                    '</ul></div>';
            }

            document.getElementById(loadingId).innerHTML = `
                <div class="ai-answer">${data.answer.replace(/\n/g, '<br>')}</div>
                ${citationsHTML}
            `;
        } catch (err) {
            document.getElementById(loadingId).textContent = 'Error connecting to backend. Make sure Render is awake!';
        }
    });
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initExploreAI);
} else {
    initExploreAI();
}
