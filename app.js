const app = document.getElementById('app');
let refreshInterval = null;
let pendingQuizPayload = null;
let notificationsEnabled = false;
let lastNotifTs = 0;
const quizState = {
    attempted: (() => { try { return localStorage.getItem('quizAttempted') === 'true'; } catch (_) { return false; } })(),
    passed: (() => { try { return localStorage.getItem('quizPassed') === 'true'; } catch (_) { return false; } })()
};
const motivationPhrases = [
    "Brasil acima de tudo, Deus acima de todos!",
    "Pátria amada, Brasil! Vamos em frente!",
    "Deus, pátria e família: nossa bandeira jamais será vermelha!"
];

function requestNotificationPermission() {
    try {
        if (!('Notification' in window)) return;
        if (Notification.permission === 'granted') {
            notificationsEnabled = true;
            return;
        }
        Notification.requestPermission().then((perm) => {
            notificationsEnabled = perm === 'granted';
        }).catch(() => {});
    } catch (_) {}
}
function showNotification(text) {
    try {
        if (!notificationsEnabled) return;
        const now = Date.now();
        if (now - lastNotifTs < 6000) return;
        lastNotifTs = now;
        new Notification('Acorda Brasil', { body: text, icon: 'https://flagcdn.com/w80/br.png' });
    } catch (_) {}
}
function bottomNavHtml(current) {
    const active = 'text-brazil-blue font-bold';
    const inactive = 'text-gray-500';
    return `
        <div class="fixed bottom-0 w-full max-w-[480px] left-1/2 -translate-x-1/2 z-20 bg-white rounded-t-2xl shadow-sm">
            <div class="grid grid-cols-3 text-center py-2">
                <button id="navHome" class="flex flex-col items-center ${current==='login' ? active : inactive}">
                    <svg xmlns="http://www.w3.org/2000/svg" class="w-5 h-5" viewBox="0 0 24 24" fill="currentColor"><path d="M3 9.75L12 3l9 6.75V21a1 1 0 01-1 1h-5v-6H9v6H4a1 1 0 01-1-1V9.75z"/></svg>
                    <span class="text-[10px] mt-1">Início</span>
                </button>
                <button id="navQuiz" class="flex flex-col items-center ${current==='quiz' ? active : inactive}">
                    <svg xmlns="http://www.w3.org/2000/svg" class="w-5 h-5" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 100 20 10 10 0 000-20zm1 15h-2v-6h2v6zm0-8h-2V7h2v2z"/></svg>
                    <span class="text-[10px] mt-1">Teste</span>
                </button>
                <button id="navRegister" class="flex flex-col items-center ${current==='register' ? active : inactive}">
                    <svg xmlns="http://www.w3.org/2000/svg" class="w-5 h-5" viewBox="0 0 24 24" fill="currentColor"><path d="M12 12a5 5 0 100-10 5 5 0 000 10zm-7 9a7 7 0 0114 0H5z"/></svg>
                    <span class="text-[10px] mt-1">Conta</span>
                </button>
            </div>
        </div>
    `;
}
function attachBottomNav() {
    const h = document.getElementById('navHome');
    const q = document.getElementById('navQuiz');
    const r = document.getElementById('navRegister');
    if (h) h.addEventListener('click', (e) => { 
        e.preventDefault(); 
        const registeredOnce = (() => { try { return localStorage.getItem('registeredOnce') === 'true'; } catch (_) { return false; } })();
        if (!registeredOnce) return renderGateToQuiz();
        renderLogin(); 
    });
    if (q) q.addEventListener('click', (e) => { e.preventDefault(); renderQuiz(); });
    if (r) r.addEventListener('click', (e) => { 
        e.preventDefault(); 
        const registeredOnce = (() => { try { return localStorage.getItem('registeredOnce') === 'true'; } catch (_) { return false; } })();
        if (!registeredOnce) return renderGateToQuiz();
        renderLogin(); 
    });
}
function motivationTickerHtml() {
    return `
        <div class="w-full px-4 mt-3">
            <div class="bg-brazil-blue/90 text-white rounded-2xl px-5 py-3 text-[12px] font-bold text-center shadow-sm" id="tickerText">
                Brasil acima de tudo, Deus acima de todos!
            </div>
        </div>
    `;
}
function renderGateToQuiz() {
    const registeredOnce = (() => { try { return localStorage.getItem('registeredOnce') === 'true'; } catch (_) { return false; } })();
    if (registeredOnce) return renderPendingAccess();
    app.innerHTML = `
        <div class="flex flex-col h-full bg-green-50 animate__animated animate__fadeIn page-transition relative overflow-hidden">
            <div class="flex-grow p-8 flex items-center justify-center text-center">
                <div class="max-w-[480px] mx-auto">
                    <div class="w-24 h-24 mx-auto rounded-full overflow-hidden">
                        <img src="https://flagcdn.com/w320/br.png" alt="Bandeira" class="w-full h-full object-cover">
                    </div>
                    <h2 class="text-2xl font-black text-brazil-blue mt-4">Acesso à Comunidade</h2>
                    <p class="text-gray-700 mt-2 text-sm">Para liberar o acesso, preencha o formulário patriota (questionário).</p>
                    <div class="mt-6">
                        <button id="goQuiz" class="w-full bg-brazil-yellow text-brazil-blue font-black py-3 rounded-xl active:scale-95">Preencher Formulário</button>
                    </div>
                </div>
            </div>
            <div class="p-5 text-center text-[10px] text-white/60 font-medium">
                DEUS • PÁTRIA • FAMÍLIA • LIBERDADE
            </div>
            ${bottomNavHtml('quiz')}
        </div>
    `;
    const btn = document.getElementById('goQuiz');
    if (btn) btn.addEventListener('click', (e) => { e.preventDefault(); renderQuiz(); });
    attachBottomNav();
}
function renderLogin() {
    const registeredEmail = (() => { try { return localStorage.getItem('registeredEmail'); } catch (_) { return null; } })();
    const registeredOnce = (() => { try { return localStorage.getItem('registeredOnce') === 'true'; } catch (_) { return false; } })();
    const analysisPending = (() => { try { return localStorage.getItem('analysisPending') === 'true'; } catch (_) { return false; } })();
    const approved = (() => { try { const a = JSON.parse(localStorage.getItem('approvedEmails') || '[]'); return registeredEmail && a.includes(registeredEmail); } catch(_) { return false; } })();
    if (!registeredOnce) return renderGateToQuiz();
    if (analysisPending || !approved) return renderPendingAccess();
    if (refreshInterval) clearInterval(refreshInterval);
    app.innerHTML = `
        <div class="flex flex-col h-full bg-green-50 animate__animated animate__fadeIn page-transition relative overflow-hidden">
            <div class="flex-grow flex flex-col items-center justify-center p-8 text-center z-10">
                <div class="w-28 h-28 bg-white rounded-full overflow-hidden mb-6 animate__animated animate__zoomIn">
                    <img src="https://flagcdn.com/w320/br.png" loading="eager" alt="Acorda Brasil" class="w-full h-full object-cover">
                </div>
                <h1 class="text-3xl font-black text-white mb-1">ACORDA BRASIL</h1>
                <p class="text-white text-opacity-90 text-sm mb-3 font-medium">A Comunidade da Liberdade</p>
                <div class="mb-8">
                    <span class="inline-block bg-white/15 text-white text-xs px-4 py-2 rounded-full backdrop-blur-sm font-semibold">
                        Canal Oficial • Segurança verificada • Dados protegidos
                    </span>
                </div>
                <div class="w-full bg-white rounded-3xl p-8 text-gray-800 animate__animated animate__slideInUp">
                    <div class="text-center text-sm">Acesso liberado. Bem-vindo!</div>
                </div>
            </div>
            <div class="p-5 text-center text-[10px] text-white/60 font-medium">
                DEUS &bull; PÁTRIA &bull; FAMÍLIA &bull; LIBERDADE
            </div>
            ${bottomNavHtml('login')}
        </div>
    `;
    attachBottomNav();
}
function renderPendingAccess() {
    app.innerHTML = `
        <div class="flex flex-col h-full bg-green-50 animate__animated animate__fadeIn page-transition relative overflow-hidden">
            <div class="flex-grow p-8 flex items-center justify-center text-center">
                <div class="max-w-[480px] mx-auto">
                    <div class="w-24 h-24 mx-auto rounded-full overflow-hidden">
                        <img src="https://flagcdn.com/w320/br.png" alt="Bandeira" class="w-full h-full object-cover">
                    </div>
                    <h2 class="text-2xl font-black text-brazil-blue mt-4">Acesso em processamento</h2>
                    <p class="text-gray-700 mt-2 text-sm">Aguarde, estamos analisando seus dados para liberar seu acesso.</p>
                </div>
            </div>
            <div class="p-5 text-center text-[10px] text-white/60 font-medium">
                DEUS • PÁTRIA • FAMÍLIA • LIBERDADE
            </div>
            ${motivationTickerHtml()}
        </div>
    `;
}
function renderQuiz() {
    if (refreshInterval) clearInterval(refreshInterval);
    const quizLocked = (() => { try { return localStorage.getItem('quizLocked') === 'true'; } catch (_) { return false; } })();
    if (quizLocked) {
        return renderQuizResult(true);
    }
    const quizQuestions = [
        { q: 'Qual é a frase da bandeira brasileira?', options: ['Ordem e Progresso','Liberdade, Igualdade e Fraternidade','Deus, Pátria e Família','Independência ou Morte'], correct: 0, traps: [2,3] },
        { q: 'Qual é a capital do Brasil?', options: ['Rio de Janeiro','Brasília','São Paulo','Belo Horizonte'], correct: 1, traps: [0,2,3] },
        { q: 'As cores da bandeira representam?', options: ['Partidos políticos','Família real e natureza','Times de futebol','Regiões do país'], correct: 1, traps: [0,2,3] },
        { q: 'Quem foi o proclamador da independência?', options: ['Tiradentes','Dom Pedro I','Getúlio Vargas','Deodoro da Fonseca'], correct: 1, traps: [0,2,3] },
        { q: 'Data da independência do Brasil?', options: ['21 de abril','7 de setembro','15 de novembro','25 de dezembro'], correct: 1, traps: [0,2,3] },
        { q: 'Qual é o animal símbolo do Brasil?', options: ['Tucano','Onça-pintada','Arara-azul','Mico-leão-dourado'], correct: 3, traps: [0,1,2] },
        { q: 'O hino nacional é cantado em?', options: ['Latim','Português','Espanhol','Francês'], correct: 1, traps: [0,2,3] },
        { q: 'Patriotismo significa?', options: ['Apoiar qualquer governo','Amor e devoção à pátria','Preferir outro país','Neutralidade total'], correct: 1, traps: [0,2,3] },
        { q: 'A Amazônia está localizada principalmente em?', options: ['Nordeste','Centro-Oeste','Norte','Sul'], correct: 2, traps: [0,1,3] },
        { q: 'O Cristo Redentor fica em?', options: ['Brasília','Rio de Janeiro','Fortaleza','Recife'], correct: 1, traps: [0,2,3] },
        { q: 'O lema “Deus, Pátria, Família” é associado a?', options: ['Valores conservadores','Clubes de futebol','Empresas privadas','Eventos culturais'], correct: 0, traps: [1,2,3] },
        { q: 'A moeda do Brasil é?', options: ['Peso','Real','Dólar','Euro'], correct: 1, traps: [0,2,3] },
        { q: 'Qual é o maior bioma brasileiro?', options: ['Cerrado','Caatinga','Pampa','Amazônia'], correct: 3, traps: [0,1,2] },
        { q: 'O idioma oficial do Brasil é?', options: ['Português','Espanhol','Inglês','Tupi'], correct: 0, traps: [1,2,3] },
        { q: 'Qual é o poder que cria leis?', options: ['Executivo','Judiciário','Legislativo','Militar'], correct: 2, traps: [0,1,3] },
        { q: 'A bandeira tem quantas estrelas?', options: ['27','26','24','30'], correct: 0, traps: [1,2,3] },
        { q: 'Qual é o maior estado brasileiro?', options: ['Amazonas','Pará','Mato Grosso','Bahia'], correct: 0, traps: [1,2,3] },
        { q: 'Qual é o principal rio da Amazônia?', options: ['Rio Negro','Rio Solimões','Rio Amazonas','Rio Madeira'], correct: 2, traps: [0,1,3] },
        { q: 'Quem escolhe o presidente?', options: ['Congresso','Supremo','Povo pelo voto','Governadores'], correct: 2, traps: [0,1,3] },
        { q: 'O selo “Ordem e Progresso” vem de?', options: ['Positivismo','Romantismo','Barroco','Naturalismo'], correct: 0, traps: [1,2,3] },
        { q: 'O Pantanal fica principalmente em?', options: ['Bahia','Mato Grosso do Sul','Minas Gerais','Paraná'], correct: 1, traps: [0,2,3] },
        { q: 'Qual é a maior cidade do Brasil?', options: ['Brasília','Rio de Janeiro','São Paulo','Salvador'], correct: 2, traps: [0,1,3] }
    ];
    const quizHtml = quizQuestions.map((item, idx) => {
        const letters = ['A','B','C','D'];
        const opts = item.options.map((opt, i) => `
            <label class="flex items-start gap-2 p-3 rounded-xl bg-white transition cursor-pointer">
                <input type="radio" name="q${idx}" value="${i}" class="mt-1.5">
                <span class="text-sm"><b>${letters[i]})</b> ${opt}</span>
            </label>
        `).join('');
        return `
            <div class="mb-5">
                <p class="font-bold text-brazil-blue mb-2">${idx+1}. ${item.q}</p>
                <div class="grid gap-2">${opts}</div>
            </div>
        `;
    }).join('');
    app.innerHTML = `
        <div class="flex flex-col h-full bg-green-50 animate__animated animate__fadeIn page-transition relative overflow-hidden">
            <div class="flex-grow p-6 overflow-y-auto scrollable-content z-10">
                <div class="max-w-[480px] mx-auto">
                    <div class="text-center mb-6">
                        <div class="w-24 h-24 mx-auto rounded-full overflow-hidden">
                            <img src="https://flagcdn.com/w320/br.png" alt="Bandeira" class="w-full h-full object-cover">
                        </div>
                        <h2 class="text-2xl font-black text-white mt-4">Questionário: Você é um Verdadeiro Patriota Brasileiro?</h2>
                        <p class="text-white text-opacity-90 mt-1 text-sm">Teste único. Só passa quem acerta todas as perguntas.</p>
                        <p id="quizTimer" class="text-brazil-yellow font-black mt-1 text-sm">Tempo restante: 10:00</p>
                    </div>
                    <div class="bg-white rounded-3xl p-6">
                        <form id="quizForm" class="space-y-4">
                            <div class="text-center text-brazil-green font-bold text-xs">Aviso: Só para verdadeiros patriotas.</div>
                            ${quizHtml}
                            <div class="mt-4 space-y-3">
                                <div>
                                    <label class="block text-sm font-semibold text-brazil-blue mb-1">Por que você apoia o Bolsonaro?</label>
                                    <textarea id="reasonBolsonaro" class="w-full rounded-xl bg-gray-50 p-3 text-sm outline-none" rows="3" maxlength="500" minlength="30" required></textarea>
                                </div>
                                <div>
                                    <label class="block text-sm font-semibold text-brazil-blue mb-1">O que é ser um patriota para você?</label>
                                    <textarea id="meaningPatriot" class="w-full rounded-xl bg-gray-50 p-3 text-sm outline-none" rows="3" maxlength="500" minlength="30" required></textarea>
                                </div>
                            </div>
                            <div class="mt-4">
                                <label class="flex items-center gap-2">
                                    <input type="checkbox" id="agree">
                                    <span class="text-sm text-gray-700">Eu li e concordo com o regulamento para continuar</span>
                                </label>
                            </div>
                            <div class="mt-6">
                                <button type="submit" class="w-full bg-brazil-yellow text-brazil-blue font-black py-3 rounded-xl active:scale-95">Enviar e Validar</button>
                            </div>
                        </form>
                    </div>
                </div>
            </div>
            <div class="p-5 text-center text-[10px] text-white/60 font-medium">
                DEUS • PÁTRIA • FAMÍLIA • LIBERDADE
            </div>
            ${bottomNavHtml('quiz')}
        </div>
    `;
    const form = document.getElementById('quizForm');
    if (!form) return;
    const timerEl = document.getElementById('quizTimer');
    let timeLeft = 600;
    refreshInterval = setInterval(() => {
        timeLeft--;
        if (timerEl) {
            const m = String(Math.floor(timeLeft / 60)).padStart(2, '0');
            const s = String(timeLeft % 60).padStart(2, '0');
            timerEl.textContent = 'Tempo restante: ' + m + ':' + s;
        }
        if (timeLeft <= 0) {
            clearInterval(refreshInterval);
            refreshInterval = null;
            const inputs = form.querySelectorAll('input, textarea, button');
            inputs.forEach(el => el.disabled = true);
            form.dispatchEvent(new Event('submit'));
        }
    }, 1000);
    form.addEventListener('submit', (e) => {
        e.preventDefault();
        if (refreshInterval) {
            clearInterval(refreshInterval);
            refreshInterval = null;
        }
        const agree = document.getElementById('agree').checked;
        const reason = document.getElementById('reasonBolsonaro').value.trim();
        const meaning = document.getElementById('meaningPatriot').value.trim();
        let correct = 0;
        let trapsHit = 0;
        const answers = [];
        quizQuestions.forEach((item, idx) => {
            const sel = form.querySelector(`input[name="q${idx}"]:checked`);
            const val = sel ? parseInt(sel.value) : -1;
            answers.push(val);
            if (val === item.correct) correct++;
            if (item.traps && item.traps.includes(val)) trapsHit++;
        });
        try { localStorage.setItem('quizAttempted', 'true'); } catch (_) {}
        try { localStorage.setItem('quizLocked', 'true'); } catch (_) {}
        const passed = agree && correct === quizQuestions.length && trapsHit === 0 && reason.length >= 30 && meaning.length >= 30;
        try { localStorage.setItem('quizPassed', passed ? 'true' : 'false'); } catch (_) {}
        quizState.passed = passed;
        quizState.attempted = true;
        pendingQuizPayload = { answers, correct_count: correct, traps_hit: trapsHit, reason, meaning, agree, passed };
        renderQuizResult(passed);
    });
    attachBottomNav();
}
function renderQuizResult(passed) {
    const title = passed ? 'Questionário concluído com sucesso' : 'Avaliação registrada';
    const desc = passed 
        ? 'Para prosseguir, conclua seu cadastro para análise e aprovação do acesso.' 
        : 'Você será notificado assim que concluirmos.';
    const registeredOnce = (() => { try { return localStorage.getItem('registeredOnce') === 'true'; } catch (_) { return false; } })();
    app.innerHTML = `
        <div class="flex flex-col h-full bg-green-50 animate__animated animate__fadeIn page-transition relative overflow-hidden">
            <div class="flex-grow p-6 flex items-center justify-center text-center">
                <div>
                    ${passed 
                        ? `<div class="w-24 h-24 mx-auto rounded-full bg-brazil-green flex items-center justify-center">
                               <svg xmlns="http://www.w3.org/2000/svg" class="w-12 h-12 text-white" viewBox="0 0 24 24" fill="currentColor"><path d="M9 12.75l-2.25-2.25-1.5 1.5L9 15.75l9-9-1.5-1.5z"/></svg>
                           </div>`
                        : `<div class="w-24 h-24 mx-auto rounded-full bg-brazil-blue flex items-center justify-center">
                               <svg xmlns="http://www.w3.org/2000/svg" class="w-12 h-12 text-white" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 100 20 10 10 0 000-20zm1 15h-2v-6h2v6zm0-8h-2V7h2v2z"/></svg>
                           </div>`}
                    <h2 class="text-2xl font-black text-brazil-blue mt-4">${title}</h2>
                    <p class="text-gray-700 mt-2 text-sm">${desc}</p>
                    ${passed && !registeredOnce ? `
                    <div class="mt-6">
                        <button id="proceedRegister" class="bg-brazil-yellow text-brazil-blue font-black px-5 py-3 rounded-xl text-sm active:scale-95">
                            Concluir Cadastro para Análise
                        </button>
                    </div>` : ''}
                    ${registeredOnce ? `
                    <div class="mt-6">
                        <div class="bg-brazil-blue/10 text-brazil-blue rounded-2xl px-5 py-3 text-[12px] font-bold text-center shadow-sm">
                            Formulário já enviado. Aguarde a análise e aprovação.
                        </div>
                    </div>` : ''}
                </div>
            </div>
            <div class="p-5 text-center text-[10px] text-gray-500 font-medium">
                DEUS • PÁTRIA • FAMÍLIA • LIBERDADE
            </div>
        </div>
    `;
    if (passed) {
        const btn = document.getElementById('proceedRegister');
        if (btn) btn.addEventListener('click', (e) => { e.preventDefault(); renderRegister(); });
    }
}
function renderRegister() {
    const registeredOnce = (() => { try { return localStorage.getItem('registeredOnce') === 'true'; } catch (_) { return false; } })();
    if (registeredOnce) return renderPendingAccess();
    app.innerHTML = `
        <div class="flex flex-col h-full bg-green-50 animate__animated animate__fadeInRight page-transition">
            <div class="bg-brazil-blue pt-12 pb-6 px-6 text-white flex items-center rounded-b-[2rem] z-20 relative overflow-hidden">
                <div class="absolute top-0 right-0 w-32 h-32 bg-white opacity-5 rounded-full -mr-10 -mt-10"></div>
                <button id="backToLogin" class="mr-4 p-2 rounded-full hover:bg-white/10 transition active:scale-90">
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2.5" stroke="currentColor" class="w-6 h-6">
                        <path stroke-linecap="round" stroke-linejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" />
                    </svg>
                </button>
                <h2 class="text-xl font-bold tracking-wide">Nova Conta</h2>
            </div>
            <div class="flex-grow p-8 flex flex-col items-center overflow-y-auto scrollable-content">
                <div class="w-full mb-4">
                    <div class="bg-brazil-green text-white rounded-2xl px-4 py-3 text-xs font-bold text-center">
                        Para ter acesso à comunidade dos patriotas, preencha o formulário abaixo.
                    </div>
                </div>
                <form id="registerForm" class="w-full space-y-7">
                    <div class="relative">
                        <input type="text" id="regName" class="floating-input block w-full px-2 py-3 text-lg focus:outline-none transition-colors peer placeholder-transparent" placeholder="Nome" required>
                        <label for="regName" class="absolute left-2 top-3 text-gray-400 text-base transition-all peer-placeholder-shown:text-base peer-placeholder-shown:top-3 peer-focus:-top-3 peer-focus:text-xs peer-focus:text-brazil-green">Nome Completo</label>
                    </div>
                    <div class="relative">
                        <input type="email" id="regEmail" class="floating-input block w-full px-2 py-3 text-lg focus:outline-none transition-colors peer placeholder-transparent" placeholder="Email" required>
                        <label for="regEmail" class="absolute left-2 top-3 text-gray-400 text-base transition-all peer-placeholder-shown:text-base peer-placeholder-shown:top-3 peer-focus:-top-3 peer-focus:text-xs peer-focus:text-brazil-green">Email</label>
                    </div>
                    <div class="relative">
                        <input type="password" id="regPassword" class="floating-input block w-full px-2 py-3 text-lg focus:outline-none transition-colors peer placeholder-transparent" placeholder="Senha" required autocomplete="new-password" pattern="(?=.*[A-Za-z])(?=.*\\d)(?=.*@).{8,}" title="Mínimo 8 caracteres, com letras, números e o caractere @">
                        <label for="regPassword" class="absolute left-2 top-3 text-gray-400 text-base transition-all peer-placeholder-shown:text-base peer-placeholder-shown:top-3 peer-focus:-top-3 peer-focus:text-xs peer-focus:text-brazil-green">Senha</label>
                    </div>
                    <div class="pt-4">
                        <button type="submit" class="w-full bg-brazil-yellow text-brazil-blue font-black py-4 px-4 rounded-xl transition transform active:scale-95 text-sm uppercase tracking-wider">Confirmar Cadastro</button>
                    </div>
                </form>
            </div>
            ${bottomNavHtml('register')}
        </div>
    `;
    document.getElementById('registerForm').addEventListener('submit', (e) => {
        e.preventDefault();
        const name = document.getElementById('regName').value;
        const email = document.getElementById('regEmail').value;
        const password = document.getElementById('regPassword').value;
        try {
            localStorage.setItem('registeredOnce', 'true');
            localStorage.setItem('analysisPending', 'true');
            localStorage.setItem('registeredEmail', email);
            localStorage.setItem('savedRegistration', JSON.stringify({ name, email }));
            const queue = JSON.parse(localStorage.getItem('pendingUsers') || '[]');
            queue.push({ name, email, quiz: pendingQuizPayload });
            localStorage.setItem('pendingUsers', JSON.stringify(queue));
        } catch (_) {}
        renderAnalyzing(false);
    });
    document.getElementById('backToLogin').addEventListener('click', (e) => {
        e.preventDefault();
        renderLogin();
    });
    attachBottomNav();
}
function renderAnalyzing(passed) {
    if (refreshInterval) clearInterval(refreshInterval);
    document.addEventListener('click', () => requestNotificationPermission(), { once: true });
    app.innerHTML = `
        <div class="flex flex-col h-full bg-green-50 animate__animated animate__fadeIn page-transition relative overflow-hidden">
            <div class="flex-grow p-8 flex items-center justify-center text-center">
                <div class="max-w-[480px] mx-auto">
                    <div class="w-24 h-24 mx-auto rounded-full overflow-hidden animate__animated animate__pulse animate__infinite">
                        <img src="https://flagcdn.com/w320/br.png" alt="Analisando" class="w-full h-full object-cover">
                    </div>
                    <h2 class="text-2xl font-black text-brazil-blue mt-4">Análise de patriotismo em andamento</h2>
                    <p class="text-gray-700 mt-2 text-sm">Aguarde, estamos analisando se você é um patriota.</p>
                    <p class="text-gray-700 mt-1 text-xs">Você será avisado assim que finalizarmos. Uma notificação chegará para você.</p>
                    <div class="mt-6">
                        <div class="w-full bg-gray-200 rounded-full h-3">
                            <div id="analysisBar" class="bg-brazil-green h-3 rounded-full" style="width:0%"></div>
                        </div>
                        <div id="analysisText" class="text-brazil-green mt-2 text-xs font-bold">Aguarde, estamos analisando…</div>
                    </div>
                    ${motivationTickerHtml()}
                </div>
            </div>
            <div class="p-5 text-center text-[10px] text-white/60 font-medium">
                DEUS • PÁTRIA • FAMÍLIA • LIBERDADE
            </div>
        </div>
    `;
    const bar = document.getElementById('analysisBar');
    const text = document.getElementById('analysisText');
    const ticker = document.getElementById('tickerText');
    let elapsed = 0;
    const duration = 420000;
    const step = 100;
    const interval = setInterval(() => {
        elapsed += step;
        const pct = Math.min(100, Math.floor((elapsed / duration) * 100));
        if (bar) bar.style.width = pct + '%';
        if (text) {
            if (pct < 33) text.textContent = 'Validando respostas e perfil…';
            else if (pct < 66) text.textContent = 'Conferindo integridade e sinais de patriotismo…';
            else text.textContent = 'Finalizando análise e preparando sua notificação…';
        }
        if (ticker) {
            const idx = Math.floor(elapsed / 7000) % motivationPhrases.length;
            const phrase = motivationPhrases[idx];
            ticker.textContent = phrase;
            showNotification(phrase);
        }
        if (elapsed >= duration) {
            clearInterval(interval);
            try { localStorage.setItem('postAnalysisNotice', 'true'); } catch (_) {}
            renderLogin();
        }
    }, step);
}
function renderAdmin() {
    if (refreshInterval) clearInterval(refreshInterval);
    app.innerHTML = `
        <div class="flex flex-col h-full bg-green-50 animate__animated animate__fadeIn page-transition relative overflow-hidden">
            <div class="bg-brazil-blue pt-12 pb-6 px-6 text-white rounded-b-[2rem]">
                <h2 class="text-xl font-bold tracking-wide">Painel de Aprovação</h2>
                <p class="text-white/80 text-xs mt-1">Acesso direto, sem login. Atualiza automaticamente.</p>
            </div>
            <div class="flex-grow p-6 overflow-y-auto scrollable-content">
                <div id="adminList" class="space-y-4"></div>
                <div id="adminFeedback" class="mt-3 text-center text-sm font-bold"></div>
            </div>
        </div>
    `;
    function renderList(items) {
        const list = document.getElementById('adminList');
        list.innerHTML = items.map(it => {
            const q = it.quiz || {};
            return `
                <div class="bg-white rounded-2xl p-4 shadow-sm">
                    <div class="flex items-center gap-3">
                        <img src="https://ui-avatars.com/api/?name=${encodeURIComponent(it.name)}" class="w-10 h-10 rounded-full object-cover bg-gray-200">
                        <div>
                            <div class="font-bold text-brazil-blue">${it.name}</div>
                            <div class="text-xs text-gray-600">${it.email}</div>
                        </div>
                    </div>
                    <div class="mt-3 grid grid-cols-2 gap-2 text-xs text-gray-700">
                        <div><b>Acertos:</b> ${q.correct_count ?? '-'}</div>
                        <div><b>Pegadinhas:</b> ${q.traps_hit ?? '-'}</div>
                        <div class="col-span-2"><b>Razão:</b> ${q.reason ?? '-'}</div>
                        <div class="col-span-2"><b>Significado:</b> ${q.meaning ?? '-'}</div>
                    </div>
                    <div class="mt-3 text-right">
                        <button class="approveBtn bg-brazil-green text-white px-4 py-2 rounded-xl text-xs font-bold" data-email="${it.email}">APROVAR</button>
                    </div>
                </div>
            `;
        }).join('') || `<div class="text-center text-sm text-gray-600">Nenhum usuário pendente.</div>`;
        list.querySelectorAll('.approveBtn').forEach(btn => {
            btn.addEventListener('click', () => {
                const email = btn.getAttribute('data-email');
                const approved = JSON.parse(localStorage.getItem('approvedEmails') || '[]');
                if (!approved.includes(email)) approved.push(email);
                localStorage.setItem('approvedEmails', JSON.stringify(approved));
                const fb = document.getElementById('adminFeedback');
                if (fb) {
                    fb.textContent = `Aprovado: ${email}`;
                    fb.className = 'mt-3 text-center text-sm font-bold text-brazil-green';
                }
                const queue = JSON.parse(localStorage.getItem('pendingUsers') || '[]').filter(u => u.email !== email);
                localStorage.setItem('pendingUsers', JSON.stringify(queue));
                fetchPending();
            });
        });
    }
    function fetchPending() {
        const queue = JSON.parse(localStorage.getItem('pendingUsers') || '[]');
        renderList(queue);
    }
    fetchPending();
    refreshInterval = setInterval(fetchPending, 5000);
}
function renderInitialLoading(next) {
    if (refreshInterval) clearInterval(refreshInterval);
    document.addEventListener('click', () => requestNotificationPermission(), { once: true });
    app.innerHTML = `
        <div class="flex flex-col h-full bg-green-50 animate__animated animate__fadeIn page-transition relative overflow-hidden">
            <div class="flex-grow p-8 flex items-center justify-center text-center">
                <div class="max-w-[480px] mx-auto">
                    <div class="w-24 h-24 mx-auto rounded-full overflow-hidden animate__animated animate__pulse animate__infinite">
                        <img src="https://flagcdn.com/w320/br.png" alt="Carregando" class="w-full h-full object-cover">
                    </div>
                    <h2 class="text-2xl font-black text-brazil-blue mt-4">Carregando</h2>
                    <p class="text-gray-700 mt-2 text-sm">Preparando sua experiência.</p>
                    <div class="mt-6">
                        <div class="w-full bg-gray-200 rounded-full h-3">
                            <div id="initialBar" class="bg-brazil-green h-3 rounded-full" style="width:0%"></div>
                        </div>
                        <div id="initialText" class="text-brazil-green mt-2 text-xs font-bold">Aguarde…</div>
                    </div>
                    ${motivationTickerHtml()}
                </div>
            </div>
            <div class="p-5 text-center text-[10px] text-white/60 font-medium">
                DEUS • PÁTRIA • FAMÍLIA • LIBERDADE
            </div>
        </div>
    `;
    const bar = document.getElementById('initialBar');
    const text = document.getElementById('initialText');
    const ticker = document.getElementById('tickerText');
    let elapsed = 0;
    const duration = 47000;
    const step = 100;
    const interval = setInterval(() => {
        elapsed += step;
        const pct = Math.min(100, Math.floor((elapsed / duration) * 100));
        if (bar) bar.style.width = pct + '%';
        if (text) {
            if (pct < 25) text.textContent = 'Abrindo a comunidade…';
            else if (pct < 50) text.textContent = 'Conectando com segurança…';
            else if (pct < 75) text.textContent = 'Verificando integridade…';
            else text.textContent = 'Finalizando preparação…';
        }
        if (ticker) {
            const idx = Math.floor(elapsed / 7000) % motivationPhrases.length;
            const phrase = motivationPhrases[idx];
            ticker.textContent = phrase;
            showNotification(phrase);
        }
        if (elapsed >= duration) {
            clearInterval(interval);
            next();
        }
    }, step);
}
if (location.hash === '#admin') {
    renderAdmin();
} else {
    if (!quizState.passed) {
        renderInitialLoading(() => renderQuiz());
    } else {
        renderInitialLoading(() => renderLogin());
    }
}
