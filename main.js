// main.js - theme toggle, hamburger, scroll animations, quiz logic, contact form

/* ---------- THEME (dark/light) ---------- */
const applyTheme = (theme) => {
  if(theme === 'light') document.body.classList.add('light');
  else document.body.classList.remove('light');
  localStorage.setItem('site-theme', theme);
};
const storedTheme = localStorage.getItem('site-theme') || (window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark');
applyTheme(storedTheme);

document.querySelectorAll('[id^=themeToggle]').forEach(btn=>{
  btn.addEventListener('click', () => {
    const current = document.body.classList.contains('light') ? 'light' : 'dark';
    applyTheme(current === 'light' ? 'dark' : 'light');
  });
});

/* ---------- HAMBURGER (mobile menu) ---------- */
const hButtons = Array.from(document.querySelectorAll('[id^=hamburger]'));
hButtons.forEach(hb => {
  hb.addEventListener('click', () => {
    // find nearest nav
    const nav = hb.closest('header').querySelector('.main-nav');
    nav.classList.toggle('open');
  });
});

/* Close mobile nav when clicking outside or on link */
document.addEventListener('click', (e) => {
  if(!e.target.closest('header')) {
    document.querySelectorAll('.main-nav.open').forEach(n => n.classList.remove('open'));
  }
});
document.querySelectorAll('.main-nav a').forEach(a => a.addEventListener('click', ()=> {
  document.querySelectorAll('.main-nav.open').forEach(n => n.classList.remove('open'));
}));

/* ---------- SCROLL ANIMATIONS (intersection observer) ---------- */
const obs = new IntersectionObserver((entries) => {
  entries.forEach(ent => {
    if(ent.isIntersecting) ent.target.classList.add('visible');
  });
}, {threshold:0.12});
document.querySelectorAll('.animate-up').forEach(el => obs.observe(el));

/* ---------- QUIZ / SIMULĂRI LOGIC ---------- */
const sampleQuizzes = {
  bac_mate: [
    {q:"Care este derivata lui x^2 ?", opts:["2x","x","x^2","1"], a:0},
    {q:"Rezultatul lui 2+2*2 este:", opts:["8","6","4","2"], a:1},
    {q:"Ce reprezintă π ?", opts:["Raportul circumferinței la diametru","Număr prim","Unitate", "Area cercului"], a:0},
    {q:"Latura unui pătrat este 3, aria este:", opts:["6","9","3","12"], a:1},
    {q:"Suma unghiurilor într-un triunghi (grade):", opts:["180","360","90","270"], a:0}
  ],
  bac_info: [
    {q:"Ce complexitate are sortarea quicksort (avg)?", opts:["O(n log n)","O(n^2)","O(n)","O(log n)"], a:0},
    {q:"Ce înseamnă 'FIFO'?", opts:["First In First Out","Fast Input Fast Output","File In File Out","First In File Out"], a:0},
    {q:"Structură LIFO este:", opts:["Stivă","Coada","Graf","Heap"], a:0},
    {q:"În C++ folosești 'cout' pentru:", opts:["Afișare la ecran","Citire de la tastatură","Alocare memorie","Comentarii"], a:0},
    {q:"Complexitatea adăugării într-un vector dinamic amortizată:", opts:["O(1) amortizat","O(n)","O(log n)","O(n^2)"], a:0}
  ],
  admitere: [
    {q:"Care este complexitatea de timp a BFS?", opts:["O(V+E)","O(V^2)","O(E^2)","O(log V)"], a:0},
    {q:"Ce structură folosește Dijkstra?", opts:["Heap/priority queue","Stack","Queue","Set"], a:0},
    {q:"Programare dinamică folosește:", opts:["Subprobleme și memorare","Backtracking","Greedy","Sortare"], a:0},
    {q:"Ce este un graf complet?", opts:["Toate nodurile sunt conectate între ele","Nici un nod nu are muchii","Graf orientat","Graf ciclic"], a:0},
    {q:"Ce înseamnă 'greedy'?", opts:["Alege optim local", "Alege optim global","Backtracking","Heuristică"], a:0}
  ]
};

(function quizModule(){
  const startBtn = document.getElementById('startSim');
  if(!startBtn) return; // if page doesn't have quiz, skip
  const simTypeSel = document.getElementById('simType');
  const quizBox = document.getElementById('quizBox');
  const qIndexEl = document.getElementById('qIndex');
  const timeLeftEl = document.getElementById('timeLeft');
  const questionArea = document.getElementById('questionArea');
  const optionsArea = document.getElementById('optionsArea');
  const nextBtn = document.getElementById('nextBtn');
  const finishBtn = document.getElementById('finishBtn');
  const resultBox = document.getElementById('resultBox');

  let state = { quiz:[], idx:0, selected: null, score:0, total:0, timer:null, timePerQ:90, timeLeft:0 };

  function startQuiz(type){
    const pool = sampleQuizzes[type] || [];
    state.quiz = pool.map(q => ({...q})).slice(0,5); // take 5
    state.idx = 0; state.score = 0; state.total = state.quiz.length;
    quizBox.style.display = 'block';
    resultBox.style.display = 'none';
    finishBtn.style.display = 'none';
    nextBtn.style.display = 'inline-block';
    renderQuestion();
    startTimer(state.timePerQ);
  }

  function renderQuestion(){
    const qObj = state.quiz[state.idx];
    qIndexEl.textContent = `Întrebare ${state.idx+1} / ${state.total}`;
    questionArea.textContent = qObj.q;
    optionsArea.innerHTML = '';
    state.selected = null;
    qObj.opts.forEach((opt, i) => {
      const b = document.createElement('button');
      b.className = 'option-btn';
      b.textContent = opt;
      b.addEventListener('click', () => {
        Array.from(optionsArea.children).forEach(c=>c.classList.remove('selected'));
        b.classList.add('selected');
        state.selected = i;
      });
      optionsArea.appendChild(b);
    });

    // show finish on last
    if(state.idx === state.total-1){ nextBtn.style.display='none'; finishBtn.style.display='inline-block'; }
    else { nextBtn.style.display='inline-block'; finishBtn.style.display='none'; }
  }

  function startTimer(sec){
    clearInterval(state.timer);
    state.timeLeft = sec;
    updateTimerText();
    state.timer = setInterval(()=> {
      state.timeLeft--;
      updateTimerText();
      if(state.timeLeft <= 0){
        clearInterval(state.timer);
        // auto move forward (if selected or not)
        onNextOrFinishAuto();
      }
    },1000);
  }

  function updateTimerText(){
    const m = Math.floor(state.timeLeft/60).toString().padStart(2,'0');
    const s = (state.timeLeft%60).toString().padStart(2,'0');
    timeLeftEl.textContent = `${m}:${s}`;
  }

  function scoreCurrent(){
    const qObj = state.quiz[state.idx];
    if(state.selected === qObj.a) state.score++;
    // save per-question response in localStorage
    const saved = JSON.parse(localStorage.getItem('sim-progress') || '[]');
    saved.push({type: simTypeSel.value, q: qObj.q, selected: state.selected, correct: qObj.a});
    localStorage.setItem('sim-progress', JSON.stringify(saved));
  }

  function onNextOrFinishAuto(){
    // if user didn't select, selected = null -> treat as wrong
    scoreCurrent();
    if(state.idx < state.total -1){
      state.idx++;
      renderQuestion();
      startTimer(state.timePerQ);
    } else {
      finishQuiz();
    }
  }

  nextBtn.addEventListener('click', ()=>{
    scoreCurrent();
    state.idx++;
    renderQuestion();
    startTimer(state.timePerQ);
  });

  finishBtn.addEventListener('click', ()=>{
    scoreCurrent();
    finishQuiz();
  });

  function finishQuiz(){
    clearInterval(state.timer);
    questionArea.textContent = '';
    optionsArea.innerHTML = '';
    qIndexEl.textContent = 'Finalizat';
    resultBox.style.display = 'block';
    resultBox.innerHTML = `Scor: ${state.score} / ${state.total} <br>Procent: ${Math.round(100*state.score/state.total)}%`;
    // save summary
    const summaries = JSON.parse(localStorage.getItem('sim-summaries') || '[]');
    summaries.push({type: simTypeSel.value, score: state.score, total: state.total, date: new Date().toISOString()});
    localStorage.setItem('sim-summaries', JSON.stringify(summaries));
    // hide buttons
    nextBtn.style.display='none'; finishBtn.style.display='none';
  }

  startBtn.addEventListener('click', ()=> {
    // clear previous per-quiz progress for this run
    // start chosen quiz
    const type = simTypeSel.value;
    // reset saved per-run responses
    localStorage.setItem('sim-progress','[]');
    startQuiz(type);
  });
})();

/* ---------- CONTACT FORM (demo) ---------- */
const cform = document.getElementById('contactForm');
if(cform){
  cform.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('cname').value.trim();
    const email = document.getElementById('cemail').value.trim();
    const msg = document.getElementById('cmessage').value.trim();
    const status = document.getElementById('cfStatus');
    if(!name || !email || !msg){ status.textContent = 'Completează toate câmpurile.'; return; }
    // demo: save messages in localStorage
    const messages = JSON.parse(localStorage.getItem('contact-messages')||'[]');
    messages.push({name, email, msg, date: new Date().toISOString()});
    localStorage.setItem('contact-messages', JSON.stringify(messages));
    status.textContent = 'Mesaj trimis! Mulțumim.';
    cform.reset();
    setTimeout(()=> status.textContent='', 4000);
  });
}
