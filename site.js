const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)]
const motion=matchMedia('(prefers-reduced-motion: reduce)')
function navigation(open){
 $('#links').classList.toggle('open',open)
 $('#toggle').setAttribute('aria-expanded',open)
}
$('#toggle').onclick=e=>{
 const open=!$('#links').classList.contains('open')
 navigation(open)
 if(open && e.detail===0)$('#links a').focus()
}
$('#links').addEventListener('keydown',e=>{
 if(!$('#links').classList.contains('open'))return
 const links=all('#links a')
 const index=links.indexOf(e.target)
 const direction={ArrowLeft:-1,ArrowRight:1,ArrowUp:-1,ArrowDown:1}[e.key]
 if(index>=0 && direction){
  e.preventDefault()
  links[(index+direction+links.length)%links.length].focus()
 }
})
document.addEventListener('click',e=>{if(!e.target.closest('#toggle'))navigation(false)})
document.addEventListener('keydown',e=>{
 if(e.key==='Escape' && $('#links').classList.contains('open')){
  navigation(false)
  $('#toggle').focus()
 }
})
document.addEventListener('focusin',e=>{
 if(!e.target.closest('#toggle,#links'))navigation(false)
})
matchMedia('(max-width:900px)').addEventListener('change',()=>navigation(false))
const localTime=new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',hourCycle:'h23',weekday:'short',hour:'numeric'})
function hours(now=new Date()){
 const time=Object.fromEntries(localTime.formatToParts(now).map(p=>[p.type,p.value]))
 const hour=Number(time.hour),start=time.weekday==='Sun'?7:6
 const opening=hour<start?start:time.weekday==='Sat'?7:6
 $('#status').textContent=hour>=start&&hour<14?'Open now · Until 2 PM':'Closed · Opens '+opening+' AM'
}
hours()
setInterval(hours,30000)
document.addEventListener('visibilitychange',()=>hours())

const cards=all('.special'),slides=all('.slide'),dialog=$('dialog'),play=$('#play')
const descriptions=JSON.parse($('#descriptions').textContent)
let current=0,running=!motion.matches
function show(i){
 current=(i+cards.length)%cards.length
 slides.forEach((s,j)=>s.classList.toggle('active',j===current))
 $('#caption').textContent=cards[current].querySelector('span').firstChild.textContent
}
function rotate(auto){
 running=auto
 play.textContent=auto?'Ⅱ':'▶'
 play.setAttribute('aria-label',auto?'Pause slideshow':'Play slideshow')
}
rotate(running)
play.onclick=()=>rotate(!running)
$('#prev').onclick=()=>{rotate(false);show(current-1)}
$('#next').onclick=()=>{rotate(false);show(current+1)}
setInterval(()=>{if(running&&!document.hidden&&!dialog.open&&$('#home').getBoundingClientRect().bottom>0&&!$('#caption').matches(':hover,:focus'))show(current+1)},8000)
function dish(i){
 const card=cards[i]
 $('dialog img').src=card.querySelector('img').src
 $('dialog h3').textContent=card.querySelector('span').firstChild.textContent.split(' ·')[0]
 $('dialog p').textContent=descriptions[i]
 $('dialog a').onclick=()=>{
  dialog.close()
  diet.value=''
  search.value=card.dataset.term
  filter('meal0')
  $('#menu').scrollIntoView()
 }
 dialog.showModal()
}
cards.forEach((card,i)=>card.onclick=()=>dish(i))
$('#caption').onclick=()=>dish(current)
$('#close').onclick=()=>dialog.close()
dialog.onclick=e=>{if(e.target===dialog)dialog.close()}

const search=$('#search'),diet=$('#diet'),tabs=all('.switch button'),groups=all('#menu section')
const normalize=s=>s.toLowerCase().replace(/[’']/g,'').replace(/[^a-z0-9]+/g,' ').trim()
const items=all('#menu dl div').map(el=>{
 const category=el.closest('details')
 const name=el.querySelector('dt span').textContent
 const meal=el.closest('section').getAttribute('aria-label')
 const description=el.querySelector('dd')
 const original=description.textContent
 const text=normalize([meal,name,({'Omelets':'omelets omelettes','Breakfast sandwiches & wraps':'breakfast','Soup':'soup','Wraps':'wraps french fries','Wraps':'wraps french fries','Little plates':'kids'})[category.querySelector('summary').textContent]||''].join(' '))
 const gf=category.classList.contains('gf')
 const veg=/^(Cinnamon Roll|Banana Split|Funky Monkey|Smart Scrambler|Spin Special|Veggie|Popeye|Greek|Broccoli|Mushroom|Cheese \(American\)|Florentine Benedict|Reese|One Pancake|Two Pancakes|Three Pancakes|Two Slices|Three Slices|Belgian Waffle|Mexican Wrap|Cantaloupe|Mason$|Poached Eggs & Fruit)/.test(name)||(gf&&!name.includes('Sandwich'))
 return {el,text,gf,veg,description,original}
})
let filtering=false
function filter(selected){
 const query=normalize(search.value)
 const glutenQuery=/\b(?:gluten ?free|gf)\b/.test(query)
 const words=query.replace(/\b(?:gluten ?free|gf)\b/g,'gluten friendly').split(' ').filter(Boolean)
 const active=!!(words.length||diet.value)
 const groupId=selected||(active?'all':'meal0')
 const showAll=groupId==='all'
 tabs[0].hidden=!active
 tabs.forEach(t=>t.setAttribute('aria-pressed',(t.getAttribute('aria-controls')||'all')===groupId))
 let count=0
 items.forEach(row=>{
  const details=(diet.value==='veg' && row.description.dataset.meatless)||row.original
  if(row.description.textContent!==details)row.description.textContent=details
  const searchable=row.text+' '+normalize(details)
  row.el.hidden=!(words.every(w=>searchable.includes(w))&&(!diet.value||row[diet.value]))
 })
 groups.forEach(group=>{
  const n=group.querySelectorAll('dl div:not([hidden])').length
  group.hidden=!n||(!showAll&&group.id!==groupId)
  if(!group.hidden)count+=n
  group.querySelectorAll('details').forEach(d=>{
   d.hidden=!d.querySelector('dl div:not([hidden])')
   if(active)d.open=true
   else if(filtering)d.open=d.hasAttribute('data-initial')
  })
 })
 filtering=active
 $('.results').hidden=!active
 $('.results span').textContent=count+(count===1?' match':' matches')+(glutenQuery && count?' · Gluten-friendly options only. Confirm allergy needs with staff.':'')
 $('#empty').hidden=count>0
}
all('details[open]').forEach(d=>d.dataset.initial='')
tabs.forEach(t=>t.onclick=()=>filter(t.getAttribute('aria-controls')||'all'))
search.oninput=diet.onchange=()=>filter()
document.querySelectorAll('.dock a[href="#menu"],#links a[href="#menu"],.intro a[href="#menu"]').forEach(link=>link.onclick=()=>{
 search.value=diet.value=''
 filter()
})
$('#reset').onclick=()=>{search.value=diet.value='';filter();search.focus()}
if(!motion.matches&&'IntersectionObserver' in window){
 const observer=new IntersectionObserver(entries=>entries.forEach(({target,isIntersecting})=>{
  if(isIntersecting){target.animate([{opacity:.35,transform:'translateY(18px)'},{opacity:1,transform:'translateY(0)'}],{duration:550,easing:'ease-out'});observer.unobserve(target)}
 }))
 all('.block h2,.special,figure,.mast').forEach(el=>observer.observe(el))
}
