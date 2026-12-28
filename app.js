const today = new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
const data=FESTIVALS.map((f,i)=>({...f,type:f.type||'festival',id:'f'+i}));
const $=s=>document.querySelector(s),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let saved;try{saved=new Set(JSON.parse(localStorage.getItem('festival-walk-saved')||'[]'))}catch{saved=new Set()}
const key=f=>f.name+'|'+f.start+(f.watchlist?'|'+f.region+'|'+f.city:'');
for(const f of data)for(const n of f.legacyNames||[])if(saved.delete(n+'|'+f.start))saved.add(key(f));
const requestedYear=Number(new URLSearchParams(location.search).get('year'));
const initialYear=[2026,2027].includes(requestedYear)?requestedYear:2027;
const initialKind=new URLSearchParams(location.search).get('type');
let state={kind:['festival','marathon'].includes(initialKind)?initialKind:'all',distance:'',raceType:'',reg:'',sort:'start',year:initialYear,status:'remaining',region:'',theme:'',month:0,q:'',saved:false,view:'list',calMonth:initialYear===Number(today.slice(0,4))?Number(today.slice(5,7)):1};
const status=f=>f.canceled?'canceled':!f.start||!f.end?'unknown':f.end<today?'ended':f.start>today?'upcoming':'live';
const labels={ended:'종료',live:'진행 중',upcoming:'개최 예정',unknown:'일정 미정',canceled:'취소'};
const categories=[...new Set(data.map(f=>f.category))].sort();
const regions=['서울','부산','대구','인천','광주','대전','울산','세종','경기','강원','충북','충남','전북','전남','경북','경남','제주','전국'];
$('#region').innerHTML='<option value="">전국 전체</option>'+regions.map(r=>`<option value="${r}">${r==='전국'?'전국(온라인)':r}</option>`).join('');
$('#theme').insertAdjacentHTML('beforeend',categories.map(c=>`<option>${esc(c)}</option>`).join(''));
$('#todayLabel').textContent=`오늘 ${today.replaceAll('-','.')} · 2027년 자료 확인 2026.12.28 · 행사별 출처·확인일 제공`;
$('#festivalYear').value=String(state.year);
function stat(n){return n+'<small>개</small>'}
function inYear(f,y=state.year){return f.start&&f.end?f.start<=`${y}-12-31`&&f.end>=`${y}-01-01`:Number(f.year)===y}
function updateStats(){const fs=data.filter(f=>inYear(f)&&(state.kind==='all'||f.type===state.kind));$('#totalStat').innerHTML=stat(fs.length);$('#liveStat').innerHTML=stat(fs.filter(f=>status(f)==='live').length);$('#upStat').innerHTML=stat(fs.filter(f=>status(f)==='upcoming').length);const canceled=fs.filter(f=>f.canceled).length,plans=fs.filter(f=>f.tentative&&!f.canceled).length,unknown=fs.filter(f=>status(f)==='unknown').length,watch=fs.filter(f=>f.watchlist).length;$('#yearNote').textContent=`${state.year}년 ${fs.length}개 · 공식 확인 ${fs.filter(f=>f.verified).length}개${plans?' · 계획 일정 '+plans+'개':''}${unknown?' · 일정 미정 '+unknown+'개':''}${watch?' · 개최 미확인 '+watch+'개':''}${canceled?' · 취소 '+canceled+'개':''}`;}

const tabs=[['remaining','남은 일정'],['live','진행 중'],['upcoming','예정'],['ended','종료'],['unknown','일정 미정'],['canceled','취소'],['all','전체']];
function inMonth(f,m){if(!m)return inYear(f);if(!f.start||!f.end)return false;const last=new Date(Date.UTC(state.year,m,0)).getUTCDate();return f.start<=`${state.year}-${String(m).padStart(2,'0')}-${last}`&&f.end>=`${state.year}-${String(m).padStart(2,'0')}-01`}
function matches(f,{ignoreMonth=false,ignoreStatus=false}={}){let s=status(f);return inYear(f)&&(state.kind==='all'||f.type===state.kind)&&(!state.distance||(state.distance==='other'?(f.distances||[]).some(d=>!['풀','하프','10km','5km'].includes(d)):(f.distances||[]).includes(state.distance)))&&(!state.raceType||f.raceType===state.raceType)&&(!state.reg||(f.type==='marathon'&&(state.reg==='closed'?['closed','soldout'].includes(regStatus(f)):state.reg==='open'?['open','soon'].includes(regStatus(f)):regStatus(f)===state.reg)))&&(ignoreStatus||state.status==='all'||(state.status==='remaining'&&(s==='live'||s==='upcoming'||s==='unknown'))||state.status===s)&&(!state.region||f.region===state.region)&&(!state.theme||f.category===state.theme)&&(ignoreMonth||inMonth(f,state.month))&&(!state.saved||saved.has(key(f)))&&(!state.q||[f.name,f.region,f.city,f.place].join(' ').toLowerCase().includes(state.q.toLowerCase()))}
function short(d){return d?(Number(d.slice(0,4))!==state.year?d.slice(0,4)+'.':'')+Number(d.slice(5,7))+'.'+Number(d.slice(8,10)):'미정'}
function range(f){return f.start===f.end?short(f.start):short(f.start)+' – '+short(f.end)}
function until(f){let s=status(f);if(s==='canceled')return '취소 공지 확인';if(s==='unknown')return f.watchlist?'2027년 개최 여부 확인 대기':'공식 일정 발표 대기';if(s==='ended')return '행사가 끝났어요';if(s==='live')return short(f.end)+'까지 즐겨요';return 'D-'+Math.round((Date.parse(f.start+'T00:00:00+09:00')-Date.parse(today+'T00:00:00+09:00'))/86400000)}
const regLabels={open:'접수 가능 기간 · 정원 확인',soon:'7일 내 마감 · 정원 확인',scheduled:'접수 예정',closed:'접수 마감',soldout:'정원 마감',unknown:'접수정보 미확인',canceled:'취소'};
function regStatus(f,now=Date.now()){
 if(f.canceled)return 'canceled';
 if(['closed','soldout'].includes(f.registrationStatus))return f.registrationStatus;
 if(f.end&&f.end<today)return 'closed';
 const a=f.registrationStart?Date.parse(f.registrationStart+'T'+(f.registrationStartTime||'00:00')+':00+09:00'):null;
 const b=f.registrationEnd?Date.parse(f.registrationEnd+'T'+(f.registrationEndTime||'24:00')+':00+09:00'):null;
 if(b!==null&&now>=b)return 'closed';
 if(a!==null&&now<a)return 'scheduled';
 if(b!==null&&b-now<=7*86400000)return 'soon';
 if(a!==null||b!==null||f.registrationStatus==='open')return 'open';
 return f.registrationStatus==='scheduled'?'scheduled':'unknown';
}
function regPeriod(f){
 const a=f.registrationStart?f.registrationStart.replaceAll('-','.')+(f.registrationStartTime?' '+f.registrationStartTime:''):'시작일 미확인';
 const b=f.registrationEnd?f.registrationEnd.replaceAll('-','.')+(f.registrationEndTime?' '+f.registrationEndTime:''):f.registrationFirstCome?'선착순 마감':'마감일 미확인';
 return !f.registrationStart&&!f.registrationEnd&&!f.registrationFirstCome?'접수 일정 미확인':a+' ~ '+b;
}
function regLine(f){const r=regStatus(f);return `<div class="registration-line"><span class="reg-badge ${r}">${regLabels[r]}</span><span>접수 ${esc(regPeriod(f))}</span></div>`;}
function planBadge(f){return f.watchlist?'<span class="badge planned">개최 미확인</span>':f.designation?'<span class="badge source-level">2027 지정 축제</span>':f.tentative?'<span class="badge planned">계획 일정</span>':'';}
function prior(f){return f.previousStart?f.previousStart.replaceAll('-','.')+' ~ '+(f.previousEnd||f.previousStart).replaceAll('-','.'):'';}
function sourceBadge(f){return f.start?`<span class="badge source-level">${f.verified?'공식 일정 확인':'일정 자료 확인'}</span>`:'';}
function eventHTML(f){let s=status(f),isSaved=saved.has(key(f));return `<article class="event"><div class="date-block"><strong>${short(f.start)}</strong><span>${f.start&&f.start===f.end?'하루 동안':f.end?'~ '+short(f.end):'일정 미정'}</span></div><div class="event-main"><div class="meta"><span>${esc(f.region)} ${esc(f.city)}</span><span class="category">${f.type==='marathon'?esc(f.raceType||'마라톤'):esc(f.category)}</span>${f.type==='marathon'?`<span class="race-distance">${(f.distances||[]).length?f.distances.map(esc).join(' · '):'종목 발표·확인 대기'}</span>`:''}</div><h3><button data-detail="${f.id}">${esc(f.name)}</button></h3><span class="place">⌖ ${esc(f.place)}</span>${f.type==='marathon'?regLine(f):prior(f)?'<span class="place">2026 기록: '+esc(prior(f))+'</span>':''}</div><div class="event-state"><span class="badge ${s}">${labels[s]}</span>${planBadge(f)}<span class="until">${until(f)}</span>${sourceBadge(f)}</div><div class="event-actions"><a class="official-link" href="${esc(f.officialUrl)}" target="_blank" rel="noopener noreferrer">${esc(f.officialLinkLabel||'공식 홈페이지')} ↗</a><button class="detail-btn" data-detail="${f.id}">상세 · 출처 보기</button></div><button class="heart ${isSaved?'saved':''}" data-save="${f.id}" aria-label="${esc(f.name)} 관심 일정 ${isSaved?'해제':'저장'}" aria-pressed="${isSaved}">${isSaved?'♥':'♡'}</button></article>`}
function empty(){return '<div class="empty"><strong>조건에 맞는 일정이 없어요.</strong>지역이나 월을 바꾸거나, 종료된 일정도 살펴보세요.<br><button data-reset>필터 초기화</button></div>'}
function render(){
updateStats();
$('#kindTabs').innerHTML=[['all','전체'],['festival','축제·행사'],['marathon','마라톤']].map(([k,l])=>`<button data-kind="${k}" aria-pressed="${state.kind===k}">${l}</button>`).join('');
$('#distanceWrap').hidden=state.kind==='festival';
$('#distance').value=state.distance;
$('#raceFilters').hidden=state.kind==='festival';
$('#raceType').value=state.raceType;$('#regFilter').value=state.reg;$('#sort').value=state.sort;$('#sortWrap').hidden=state.view==='calendar';

$('#months').innerHTML=[0,1,2,3,4,5,6,7,8,9,10,11,12].map(m=>`<button data-month="${m}" aria-pressed="${state.month===m}">${m?m+'월':'연간'}</button>`).join('');
$('#statusTabs').innerHTML=tabs.map(([k,l])=>`<button data-status="${k}" aria-pressed="${state.status===k}">${l}<span>${data.filter(f=>matches(f,{ignoreStatus:true})&&(k==='all'||(k==='remaining'&&['live','upcoming','unknown'].includes(status(f)))||status(f)===k)).length}</span></button>`).join('');
$('#savedOnly').setAttribute('aria-pressed',state.saved);$('#savedCount').textContent=saved.size;$('#savedOnly').textContent=state.saved?'♥ 관심 일정만':'♡ 관심 일정만';
$('#listView').setAttribute('aria-pressed',state.view==='list');$('#calendarView').setAttribute('aria-pressed',state.view==='calendar');$('#calendarControls').hidden=state.view!=='calendar';
const sortDate=f=>f[state.sort]||'9999';let filtered=data.filter(f=>matches(f)).sort((a,b)=>sortDate(a).localeCompare(sortDate(b))||(a.start||'9999').localeCompare(b.start||'9999')||a.name.localeCompare(b.name,'ko'));
if(state.view==='calendar'){filtered=data.filter(f=>matches(f,{ignoreMonth:true})&&inMonth(f,state.calMonth));renderCalendar(filtered)}else{let html='',group='';for(const f of filtered){const groupDate=state.sort!=='start'?f[state.sort]:f.start&&f.start<`${state.year}-01-01`?`${state.year}-01-01`:f.start;const g=groupDate?groupDate.slice(0,7):'unknown';if(g!==group){group=g;html+=`<div class="month-head"><strong>${g==='unknown'?(state.sort==='start'?'일정 미정':'접수일 미확인'):Number(g.slice(5))+'월'}</strong><span>${g==='unknown'?'공식 발표를 기다려요':g.slice(0,4)+'년'+(state.sort==='registrationEnd'?' 접수 마감':state.sort==='registrationStart'?' 접수 시작':'')}</span></div>`}html+=eventHTML(f)}$('#results').innerHTML=html||empty()}
$('#resultCount').innerHTML=`${state.saved?'관심 일정 중 ':''}<b>${filtered.length}개</b>의 일정이 기다리고 있어요${state.view==='calendar'?' · '+state.calMonth+'월':''}`;
}
function renderCalendar(fs){let m=state.calMonth,first=new Date(Date.UTC(state.year,m-1,1)).getUTCDay(),days=new Date(Date.UTC(state.year,m,0)).getUTCDate(),cells=Math.ceil((first+days)/7)*7;
$('#calendarTitle').textContent=`${state.year}년 ${m}월`;$('#prevMonth').disabled=m===1;$('#nextMonth').disabled=m===12;
let html='<div class="calendar-grid">'+['일','월','화','수','목','금','토'].map(d=>`<div class="weekday">${d}</div>`).join('');for(let i=0;i<cells;i++){let d=i-first+1;if(d<1||d>days){html+='<div class="day outside"></div>';continue}let date=`${state.year}-${String(m).padStart(2,'0')}-${String(d).padStart(2,'0')}`,events=fs.filter(f=>f.start<=date&&f.end>=date);html+=`<div class="day ${date===today?'today':''}"><span>${d}</span>${events.slice(0,3).map(f=>`<button class="cal-event ${status(f)}" data-detail="${f.id}" title="${esc(f.name)}">${esc(f.name)}</button>`).join('')}${events.length>3?`<button class="cal-more" data-day="${date}">+${events.length-3}개 더 보기</button>`:''}</div>`}$('#results').innerHTML=html+'</div>';
}
function detail(f){const s=status(f);$('#detailContent').innerHTML=`<span class="badge ${s}">${labels[s]}</span>${planBadge(f)}<p class="detail-meta">${esc(f.region)} ${esc(f.city)} · ${esc(f.category)}</p><h2>${esc(f.name)}</h2><dl><div><dt>개최 기간</dt><dd>${f.start?esc(f.start.replaceAll('-','.'))+' ~ '+esc(f.end.replaceAll('-','.')):'공식 일정 미확인'}</dd></div>${prior(f)?'<div><dt>2026년 개최 기록</dt><dd>'+esc(prior(f))+'</dd></div>':''}<div><dt>장소</dt><dd>${esc(f.place)}</dd></div><div><dt>정보 출처</dt><dd>${esc(f.sourceName)}</dd></div><div><dt>확인일</dt><dd>${esc((f.checkedAt||'2026-10-20').replaceAll('-','.'))}</dd></div></dl>${f.type==='marathon'?`<p class="detail-note"><strong>거리</strong> ${(f.distances||[]).length?f.distances.map(esc).join(' · '):'세부 종목 발표·확인 대기'}<br><strong>접수기간</strong> ${esc(regPeriod(f))}<br><strong>접수 상태</strong> ${regLabels[regStatus(f)]}<br><strong>참가 안내</strong> ${esc(f.registrationNote)}<br><strong>접수 출처</strong> ${esc(f.registrationSourceName||'미확인')}</p>`:''}${f.note?`<p class="detail-note">${esc(f.note)}</p>`:''}<a class="primary" href="${esc(f.officialUrl)}" target="_blank" rel="noopener noreferrer">${esc(f.officialLinkLabel||'공식 홈페이지')} 열기 ↗</a><a class="detail-source" href="${esc(f.sourceUrl)}" target="_blank" rel="noopener noreferrer">일정 확인 근거 원문 ↗</a>${f.registrationSourceUrl?`<a class="detail-source" href="${esc(f.registrationSourceUrl)}" target="_blank" rel="noopener noreferrer">접수기간 확인 근거 ↗</a>`:''}${f.additionalSourceUrl?`<a class="detail-source" href="${esc(f.additionalSourceUrl)}" target="_blank" rel="noopener noreferrer">${f.designation?'2027 문화관광축제 지정 근거':'종목 안내 근거 원문'} ↗</a>`:''}<p class="detail-note">행사 일정과 프로그램은 변경될 수 있어요. 방문 전 공식 공지에서 최신 내용을 확인해주세요.</p>`;$('#detail').showModal()}
function reset(){state={...state,distance:'',raceType:'',reg:'',sort:'start',status:'remaining',region:'',theme:'',month:0,q:'',saved:false};$('#search').value='';$('#region').value='';$('#theme').value='';render()}
document.addEventListener('click',e=>{let el=e.target.closest('button');if(!el)return;if(el.dataset.kind){state.kind=el.dataset.kind;state.distance='';state.raceType='';state.reg='';state.sort='start';state.theme='';$('#theme').value='';const url=new URL(location.href);url.searchParams.set('type',state.kind);history.replaceState(null,'',url);render()}else if(el.hasAttribute('data-month')){state.month=Number(el.dataset.month);if(state.month)state.calMonth=state.month;render()}else if(el.dataset.status){state.status=el.dataset.status;if(state.status==='unknown'){state.month=0;state.view='list'}render()}else if(el.dataset.detail){detail(data.find(f=>f.id===el.dataset.detail))}else if(el.dataset.save){let f=data.find(f=>f.id===el.dataset.save),k=key(f);saved.has(k)?saved.delete(k):saved.add(k);try{localStorage.setItem('festival-walk-saved',JSON.stringify([...saved]))}catch{}render()}else if(el.dataset.day){let fs=data.filter(f=>matches(f,{ignoreMonth:true})&&f.start<=el.dataset.day&&f.end>=el.dataset.day);$('#detailContent').innerHTML=`<h2>${short(el.dataset.day)} 일정</h2>${fs.map(f=>`<p><button class="detail-btn" data-open="${f.id}">${esc(f.name)} ↗</button></p>`).join('')}`;$('#detail').showModal()}else if(el.dataset.open){$('#detail').close();detail(data.find(f=>f.id===el.dataset.open))}else if(el.hasAttribute('data-reset'))reset()});
$('#search').addEventListener('input',e=>{state.q=e.target.value.trim();render()});$('#region').addEventListener('change',e=>{state.region=e.target.value;render()});$('#theme').addEventListener('change',e=>{state.theme=e.target.value;render()});$('#reset').onclick=reset;$('#savedOnly').onclick=()=>{state.saved=!state.saved;render()};$('#savedNav').onclick=()=>{state.saved=true;state.status='all';state.month=0;render();$('#explore').scrollIntoView({behavior:'smooth'})};$('#listView').onclick=()=>{state.view='list';render()};$('#calendarView').onclick=()=>{state.view='calendar';if(state.month)state.calMonth=state.month;render()};$('#prevMonth').onclick=()=>{if(state.calMonth>1){state.calMonth--;state.month=state.calMonth;render()}};$('#nextMonth').onclick=()=>{if(state.calMonth<12){state.calMonth++;state.month=state.calMonth;render()}};$('#closeDetail').onclick=()=>$('#detail').close();$('#detail').addEventListener('click',e=>{if(e.target===$('#detail')){let r=e.target.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)e.target.close()}});render();


$('#festivalYear').addEventListener('change',e=>{state.year=Number(e.target.value);state.month=0;state.calMonth=state.year===Number(today.slice(0,4))?Number(today.slice(5,7)):1;state.status='remaining';const url=new URL(location.href);url.searchParams.set('year',state.year);history.replaceState(null,'',url);render()});


$('#distance').addEventListener('change',e=>{state.distance=e.target.value;if(state.distance)state.kind='marathon';render()});

$('#raceType').addEventListener('change',e=>{state.raceType=e.target.value;if(state.raceType)state.kind='marathon';render()});
$('#regFilter').addEventListener('change',e=>{state.reg=e.target.value;if(state.reg)state.kind='marathon';render()});
$('#sort').addEventListener('change',e=>{state.sort=e.target.value;render()});
