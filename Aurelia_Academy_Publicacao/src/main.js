import { db, authReturn, confirmationUrl } from './supabase.js';
import { consultar, enviar } from './api.js';
import './style.css';
import { mediaAcademica, resultadoAcademico, perfilMagico } from './boletim.js';
const app = document.querySelector('#app');
const esc = (v='') => String(v ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const seedCourses = [
 ['Botânica Encantada','Natureza','Aprenda os segredos das plantas mágicas, das flores lunares e das florestas vivas.'],
 ['Domínio Elemental','Elementos','Explore a força da água, do vento, da terra e do fogo, respeitando o equilíbrio dos reinos.'],
 ['Magia Astral','Cosmos','Estude as constelações, os ciclos da lua e a energia do céu noturno.'],
 ['Alquimia e Poções','Alquimia','Prepare elixires, combine essências e compreenda ingredientes mágicos.'],
 ['Encantamentos Antigos','Feitiços','Conheça símbolos e feitiços preservados nos livros antigos.'],
 ['Guardiãs dos Reinos','Proteção','Proteja portais, criaturas encantadas e lugares especiais.']
].map(([nome,area,descricao],i)=>({id:i+1,nome,area,descricao}));
const campus = [['','Jardim de Verdelume','Estufas de flores lunares, ervas mágicas e aulas de botânica.'],['','Observatório de Astralis','Uma torre aberta ao céu para estudar constelações e magia lunar.'],['','Biblioteca das Asas','Grimórios antigos, mapas dos reinos e espaços de estudo silencioso.'],['','Laboratório de Elixires','Bancadas de alquimia e experimentos com ingredientes encantados.'],['','Residências de Lúmen','Alojamentos acolhedores para estudantes de todos os reinos.'],['','Salão das Guardiãs','Espaço de cerimônias e celebrações da academia.']];

// Opções oficiais da academia. O PHP também confere essas listas.
const opcoesCadastro = {
  "especie": [
    "Fada alquimista",
    "Fada da aurora",
    "Fada das flores",
    "Fada do fogo",
    "Fada do vento",
    "Fada elemental",
    "Fada estelar",
    "Fada guardiã",
    "Fada lunar",
    "Fada silvestre"
  ],
  "reino": [
    "Bosque de Verdelume",
    "Ilhas Celestes",
    "Montes de Cindral",
    "Reino das Brumas",
    "Reino de Astralis",
    "Reino de Lúmen",
    "Vale de Aurelia"
  ],
  "afinidade": [
    "Água",
    "Constelações",
    "Elixires",
    "Escudos mágicos",
    "Essências",
    "Fogo",
    "Luz",
    "Luz das estrelas",
    "Plantas",
    "Proteção de portais",
    "Raízes antigas",
    "Runas antigas",
    "Terra",
    "Vento"
  ],
  "area": [
    "Alquimia",
    "Cosmos",
    "Elementos",
    "Feitiços",
    "Natureza",
    "Proteção"
  ]
};
const modules = {
 fadas:{title:'Registro de Fadas',singular:'fada',subtitle:'Acompanhe a jornada acadêmica de cada estudante.',icon:'',fields:[['nome','Nome',100],['especie','Espécie','opcao'],['reino','Reino de origem','opcao'],['afinidade','Afinidade mágica','opcao'],['curso_id','Formação','curso'],['status','Situação','status'],['nota1','Nota da avaliação 1','nota'],['nota2','Nota da avaliação 2','nota'],['aulas','Total de aulas','inteiro'],['faltas','Faltas','inteiro'],['user_id','Código da conta da estudante (opcional)','uuid']],cols:[['nome','Nome'],['especie','Espécie'],['reino','Reino'],['afinidade','Afinidade'],['cursos','Formação'],['status','Situação']],filter:'curso_id'},
 cursos:{title:'Cursos Mágicos',singular:'curso',subtitle:'Organize os caminhos de aprendizado da academia.',icon:'',fields:[['nome','Nome',100],['area','Área da magia','opcao'],['descricao','Descrição','textarea']],cols:[['nome','Nome'],['area','Área'],['descricao','Descrição']],filter:'area'},
 mentoras:{title:'Conselho de Mentoras',singular:'mentora',subtitle:'Gerencie as professoras e suas especialidades.',icon:'',fields:[['nome','Nome',100],['especialidade','Especialidade',80],['reino','Reino de origem','opcao'],['curso_id','Formação','curso']],cols:[['nome','Nome'],['especialidade','Especialidade'],['reino','Reino'],['cursos','Formação']],filter:'curso_id'}
};
const states=Object.fromEntries(Object.keys(modules).map(k=>[k,{search:'',filter:'',sort:'nome:asc',page:1}]));
let user=null, admin=false, authError='', authInfo='', revision=0, flash='', lastRoute='';
let resendEmail = '', resendAfter = 0;
try { resendAfter = Number(sessionStorage.getItem('aurelia-resend-after')) || 0; } catch {}
const route=()=>location.hash.slice(1)||'inicio';
const go=(r)=>{if(route()!==r) history.pushState(null,'','#'+r)};
const err=(e)=>e?.status===429||['over_email_send_rate_limit','over_request_rate_limit','over_sms_send_rate_limit'].includes(e?.code)?'Limite de solicitações atingido. Aguarde antes de reenviar. Se o limite por hora foi atingido, tente mais tarde.':e?.code==='otp_expired'?'O link de confirmação expirou. Solicite um novo e-mail.':e?.code==='email_not_confirmed'?'Confirme seu endereço de e-mail antes de entrar.':e?.code==='invalid_credentials'?'E-mail ou senha incorretos.':e?.code==='signup_disabled'?'O cadastro está temporariamente indisponível.':e?.code==='23503'?'O registro está vinculado a outro cadastro ou o código da conta não existe. Confira os dados.':e?.code==='23505'?'Já existe um curso com esse nome ou uma matrícula vinculada a essa conta.':e?.code==='23514'?'Confira os limites dos campos: notas de 0 a 10, faltas até o total de aulas e textos válidos.':e?.code==='22P02'?'Formato de dado inválido. Confira os campos.':e?.code==='42501'?'Acesso não autorizado. Verifique a permissão de administrador.':e?.message||'Não foi possível concluir a operação.';
const check=(r)=>{if(r.error)throw r.error;return r.data};
const heading=(tag,title,desc)=>`<section class="page-heading"><span class="eyebrow">${tag}</span><h1>${title}</h1><p>${desc}</p></section>`;
const link=(r,t,cls='')=>`<a class="${cls}" href="#${r}">${t}</a>`;
function layout(content){const r=route(); const nav=[['inicio','Início'],['academia','A Academia'],['formacoes','Formações'],['campus','Campus'],['conselho','Mentoras']];return `<header class="header"><div class="wrap nav"><a class="brand" href="#inicio"><img src="/img/emblema.svg" alt=""><span>AURELIA <small>ACADEMY</small></span></a><nav aria-label="Navegação principal">${nav.map(([p,t])=>`<a ${r===p?'aria-current="page"':''} href="#${p}">${t}</a>`).join('')}</nav><div class="nav-account">${user?link('portal',admin?'Secretaria':'Minha conta','button small'):link('portal','Entrar','text-link')+link('portal/cadastro','Criar conta','button small')}</div></div></header><main class="wrap">${content}</main><footer><div class="wrap footer-inner"><img src="/img/emblema.svg" alt=""><div><strong>Aurelia Academy</strong><p>Onde a magia encontra seu destino.</p></div><div class="footer-meta"><small>Universidade fictícia</small><button type="button" class="motion-toggle" id="motion-toggle">Pausar efeitos</button></div></div></footer>`}
function notice(msg,kind='error'){return `<div class="notice ${kind}" role="status">${esc(msg)}</div>`}
function crest(area){const a=String(area||'').toLowerCase();let path;
if(a.includes('natureza'))path='<path d="M24 39V13M24 27C10 29 8 18 8 12c11 0 17 6 16 15Zm0-6C25 10 34 7 40 8c-1 10-6 15-16 13Zm0 13c7-9 14-9 17-8-2 8-8 12-17 8Z"/>';
else if(a.includes('element'))path='<path d="M24 6 42 37H6L24 6ZM24 42 6 11h36L24 42ZM12 24h24"/>';
else if(a.includes('cosmo')||a.includes('astral'))path='<path d="M32 7a17 17 0 1 0 9 26A17 17 0 0 1 32 7ZM35 10v12m-6-6h12M14 9v6m-3-3h6"/>';
else if(a.includes('alquim'))path='<path d="M18 7h12m-10 0v14L9 36q-2 5 4 5h22q6 0 4-5L28 21V7M15 29h18M21 34h1m6 3h1"/>';
else if(a.includes('feiti')||a.includes('encant'))path='<path d="M24 12C16 7 9 8 5 10v27c8-3 14-2 19 3 5-5 11-6 19-3V10c-4-2-11-3-19 2v28M10 17l8 2m-8 5 8 2m12-7 8-2m-8 9 8-2"/>';
else path='<path d="M24 5 41 12v14c0 9-9 14-17 18C16 40 7 35 7 26V12L24 5ZM24 12v22M15 23h18"/>';
return `<svg class="course-crest" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>`}
function fireflies(){return `<div class="fireflies" aria-hidden="true">${Array.from({length:16},(_,i)=>`<i style="--x:${(i*37+11)%96}%;--y:${(i*23+9)%88}%;--delay:${-(i*1.3)}s;--time:${6+i%5}s;--drift:${i%2?22:-18}px;--size:${i%4===0?3:2}px"></i>`).join('')}</div>`}
function moonSeal(){return `<svg class="moon-seal" viewBox="0 0 180 180" fill="none" aria-hidden="true"><circle cx="90" cy="90" r="82" stroke="currentColor" stroke-width=".65" stroke-dasharray="1 5"/><circle cx="90" cy="90" r="72" stroke="currentColor" stroke-width=".5"/><ellipse cx="90" cy="90" rx="80" ry="32" transform="rotate(-38 90 90)" stroke="currentColor" stroke-width=".7"/><path d="M90 3v16m0 142v16M3 90h16m142 0h16M90 55v70M55 90h70" stroke="currentColor" stroke-width=".7"/><path d="M90 58Q96 84 122 90Q96 96 90 122Q84 96 58 90Q84 84 90 58Z" stroke="currentColor" stroke-width="1"/></svg>`}
function courseCards(data){return `<div class="cards">${data.map((c,i)=>`<article class="card"><div class="course-mark">${crest(c.area)}<span>${esc(c.area)}</span></div><h3>${esc(c.nome)}</h3><p>${esc(c.descricao)}</p></article>`).join('')||'<p>Nenhuma formação cadastrada.</p>'}</div>`}
async function catalog(){return db?await consultar('catalogo'):seedCourses}
const previewNotice=()=>!db?notice('Prévia visual com dados de exemplo. Configure o Supabase para habilitar os registros online.','info'):'';
async function publicPage(r){
 if(r==='inicio'){let data=seedCourses;let warning=previewNotice();if(db){try{data=await catalog()}catch(e){warning=notice(err(e));data=[]}}return `<section class="hero enchanted-hero"><div class="hero-art" aria-hidden="true"><img class="university-night" src="/img/universidade-noite.webp" alt=""><div class="moon-halo"></div><div class="mist"></div>${moonSeal()}<img class="fairy" src="/img/fada-voo.svg" alt="">${fireflies()}</div><div class="hero-copy"><span class="eyebrow">Vale das Estrelas</span><h1>Aurelia<br><em>Academy</em></h1><div class="hero-rule"></div><p class="motto">Onde a magia encontra seu destino.</p><p>Fundada pela guardiã Aurelia, a academia reúne fadas dos sete reinos para estudar os elementos, as plantas, os astros e os antigos encantamentos.</p><div class="actions">${link('formacoes','Conhecer as formações','button')}${link('academia','História da academia','text-link')}</div></div><div class="hero-caption">A universidade ao anoitecer</div></section>${warning}<section class="section study-section"><div class="section-head"><div><h2>Formações</h2><p>Seis caminhos para o estudo das artes mágicas.</p></div>${link('formacoes','Ver todas as formações','text-link')}</div>${courseCards(data.slice(0,3))}</section><section class="vale-section"><div class="vale-illustration fairy-grove"><img src="/img/fada-bosque.svg" alt="" aria-hidden="true">${moonSeal()}${fireflies()}</div><div class="vale-copy"><span class="eyebrow">O Vale das Estrelas</span><h2>Para além das salas de aula</h2><p>O Observatório de Astralis abre suas cúpulas ao anoitecer. Nas estufas de Verdelume, as flores lunares são cultivadas para as aulas de botânica. Os grimórios mais antigos permanecem guardados na Biblioteca das Asas.</p><div class="vale-links">${link('campus','Explorar o campus','text-link')}${link('conselho','Conhecer as mentoras','text-link')}</div></div></section>`}
 if(r==='academia')return heading('A LENDA DE AURELIA','História de <em>Aurelia</em>','A fundação da academia no Vale das Estrelas e seus princípios.')+`<section class="story founder-story"><figure class="founder-portrait"><div class="founder-frame">${moonSeal()}<img class="founder-image" src="/img/aurelia.webp" alt="Ilustração de Aurelia, a guardiã fundadora, com asas douradas" onerror="this.hidden=true"><div class="founder-fallback"><img src="/img/emblema.svg" alt="Brasão da academia"></div>${fireflies()}</div><figcaption><strong>Aurelia</strong><span>Guardiã do Vale das Estrelas · Fundadora</span><small>Retrato da fundadora · Acervo fictício da academia</small></figcaption></figure><div class="founder-copy"><span class="eyebrow">A fundadora</span><h2>A guardiã que reuniu os sete reinos</h2><p>Há muitos séculos, os reinos viviam separados e a magia começou a perder sua força. Aurelia, guardiã do Vale das Estrelas, reuniu fadas de diferentes origens para compartilhar seus conhecimentos.</p><p>Ela fundou a Aurelia Academy em um vale protegido pelas estrelas, onde as estudantes pudessem desenvolver seus dons e aprender a utilizar a magia com responsabilidade.</p><p>A academia oferece seis formações, orientadas por mentoras dos sete reinos, e possui instalações dedicadas ao estudo dos astros, das plantas, dos elementos e dos antigos encantamentos.</p></div></section><section class="section"><h2>Nossos princípios</h2><div class="cards">${[['01','Missão','Ensinar cada fada a compreender seus dons e utilizá-los com responsabilidade, curiosidade e respeito pela natureza.'],['02','Visão','Manter os reinos unidos pelo conhecimento e preservar a magia para as próximas gerações.'],['03','Valores','Coragem, amizade, equilíbrio, criatividade, diversidade e cuidado.']].map(([i,t,d])=>`<article class="card"><span class="eyebrow">${i}</span><h3>${t}</h3><p>${d}</p></article>`).join('')}</div></section>`;
 if(r==='campus')return heading('ALÉM DOS PORTÕES DE AURELIA','O <em>campus</em>','Instalações de ensino, pesquisa e moradia no Vale das Estrelas.')+`<section class="story"><img src="/img/universidade-noite.webp" alt="Edifício da academia no Vale das Estrelas"><div><span class="eyebrow">O VALE DAS ESTRELAS</span><h2>Um lar para todos os reinos.</h2><p>Entre torres iluminadas e jardins encantados, a academia acolhe fadas com diferentes talentos e origens.</p><button type="button" class="secret-star" id="secret-star" aria-label="Investigar a pequena estrela do observatório" title="Uma estrela fora do lugar"><svg viewBox="0 0 32 32" width="22" height="22" fill="none" stroke="currentColor"><path d="M16 2Q18 14 30 16Q18 18 16 30Q14 18 2 16Q14 14 16 2Z"/></svg></button></div></section><dialog id="secret-dialog" class="secret-dialog"><span class="eyebrow">ARQUIVO SECRETO · ASTRALIS</span><h2>A constelação perdida</h2><p>Uma página do diário de Aurelia foi encontrada entre os mapas celestes. Nela, a fundadora registrou: “A sétima estrela não se encontra no céu, mas na coragem de quem a procura.”</p><p class="secret-note">Você encontrou um fragmento da lenda do Vale.</p><button type="button" id="close-secret" class="button">Guardar o segredo</button></dialog><div class="cards section">${campus.map(([i,t,d])=>`<article class="card"><div class="sigil" aria-hidden="true"></div><h3>${t}</h3><p>${d}</p></article>`).join('')}</div>`;
 if(r==='formacoes')return heading('CAMINHOS DE MAGIA','Formações <em>acadêmicas</em>','Cursos e áreas de estudo das artes mágicas.')+previewNotice()+courseCards(await catalog());
 if(r==='conselho'){const data=db?await consultar('conselho'):[];return heading('CONSELHO DE MENTORAS','Conselho de <em>Mentoras</em>','Professoras, especialidades e reinos de origem.')+previewNotice()+`<div class="cards">${data.map((m,i)=>`<article class="card"><div class="course-mark">${crest(m.cursos?.nome)}</div><span class="eyebrow">${esc(m.cursos?.nome)}</span><h3>${esc(m.nome)}</h3><p>${esc(m.especialidade)}</p><small>${esc(m.reino)}</small></article>`).join('')||'<p>As mentoras serão exibidas quando o banco estiver configurado.</p>'}</div>`}
 return heading('AURELIA','Página não encontrada','Retorne à página inicial.')+link('inicio','Voltar','button');
}
function authFrame(content){return `<section class="auth-frame"><aside class="auth-illustration"><div class="eyebrow">VALE DAS ESTRELAS · AURELIA</div><img src="/img/universidade-noite.webp" alt="Universidade sob a luz da lua"><h2>Aurelia Academy</h2><p>Secretaria do Vale das Estrelas</p></aside><div class="login">${content}</div></section>`}
function login(){return authFrame(`<span class="eyebrow">PORTAL ACADÊMICO</span><h1>Entrar</h1><p>Use seu e-mail e sua senha para acessar sua conta.</p>${!db?notice('Configure o Supabase para habilitar o acesso.'):''}${authInfo?notice(authInfo,'info'):''}${authError?notice(authError):''}<form id="login"><label>E-mail<input type="email" name="email" autocomplete="username" placeholder="Seu e-mail" required></label><label>Senha<input type="password" name="password" autocomplete="current-password" required></label><button class="button" ${db?'':'disabled'}>Entrar</button></form><p class="auth-switch">Ainda não tem conta? ${link('portal/cadastro','Criar conta','text-link')}</p><p class="auth-switch">Não recebeu ou expirou a confirmação? ${link('portal/confirmacao','Reenviar e-mail','text-link')}</p>${link('inicio','Voltar à universidade','text-link')}`)}
function signup(){return authFrame(`<span class="eyebrow">REGISTRO DE NOVOS MEMBROS</span><h1>Criar conta</h1><p>Cadastre-se para conhecer as formações da academia e acessar seu espaço pessoal. O cadastro não equivale a uma matrícula.</p>${!db?notice('Configure o Supabase para habilitar o cadastro.'):''}<div id="signup-feedback">${authError?notice(authError):''}</div><form id="signup"><label>Nome completo<input name="nome" autocomplete="name" minlength="2" maxlength="100" required><small>Use letras e espaços entre palavras.</small></label><label>E-mail<input name="email" type="email" autocomplete="email" required></label><label>Senha<input type="password" name="password" minlength="8" autocomplete="new-password" required><small>Use pelo menos 8 caracteres.</small></label><label>Confirmar senha<input type="password" name="confirm" minlength="8" autocomplete="new-password" required></label><button class="button" ${db?'':'disabled'}>Criar minha conta</button></form><p class="auth-switch">Já tem conta? ${link('portal','Entrar','text-link')}</p><p class="auth-switch">Já solicitou a confirmação? ${link('portal/confirmacao','Reenviar e-mail','text-link')}</p>`)}
function confirmationPage() {
  return authFrame(`<span class="eyebrow">CONFIRMAÇÃO DE E-MAIL</span><h1>Confirme sua conta</h1><p>Abra o e-mail de confirmação da Aurelia. Se o link expirou ou não chegou, solicite um novo.</p><div id="resend-feedback">${authInfo?notice(authInfo,'info'):''}${authError?notice(authError):''}</div><form id="resend"><label>E-mail<input name="email" type="email" autocomplete="email" value="${esc(resendEmail)}" required></label><button class="button" ${db?'':'disabled'}>Reenviar confirmação</button><small id="resend-wait" aria-live="polite"></small></form><p>Verifique também sua caixa de spam. O serviço de e-mail pode limitar a quantidade de envios.</p>${link('portal','Voltar ao login','text-link')}`);
}
function bindResend() {
  const form = document.querySelector('#resend');
  if (!form || !db) return;
  const button = form.querySelector('button');
  const wait = document.querySelector('#resend-wait');
  const feedback = document.querySelector('#resend-feedback');
  let enviando = false;
  function atualizar() {
    const segundos = Math.max(0, Math.ceil((resendAfter - Date.now()) / 1000));
    button.disabled = enviando || segundos > 0;
    wait.textContent = segundos > 0 ? 'Aguarde ' + segundos + ' s para tentar novamente.' : '';
  }
  atualizar();
  const timer = setInterval(() => {
    if (!form.isConnected || resendAfter <= Date.now()) clearInterval(timer);
    atualizar();
  }, 1000);
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (enviando || Date.now() < resendAfter) return;
    enviando = true;
    atualizar();
    resendEmail = String(new FormData(form).get('email')).trim();
    try {
      const resultado = await db.auth.resend({ type: 'signup', email: resendEmail, options: { emailRedirectTo: confirmationUrl() } });
      if (resultado.error) throw resultado.error;
      feedback.innerHTML = notice('Se houver um cadastro pendente para este e-mail, uma nova confirmação será enviada. Confira sua caixa de entrada.', 'info');
    } catch (error) {
      feedback.innerHTML = notice(err(error));
    } finally {
      enviando = false;
      resendAfter = Date.now() + 60000;
      try { sessionStorage.setItem('aurelia-resend-after', String(resendAfter)); } catch {}
      if (form.isConnected) {
        atualizar();
        const novoTimer = setInterval(() => {
          atualizar();
          if (!form.isConnected || resendAfter <= Date.now()) clearInterval(novoTimer);
        }, 1000);
      }
    }
  });
}
const grade=v=>v==null?'Não lançada':Number(v).toLocaleString('pt-BR',{minimumFractionDigits:1,maximumFractionDigits:2});
function studentReport(row,preview=false) {
  const media=mediaAcademica(row.nota1,row.nota2);
  const frequency=row.aulas>0?100*(row.aulas-row.faltas)/row.aulas:null;
  const resultado=resultadoAcademico(media,frequency,row.status);
  const {perfil,trilha}=perfilMagico(row.afinidade,row.cursos?.nome);
  return `<section class="student-report">
    <div class="section-head"><div><span class="eyebrow">${preview?'PRÉVIA ADMINISTRATIVA':'PORTAL DA ESTUDANTE'}</span><h1>${esc(row.nome)}</h1><p>Matrícula AU-${String(row.id).padStart(4,'0')} · ${esc(row.cursos?.nome)}</p></div>${preview?link('portal/fadas','Voltar ao registro de fadas','button secondary'):'<button class="button secondary" id="logout">Sair</button>'}</div>
    ${preview?notice('Visualização para a apresentação. A estudante verá somente a própria matrícula.','info'):''}
    <div class="stats student-stats"><article class="card stat"><small>Situação da matrícula</small><strong class="student-status">${esc(row.status)}</strong></article><article class="card stat"><small>Média</small><strong>${media===null?'—':grade(media)}</strong></article><article class="card stat"><small>Faltas</small><strong>${row.faltas}</strong><small>de ${row.aulas} aulas</small></article><article class="card stat"><small>Frequência</small><strong>${frequency===null?'—':frequency.toLocaleString('pt-BR',{maximumFractionDigits:2})+'%'}</strong></article></div>
    <article class="card academic-result result-${resultado.classe}"><div><span class="eyebrow">RESULTADO ACADÊMICO · ATUAL</span><h2>${resultado.titulo}</h2><p>${resultado.mensagem}</p></div><div class="result-criteria"><strong>Critérios da academia</strong><small>Média ≥ 7,0: aprovada · 5,0 a 6,99: exame · abaixo de 5,0: reprovada. Frequência mínima: 75%.</small></div></article>
    <div class="dashboard-grid student-grid">
      <article class="card"><h3>Desempenho acadêmico</h3><div class="grade-bars">${[['Avaliação 1',row.nota1],['Avaliação 2',row.nota2]].map(([label,nota])=>`<div class="bar-row"><span>${label}</span><strong>${grade(nota)}</strong><div class="track" aria-label="${label}"><div style="width:${nota==null?0:Number(nota)*10}%"></div></div></div>`).join('')}</div><table><thead><tr><th>Avaliação</th><th>Nota</th></tr></thead><tbody><tr><td>Avaliação 1</td><td>${grade(row.nota1)}</td></tr><tr><td>Avaliação 2</td><td>${grade(row.nota2)}</td></tr><tr><td>Média aritmética</td><td>${media===null?'Aguardando as duas notas':grade(media)}</td></tr></tbody></table><p class="report-hint">Notas de 0 a 10. O resultado é atualizado conforme os lançamentos da secretaria.</p></article>
      <article class="card"><h3>Registro acadêmico</h3><dl class="student-details"><dt>Formação</dt><dd>${esc(row.cursos?.nome)}</dd><dt>Espécie</dt><dd>${esc(row.especie)}</dd><dt>Reino</dt><dd>${esc(row.reino)}</dd><dt>Afinidade mágica</dt><dd>${esc(row.afinidade)}</dd><dt>Total de aulas</dt><dd>${row.aulas}</dd><dt>Aulas assistidas</dt><dd>${row.aulas-row.faltas}</dd></dl>${frequency===null?'<p>Frequência ainda não lançada.</p>':`<div class="track" aria-label="Frequência"><div style="width:${frequency}%"></div></div>`}</article>
      <article class="card magic-profile"><div class="magic-heading"><img src="/img/emblema.svg" alt=""><div><span class="eyebrow">GRIMÓRIO PESSOAL</span><h3>Perfil mágico</h3><p>${esc(row.especie)} · ${esc(row.reino)}</p></div></div><div class="magic-grid"><div class="magic-affinity"><small>Dom natural · ${esc(row.afinidade)}</small><h3>${perfil?esc(perfil[0]):esc(row.afinidade)}</h3><p>${perfil?esc(perfil[1]):'Afinidade registrada pela secretaria. As técnicas específicas desta afinidade ainda não foram definidas no guia mágico.'}</p>${perfil?`<h4>Técnicas para explorar</h4><div class="spell-list"><div><strong>${esc(perfil[2])}</strong><p>${esc(perfil[3])}</p></div><div><strong>${esc(perfil[4])}</strong><p>${esc(perfil[5])}</p></div></div>`:''}</div><div class="magic-training"><small>Trilha de formação</small><h3>${esc(row.cursos?.nome)}</h3><p>${esc(row.cursos?.descricao||'Consulte o catálogo da academia para conhecer esta formação.')}</p>${trilha.length?`<h4>Áreas de estudo</h4><div class="magic-topics">${trilha.map(t=>`<span>${esc(t)}</span>`).join('')}</div>`:''}</div></div><p class="report-hint">Guia de estudos baseado na afinidade e na formação cadastradas. As técnicas são sugestões temáticas, não habilidades já certificadas.</p></article>
    </div></section>`;
}
async function memberPage(){const inicial=portalInicial;portalInicial=null;const row=inicial&&!inicial.admin?inicial.boletim:await consultar('meu_boletim');if(row)return studentReport(row);const name=typeof user?.user_metadata?.nome==='string'?user.user_metadata.nome.trim().slice(0,100):'';return `<section class="member-page"><div class="section-head"><div><span class="eyebrow">PORTAL DA ESTUDANTE</span><h1>Olá${name?', '+esc(name):''}.</h1><p>Sua conta está criada. A matrícula precisa ser vinculada pela secretaria.</p></div><button class="button secondary" id="logout">Sair</button></div><div class="member-grid"><article class="card"><h3>Minha matrícula</h3><p>Aguardando vínculo acadêmico. Envie o código abaixo à secretaria para que ela associe sua conta ao cadastro de estudante.</p><label>Código da conta<input readonly value="${esc(user.id)}" id="account-code"></label><button type="button" class="button secondary small" id="copy-account">Copiar código</button><small id="copy-feedback" role="status"></small></article><article class="card"><h3>Formações</h3><p>Consulte as áreas de estudo da academia.</p>${link('formacoes','Ver formações','button')}</article><article class="card"><h3>Vida acadêmica</h3><p>Conheça o campus enquanto aguarda a matrícula.</p>${link('campus','Conhecer o campus','text-link')}</article></div>${authError?notice(authError):''}</section>`}
async function previewStudent(id){if(!Number.isSafeInteger(id)||id<1)throw new Error('Matrícula inválida.');const row=await consultar('boletim',{id});return studentReport(row,true)}
function portalShell(content){return `<section class="portal"><aside class="sidebar"><div class="side-brand"><img src="/img/emblema.svg" alt=""><div><strong>Portal Aurelia</strong><small>Secretaria acadêmica</small></div></div><nav aria-label="Menu acadêmico">${[['portal','Visão geral'],...Object.entries(modules).map(([k,v])=>['portal/'+k,v.icon+' '+v.title])].map(([p,t])=>`<a href="#${p}" ${route()===p?'aria-current="page"':''}>${t}</a>`).join('')}</nav><div class="account"><small>Administração</small><span>${esc(user?.email)}</span><button id="logout" class="button secondary small">Sair</button></div></aside><div class="portal-main">${flash?notice(flash,'success'):''}${content}</div></section>`}
// Contagens simples, reaproveitando os registros já carregados pelo PHP.
function contarPor(registros,campo,opcoes) {
  return opcoes.map(nome=>({nome,total:registros.filter(r=>r[campo]===nome).length}));
}
function graficoBarras(dados) {
  const maior=Math.max(1,...dados.map(d=>d.total));
  return dados.map(d=>`<div class="bar-row"><span>${esc(d.nome)}</span><strong>${d.total}</strong><div class="track"><div style="width:${100*d.total/maior}%"></div></div></div>`).join('')||'<p>Sem dados.</p>';
}
function graficoRosca(dados,total) {
  const cores=['#a9d6bd','#e1c18c','#b49ad9'];let inicio=0;
  const partes=dados.map((d,i)=>{const fim=inicio+(total?100*d.total/total:0);const parte=`${cores[i]} ${inicio}% ${fim}%`;inicio=fim;return parte;});
  return `<div class="donut-layout"><div class="donut" style="background:${total?'conic-gradient('+partes.join(',')+')':'#303047'}" aria-hidden="true"><div><strong>${total}</strong><small>matrículas</small></div></div><div class="chart-legend">${dados.map((d,i)=>`<div><span class="chart-dot" style="background:${cores[i]}"></span><span>${esc(d.nome)}</span><strong>${d.total}</strong></div>`).join('')}</div></div>`;
}
function graficoColunas(dados) {
  const maior=Math.max(1,...dados.map(d=>d.total));
  return `<div class="column-chart">${dados.map((d,i)=>`<div class="column-item"><strong>${d.total}</strong><div class="column-space"><div class="column-fill" style="height:${100*d.total/maior}%"></div></div><small>${i+1}</small></div>`).join('')}</div><div class="realm-key">${dados.map((d,i)=>`<span>${i+1} · ${esc(d.nome)}</span>`).join('')}</div>`;
}
async function dashboard(){
  const inicial=portalInicial;portalInicial=null;
  const {fadas:fs,cursos:cs,mentoras:ms}=inicial?.admin?inicial.dashboard:await consultar('dashboard');
  const total=fs.length;
  const cursos=cs.map(c=>({nome:c.nome,total:fs.filter(f=>String(f.curso_id)===String(c.id)).length}));
  const reinos=contarPor(fs,'reino',opcoesCadastro.reino);
  const situacoes=contarPor(fs,'status',['Matriculada','Trancada','Concluída']);
  const resultados=fs.map(f=>resultadoAcademico(mediaAcademica(f.nota1,f.nota2),f.aulas>0?100*(f.aulas-f.faltas)/f.aulas:null,f.status).titulo);
  const desempenho=['Aprovada','Em exame','Reprovada','Aguardando avaliações','Não avaliada'].map(nome=>({nome,total:resultados.filter(r=>r===nome).length}));
  const afinidades=contarPor(fs,'afinidade',opcoesCadastro.afinidade).sort((a,b)=>b.total-a.total).slice(0,5);
  const especies=contarPor(fs,'especie',opcoesCadastro.especie).sort((a,b)=>b.total-a.total).slice(0,5);
  const cores=['#a9d6bd','#e1c18c','#e7a0af','#b49ad9','#68758f'];
  return `<section class="overview"><span class="eyebrow">SECRETARIA ACADÊMICA</span><h1>Visão geral</h1><p>Um panorama da comunidade mágica de Aurelia.</p><div class="stats">${[[total,'Estudantes'],[cs.length,'Formações'],[ms.length,'Mentoras'],[new Set(fs.map(f=>f.reino)).size,'Reinos']].map(([n,t])=>`<article class="card stat"><strong>${n}</strong><small>${t}</small></article>`).join('')}</div>
  <div class="dashboard-grid overview-grid"><article class="card"><h3>Estudantes por formação</h3><p class="chart-subtitle">Quantidade em cada curso</p>${graficoBarras(cursos)}</article>
  <article class="card"><h3>Situação das matrículas</h3><p class="chart-subtitle">Distribuição dos registros acadêmicos</p>${graficoRosca(situacoes,total)}</article>
  <article class="card"><h3>Estudantes por reino</h3><p class="chart-subtitle">Origem da comunidade mágica</p>${graficoColunas(reinos)}</article>
  <article class="card"><h3>Resultado acadêmico atual</h3><p class="chart-subtitle">Mesmos critérios do boletim individual</p><div class="stacked-chart" aria-hidden="true">${desempenho.map((d,i)=>`<div style="width:${total?100*d.total/total:0}%;background:${cores[i]}"></div>`).join('')}</div><div class="chart-legend">${desempenho.map((d,i)=>`<div><span class="chart-dot" style="background:${cores[i]}"></span><span>${d.nome}</span><strong>${d.total}</strong></div>`).join('')}</div></article>
  <article class="card"><h3>Afinidades mais frequentes</h3><p class="chart-subtitle">Cinco magias mais registradas</p>${graficoBarras(afinidades)}</article>
  <article class="card"><h3>Tipos de fada mais frequentes</h3><p class="chart-subtitle">Cinco espécies mais registradas</p>${graficoBarras(especies)}</article>
  <article class="card overview-quick"><h3>Acesso rápido</h3><div>${Object.entries(modules).map(([k,v])=>link('portal/'+k,v.title+' →','quick')).join('')}</div></article></div></section>`;
}
let cursosDaLista = [];
let portalInicial = null;
async function listPage(k){const m=modules[k],s=states[k];const {rows,count,courses,areas}=await consultar('listar',{tabela:k,...s});cursosDaLista=courses;const pages=Math.max(1,Math.ceil(count/6));if(s.page>pages){s.page=pages;return listPage(k)}const options=(k==='cursos'?areas.map(a=>[a,a]):courses.map(c=>[c.id,c.nome]));return `<div class="section-head"><div><span class="eyebrow">GESTÃO ACADÊMICA</span><h1>${m.title}</h1><p>${m.subtitle}</p></div><button class="button" id="new-record">+ Novo cadastro</button></div><form id="filters" class="filters"><label>Pesquisar por nome<input name="search" maxlength="100" value="${esc(s.search)}" placeholder="Digite um nome"></label><label>${k==='cursos'?'Área':'Formação'}<select name="filter"><option value="">Todas</option>${options.map(([v,t])=>`<option value="${esc(v)}" ${String(v)===s.filter?'selected':''}>${esc(t)}</option>`).join('')}</select></label><label>Ordenar<select name="sort">${[['nome:asc','Nome A–Z'],['nome:desc','Nome Z–A'],['criado_em:desc','Mais recentes']].map(([v,t])=>`<option value="${v}" ${s.sort===v?'selected':''}>${t}</option>`).join('')}</select></label><button class="button secondary">Buscar</button></form><div class="table-wrap"><table><thead><tr>${m.cols.map(([,t])=>`<th>${t}</th>`).join('')}<th>Ações</th></tr></thead><tbody>${rows.map(row=>`<tr>${m.cols.map(([c])=>`<td>${esc(c==='cursos'?row.cursos?.nome:row[c])}</td>`).join('')}<td><div class="row-actions">${k==='fadas'?link('portal/estudante/'+row.id,'Boletim','mini'):''}<button class="mini" data-edit="${row.id}">Editar</button><button class="mini danger" data-delete="${row.id}" data-name="${esc(row.nome)}">Excluir</button></div></td></tr>`).join('')||`<tr><td colspan="${m.cols.length+1}">Nenhum registro encontrado.</td></tr>`}</tbody></table></div><div class="pagination"><span>${count} registro(s) · Página ${s.page} de ${pages}</span><div><button class="mini" data-page="${s.page-1}" ${s.page<=1?'disabled':''}>← Anterior</button> <button class="mini" data-page="${s.page+1}" ${s.page>=pages?'disabled':''}>Próxima →</button></div></div><dialog id="record-dialog"></dialog>`}
// Letras (inclusive acentos) e espaços entre palavras.
function nomeValido(valor) {
  return /^\p{L}+(?: +\p{L}+)*$/u.test(valor);
}
function normalizarNome(valor) {
  return valor.trim().replace(/ +/g,' ');
}

function fieldInput(f,t,type,row,courses){let input;if(type==='opcao'){input=`<select name="${f}" required><option value="">Selecione uma opção</option>${opcoesCadastro[f].map(v=>`<option value="${esc(v)}" ${row[f]===v?'selected':''}>${esc(v)}</option>`).join('')}</select>`}else if(type==='curso')input=`<select name="${f}" required><option value="">Selecione uma formação</option>${courses.map(c=>`<option value="${c.id}" ${String(row[f])===String(c.id)?'selected':''}>${esc(c.nome)}</option>`).join('')}</select>`;else if(type==='status')input=`<select name="${f}" required>${['Matriculada','Trancada','Concluída'].map(s=>`<option ${row[f]===s?'selected':''}>${s}</option>`).join('')}</select>`;else if(type==='textarea')input=`<textarea name="${f}" required minlength="10" maxlength="2000" rows="4">${esc(row[f])}</textarea>`;else if(type==='nota')input=`<input name="${f}" type="number" min="0" max="10" step="0.01" value="${esc(row[f])}" placeholder="Não lançada">`;else if(type==='inteiro')input=`<input name="${f}" type="number" min="0" max="1000" step="1" required value="${esc(row[f]??0)}">`;else if(type==='uuid')input=`<input name="${f}" maxlength="36" value="${esc(row[f])}" placeholder="Código fornecido pela estudante"><button type="button" class="button secondary small" id="buscar-conta">Buscar conta</button><small id="conta-feedback" role="status">Cole o código para preencher o nome e conferir o e-mail. Somente uma matrícula por conta.</small>`;else input=`<input name="${f}" required minlength="2" maxlength="${type}" value="${esc(row[f])}">${['nome','especialidade'].includes(f)?'<small>Use letras e espaços entre palavras.</small>':''}`;return `<label>${t}${input}</label>`}
function validateRecord(m,form){const data={},f=new FormData(form);for(const [key,label,type] of m.fields){let value=String(f.get(key)??'').trim();if(['nome','especialidade'].includes(key)){value=normalizarNome(value);if(!nomeValido(value))throw new Error(label+': informe apenas letras e espaços entre palavras.')}if(key==='descricao'&&!/\p{L}/u.test(value))throw new Error('Descrição: informe um texto válido.');if(type==='opcao'){if(!opcoesCadastro[key].includes(value))throw new Error(label+': selecione uma opção válida.');data[key]=value}else if(type==='nota'){if(!value){data[key]=null;continue}const n=Number(value);if(!Number.isFinite(n)||n<0||n>10||!/^\d+(\.\d{1,2})?$/.test(value))throw new Error(label+': informe uma nota de 0 a 10.');data[key]=n}else if(type==='inteiro'){const n=Number(value);if(!value||!Number.isInteger(n)||n<0||n>1000)throw new Error(label+': informe um número inteiro de 0 a 1000.');data[key]=n}else if(type==='uuid'){if(value&&!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value))throw new Error('Código da conta inválido. Copie o código do portal da estudante.');data[key]=value||null}else if(type==='curso'){const n=Number(value);if(!Number.isSafeInteger(n)||n<1)throw new Error('Selecione uma formação.');data[key]=n}else if(type==='status'){if(!['Matriculada','Trancada','Concluída'].includes(value))throw new Error('Selecione uma situação válida.');data[key]=value}else{const min=type==='textarea'?10:2,max=type==='textarea'?2000:type;if(value.length<min||value.length>max)throw new Error(label+': informe de '+min+' a '+max+' caracteres.');data[key]=value}}if('faltas' in data&&data.faltas>data.aulas)throw new Error('As faltas não podem ultrapassar o total de aulas.');return data}
async function recordDialog(k,id){const m=modules[k],d=document.querySelector('#record-dialog');let row={};d.innerHTML='<p class="loading">Carregando formulário...</p>';d.showModal();try{if(id)row=await consultar('registro',{tabela:k,id});}catch(e){d.close();throw e}if(!d.isConnected||!d.open)return;const courses=k==='cursos'?[]:cursosDaLista;const fields=k==='fadas'?[m.fields.find(f=>f[0]==='user_id'),...m.fields.filter(f=>f[0]!=='user_id')]:m.fields;d.innerHTML=`<form id="record-form"><span class="eyebrow">REGISTRO ACADÊMICO</span><h2>${id?'Editar':'Cadastrar'} ${m.singular}</h2><div id="form-error"></div>${fields.map(([f,t,type])=>fieldInput(f,t,type,row,courses)).join('')}${k==='fadas'?'<label>Aulas assistidas e frequência<input id="presenca-calculada" readonly value="—"><small>Calculadas automaticamente pelo total de aulas e faltas.</small></label>':''}<div class="actions"><button type="button" class="button secondary" id="cancel">Cancelar</button><button class="button">Salvar registro</button></div></form>`;d.querySelector('#cancel').onclick=()=>d.close();if(k==='fadas'){bindBuscarConta(d,id);bindPresenca(d)}d.querySelector('form').onsubmit=async e=>{e.preventDefault();const form=e.currentTarget,button=form.querySelector('button:not([type])');button.disabled=true;try{const data=validateRecord(m,form);await enviar(id?'editar':'cadastrar',{tabela:k,id:id||'',...data});d.close();flash='Registro salvo com sucesso.';render()}catch(e){const error=d.querySelector('#form-error');error.innerHTML=notice(err(e));error.scrollIntoView({block:'nearest'});button.disabled=false}}}
// Apenas uma prévia no formulário: não envia campos novos ao PHP.
function bindPresenca(dialog) {
  const form = dialog.querySelector('form');
  const total = form.elements.aulas;
  const faltas = form.elements.faltas;
  const resultado = dialog.querySelector('#presenca-calculada');
  function atualizar() {
    const aulas = total.valueAsNumber;
    const ausencias = faltas.valueAsNumber;
    if (!total.validity.valid || !faltas.validity.valid || !Number.isInteger(aulas) || !Number.isInteger(ausencias) || ausencias > aulas) {
      resultado.value = '—';
      return;
    }
    const assistidas = aulas - ausencias;
    const frequencia = aulas > 0 ? (100 * assistidas / aulas).toLocaleString('pt-BR',{maximumFractionDigits:2}) + '%' : 'sem frequência';
    resultado.value = assistidas + ' de ' + aulas + ' · ' + frequencia;
  }
  total.addEventListener('input', atualizar);
  faltas.addEventListener('input', atualizar);
  atualizar();
}
function bindBuscarConta(dialog,id) {
  const form = dialog.querySelector('form');
  const codigo = form.elements.user_id;
  const nome = form.elements.nome;
  const botao = dialog.querySelector('#buscar-conta');
  const feedback = dialog.querySelector('#conta-feedback');
  let ultimaBusca = 0;
  codigo.addEventListener('input', () => {
    ultimaBusca++;
    botao.disabled = false;
    feedback.textContent = 'Clique em Buscar conta para conferir.';
  });
  botao.onclick = async () => {
    const busca = ++ultimaBusca;
    botao.disabled = true;
    feedback.textContent = 'Buscando conta...';
    try {
      const conta = await consultar('buscar_conta',{codigo:codigo.value.trim()});
      if (busca!==ultimaBusca || !form.isConnected) return;
      if (conta.matricula!==null && Number(conta.matricula)!==id) {
        feedback.textContent = 'Esta conta já possui a matrícula AU-'+String(conta.matricula).padStart(4,'0')+'. Edite o cadastro existente.';
        return;
      }
      if (conta.nome && (!id || !nome.value.trim())) nome.value = conta.nome;
      feedback.textContent = 'Conta confirmada: '+(conta.nome||'nome não informado')+' · '+conta.email+'. Confira antes de salvar.';
    } catch (error) {
      if (busca===ultimaBusca) feedback.textContent = err(error);
    } finally {
      if (busca===ultimaBusca) botao.disabled = false;
    }
  };
}
async function removeDialog(k,id,name){const d=document.querySelector('#record-dialog');d.innerHTML=`<h2>Excluir registro?</h2><p>Deseja excluir <strong>${esc(name)}</strong>? Esta ação não pode ser desfeita.</p><div id="form-error"></div><div class="actions"><button id="cancel" class="button secondary">Cancelar</button><button id="confirm" class="button danger">Confirmar exclusão</button></div>`;d.showModal();d.querySelector('#cancel').onclick=()=>d.close();d.querySelector('#confirm').onclick=async e=>{e.currentTarget.disabled=true;try{await enviar('excluir',{tabela:k,id});d.close();states[k].page=1;flash='Registro excluído com sucesso.';render()}catch(error){d.querySelector('#form-error').innerHTML=notice(err(error));d.querySelector('#confirm').disabled=false}}}
function bind(r){bindResend();document.querySelector('#copy-account')?.addEventListener('click',async()=>{const input=document.querySelector('#account-code'),feedback=document.querySelector('#copy-feedback');try{await navigator.clipboard.writeText(input.value);feedback.textContent='Código copiado.'}catch{input.select();feedback.textContent='Selecione e copie o código.'}});document.querySelector('#secret-star')?.addEventListener('click',()=>document.querySelector('#secret-dialog').showModal());document.querySelector('#close-secret')?.addEventListener('click',()=>document.querySelector('#secret-dialog').close());document.querySelector('#signup')?.addEventListener('submit',async e=>{e.preventDefault();const form=e.currentTarget,feedback=document.querySelector('#signup-feedback'),button=form.querySelector('button');const f=new FormData(form),nome=normalizarNome(String(f.get('nome'))),email=String(f.get('email')).trim(),password=String(f.get('password'));if(nome.length<2||nome.length>100||!nomeValido(nome)){feedback.innerHTML=notice('Informe um nome de 2 a 100 caracteres, usando apenas letras e espaços entre palavras.');return}if(password.length<8||password!==String(f.get('confirm'))){feedback.innerHTML=notice('Confirme uma senha de pelo menos 8 caracteres.');return}button.disabled=true;try{const result=await db.auth.signUp({email,password,options:{data:{nome},emailRedirectTo:confirmationUrl()}});if(result.error)throw result.error;authError='';if(result.data.session){await refreshAuth(result.data.session);authInfo='';}else{resendEmail=email;resendAfter=Date.now()+60000;try{sessionStorage.setItem('aurelia-resend-after',String(resendAfter))}catch{}authInfo='Se o cadastro for aceito, você receberá um e-mail de confirmação. Confirme o endereço antes de entrar.';go('portal/confirmacao');render();return;}go('portal');render()}catch(error){feedback.innerHTML=notice(err(error));button.disabled=false}});document.querySelector('#login')?.addEventListener('submit',async e=>{e.preventDefault();const form=e.currentTarget,button=form.querySelector('button');button.disabled=true;const f=new FormData(form);try{const result=await db.auth.signInWithPassword({email:String(f.get('email')).trim(),password:String(f.get('password'))});if(result.error)throw result.error;authError='';authInfo='';await refreshAuth(result.data.session);render()}catch(e){authError=err(e);render()}});document.querySelector('#logout')?.addEventListener('click',async()=>{const res=await db.auth.signOut();if(res.error){alert(err(res.error));return}user=null;admin=false;portalInicial=null;authError='';authInfo='';go('portal');render()});const k=r.split('/')[1];if(!Object.hasOwn(modules,k)||!admin)return;document.querySelector('#filters')?.addEventListener('submit',e=>{e.preventDefault();const f=new FormData(e.currentTarget);Object.assign(states[k],{search:String(f.get('search')).trim().slice(0,100),filter:String(f.get('filter')),sort:String(f.get('sort')),page:1});render()});document.querySelector('#new-record')?.addEventListener('click',()=>recordDialog(k).catch(e=>alert(err(e))));document.querySelectorAll('[data-edit]').forEach(b=>b.onclick=()=>recordDialog(k,Number(b.dataset.edit)).catch(e=>alert(err(e))));document.querySelectorAll('[data-delete]').forEach(b=>b.onclick=()=>removeDialog(k,Number(b.dataset.delete),b.dataset.name));document.querySelectorAll('[data-page]').forEach(b=>b.onclick=()=>{states[k].page=Number(b.dataset.page);render()})}
async function refreshAuth(session) {
  user=session?.user??null;
  admin=false;
  authError='';
  portalInicial=null;
  if (!user) return;
  const uid=user.id;
  try {
    if (['portal','portal/cadastro','portal/confirmacao'].includes(route())) {
      const dados=await consultar('portal_inicial');
      if(user?.id!==uid)return;
      admin=dados.admin;
      portalInicial=dados;
    } else {
      const permitido=await consultar('admin');
      if(user?.id!==uid)return;
      admin=permitido;
    }
  } catch(e) {
    if(user?.id===uid)authError='Não foi possível verificar sua autorização. '+err(e);
  }
}
let revealObserver=null;
let paused=false;try{paused=localStorage.getItem('aurelia-motion')==='paused'}catch{}
function bindEffects(r,changed){const toggle=document.querySelector('#motion-toggle');const apply=()=>{document.body.classList.toggle('motion-paused',paused);if(toggle){toggle.textContent=paused?'Ativar efeitos':'Pausar efeitos';toggle.setAttribute('aria-pressed',String(paused))}};apply();if(toggle)toggle.onclick=()=>{paused=!paused;try{localStorage.setItem('aurelia-motion',paused?'paused':'on')}catch{}apply();if(paused){revealObserver?.disconnect();document.querySelectorAll('.reveal').forEach(el=>el.classList.add('revealed'))}};revealObserver?.disconnect();if(paused||matchMedia('(prefers-reduced-motion: reduce)').matches)return;if(changed)document.querySelector('main')?.classList.add('page-enter');if(r.startsWith('portal')||!('IntersectionObserver' in window))return;revealObserver=new IntersectionObserver(entries=>{for(const entry of entries)if(entry.isIntersecting){entry.target.classList.add('revealed');revealObserver.unobserve(entry.target)}},{threshold:.08,rootMargin:'0px 0px 20px 0px'});document.querySelectorAll('main .section,main .vale-section,main .story,main .cards > .card').forEach((el,i)=>{if(el.getBoundingClientRect().top>innerHeight*.85){el.classList.add('reveal');el.style.setProperty('--reveal-delay',Math.min(i%3,2)*65+'ms');revealObserver.observe(el)}})}
async function render(){const id=++revision,r=route(),changed=r!==lastRoute;if(changed){flash='';lastRoute=r}if(!app.querySelector('main'))app.innerHTML=layout('<p class="loading">Carregando...</p>');else {app.querySelector('main').setAttribute('aria-busy','true');if(changed)app.innerHTML=layout('<p class="loading" role="status">Carregando...</p>')};try{let html;if(r==='portal'||r.startsWith('portal/')){if(!user)html=r==='portal/cadastro'?signup():r==='portal/confirmacao'?confirmationPage():login();else if(authError)html=notice(authError)+`<div class="row-actions"><button id="retry-auth" class="button">Verificar acesso novamente</button><button id="logout" class="button secondary">Sair</button></div>`;else if(!admin)html=await memberPage();else{const k=r.split('/')[1];html=portalShell(k==='estudante'?await previewStudent(Number(r.split('/')[2])):Object.hasOwn(modules,k)?await listPage(k):await dashboard())}}else html=await publicPage(r);if(id!==revision)return;app.innerHTML=layout(html);if(changed)window.scrollTo({top:0,behavior:'instant'});bind(r);const retryAuth=document.querySelector('#retry-auth');if(retryAuth)retryAuth.onclick=async()=>{const session=await db.auth.getSession();await refreshAuth(session.data.session);render()};bindEffects(r,changed);flash=''}catch(e){if(id!==revision)return;app.innerHTML=layout((r.startsWith('portal')&&admin)?portalShell(notice(err(e))+`<button id="retry" class="button">Tentar novamente</button>`):notice(err(e))+`<button id="retry" class="button">Tentar novamente</button>`);bind(r);bindEffects(r,changed);document.querySelector('#retry').onclick=render}}
window.addEventListener('hashchange',render);
// Supabase Auth valida links e cria a sessão. Nunca confiamos em um ID da URL.
async function init() {
  app.innerHTML=layout('<p class="loading" role="status">Carregando a academia...</p>');
  if (db) {
    const h = authReturn.hash;
    const q = authReturn.query;
    const tokenHash = q.get('token_hash');
    const erro = h.get('error_code') || q.get('error_code') || h.get('error') || q.get('error');
    const retorno = Boolean(h.has('access_token') || tokenHash || erro || q.has('code') || authReturn.path.startsWith('/auth/') || authReturn.path === '/confirm');
    try {
      if (tokenHash && ['signup','email'].includes(q.get('type'))) {
        const resultado = await db.auth.verifyOtp({ token_hash: tokenHash, type: 'email' });
        if (resultado.error) throw resultado.error;
      }
      const resultado = await db.auth.getSession();
      if (resultado.error) throw resultado.error;
      await refreshAuth(resultado.data.session);
      if (retorno) {
        if (erro || !resultado.data.session) {
          authInfo = 'Não foi possível confirmar por este link. Solicite uma nova confirmação.';
          history.replaceState(null, '', '/#portal/confirmacao');
        } else {
          authInfo = 'E-mail confirmado. Bem-vinda à academia!';
          history.replaceState(null, '', '/#portal');
        }
      }
    } catch (error) {
      authError = err(error);
      if (retorno) history.replaceState(null, '', '/#portal/confirmacao');
    }
    db.auth.onAuthStateChange((event, session) => {
      if (['SIGNED_OUT','SIGNED_IN','USER_UPDATED'].includes(event)) {
        setTimeout(async () => {
          if (session?.user?.id === user?.id && event === 'SIGNED_IN') return;
          await refreshAuth(session);
          render();
        }, 0);
      }
    });
  }
  render();
}
init();
