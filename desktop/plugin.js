import { Codicon, host, useValue, useChatOverlay, MessageTextContent, captureGatewayFileDownload } from '@hermes/plugin-sdk'
import { createElement as h, useState, useEffect, useLayoutEffect, useRef, useCallback, memo, Component, Fragment, startTransition } from 'react'

const needsNative='[data-slot="tool-approval-card"],[data-slot*="clarify"],[data-slot="aui_error-card"],[role=alertdialog],[role=alert],form,input:not([type=hidden]):not(.task-list-item > input[type=checkbox]:disabled),textarea,[contenteditable=true]'
const skin = `
.tc-shell {position:absolute;inset:0 0 auto;display:flex;flex-direction:column;min-height:0;justify-content:flex-start;pointer-events:none;color:var(--ui-text-primary)}
/* Reserve the top row in BOTH readers. Leave the native jump chip and composer alone. */
[data-chat-surface]:has(.tc-tabs) {--tc-bar-height:44px}
[data-chat-surface]:has(.tc-tabs) [data-slot=composer-bounds] {box-sizing:border-box;padding-top:var(--tc-bar-height)}
.tc-strip {display:flex;justify-content:center;align-items:center;position:relative;flex:none;height:var(--tc-bar-height);background:var(--ui-chat-surface-background);container-type:inline-size}
.tc-tabs {display:flex;gap:2px;align-items:center;padding:2px;border-radius:999px;background:color-mix(in srgb,var(--ui-text-primary) 4%,transparent)}
.tc-tabs,.tc-feed,.tc-latest {pointer-events:auto}
.tc-strip .tc-latest {width:44px;height:32px;padding:0;justify-content:center;color:var(--ui-accent)}
@media(max-width:900px),(pointer:coarse){[data-chat-surface]:has(.tc-tabs){--tc-bar-height:52px}}
@container (max-width:315px){.tc-tabs .tc-btn svg{display:none}.tc-tabs .tc-btn{padding-inline:6px}}
@container (max-width:245px){.tc-tabs .tc-btn{font-size:0;gap:0}.tc-tabs .tc-btn svg{display:block}}
.tc-btn {display:inline-flex;align-items:center;gap:6px;min-width:0;max-width:100%;padding:5px 11px;min-height:32px;font:inherit;font-size:13px;line-height:1.35;cursor:pointer;touch-action:manipulation;border:0;border-radius:999px;color:var(--ui-text-secondary);background:transparent;text-align:left;overflow-wrap:anywhere}
.tc-btn:hover,.tc-btn[aria-pressed=true],.tc-ask {background:color-mix(in srgb,var(--ui-text-primary) 8%,transparent);color:var(--ui-text-primary)}
.tc-btn svg {width:16px;height:16px;flex:none}
.tc-btn[aria-expanded=true] > svg {transform:rotate(90deg)}
.tc-label,.tc-progress,.tc-pulse {display:inline-flex;align-items:center;gap:7px;min-width:0}
.tc-label {flex-wrap:wrap;text-align:left}
.tc-preview {color:var(--ui-text-primary);font:12px/1.5 var(--font-mono,monospace);overflow-wrap:anywhere;min-width:0}
.tc-pulse {gap:3px;min-height:16px}
.tc-pulse i {width:4px;height:4px;border-radius:50%;background:currentColor}
@keyframes tc-rise {0%,60%,100%{opacity:.45;transform:translateY(0)}30%{opacity:1;transform:translateY(-3px)}}
@media(prefers-reduced-motion:no-preference){.tc-pulse i{animation:tc-rise 1.15s ease-in-out infinite}.tc-pulse i:nth-child(2){animation-delay:.14s}.tc-pulse i:nth-child(3){animation-delay:.28s}}
.tc-btn:focus-visible,.tc-feed:focus-visible {outline:2px solid var(--ui-accent);outline-offset:-2px}
.tc-feed {flex:1;min-height:0;overflow:auto;overscroll-behavior:contain;overflow-anchor:none;scrollbar-width:thin;user-select:text;line-height:1.55;font-size:var(--conversation-text-font-size,15px);background:var(--ui-chat-surface-background)}
.tc-page {box-sizing:border-box;width:100%;max-width:var(--portal-column-conversation,var(--composer-width,100%));margin:auto;padding:18px 24px 22px;overflow-wrap:anywhere}
.tc-exchange {min-width:0;padding:8px 0 18px}
.tc-ask {width:fit-content;max-width:88%;margin:0 0 10px auto;padding:10px 16px;border-radius:16px}
.tc-answer,.tc-ask,.tc-assets {min-width:0;overflow-wrap:anywhere}
.tc-answer {margin:8px 0;display:flow-root;max-width:100%}
.tc-prompt {position:sticky;top:0;z-index:3;display:flow-root;background:var(--ui-chat-surface-background);padding-top:4px;overflow-anchor:none}
.tc-prompt .tc-ask {margin-bottom:6px;box-sizing:border-box}
.tc-prompt .tc-ask {max-height:calc(4lh + 20px);overflow:hidden}
.tc-prompt[data-clamped=true] .tc-ask {mask-image:linear-gradient(to bottom,black 55%,transparent);cursor:pointer}
.tc-prompt[data-expanded=true] {position:relative}
.tc-prompt[data-expanded=true] .tc-ask {max-height:none;cursor:pointer}
.tc-prompt:focus-visible {outline:2px solid var(--ui-accent)}
@media(max-width:639.98px){
  .tc-prompt .tc-ask {max-height:calc(1lh + 20px)}
  .tc-prompt[data-clamped=true] .tc-ask {mask-image:linear-gradient(to right,black calc(100% - 3rem),transparent)}
  .tc-prompt[data-clamped=true] .tc-ask:dir(rtl) {mask-image:linear-gradient(to left,black calc(100% - 3rem),transparent)}
}
.tc-feed [data-slot=aui_markdown-image] {display:block;max-width:100%;isolation:isolate;overflow:clip}
.tc-feed .aui-md [data-slot=aui_markdown-image] img {margin:0!important;display:block;max-width:100%;max-height:100%;object-fit:contain}
.tc-assets {margin:4px 0 12px auto;max-width:min(100%,380px);width:fit-content}
.tc-assets:has(.tc-answer) {width:min(100%,380px)}
.tc-assets [data-slot=aui_markdown-image] {margin-inline-start:auto}
.tc-assets .tc-btn {background:color-mix(in srgb,var(--ui-text-primary) 8%,transparent);color:var(--ui-text-primary)}
.tc-assets .tc-btn:hover {background:var(--chrome-action-hover)}
.tc-assets img,.tc-answer img,.tc-feed video {max-width:100%;height:auto;object-fit:contain}
.tc-feed :is(pre,table) {max-width:100%;overflow:auto}
.tc-tools {padding-inline-start:14px;min-width:0}
.tc-work {margin:4px 0;color:var(--ui-text-secondary);font-size:13px;font-variant-numeric:tabular-nums}
.tc-work .tc-answer {color:var(--ui-text-primary);font-size:var(--conversation-text-font-size,15px)}
.tc-detail pre {padding:12px;background:color-mix(in srgb,var(--ui-text-primary) 6%,transparent);border-radius:12px;max-height:40vh;overflow:auto;white-space:pre-wrap;overflow-wrap:anywhere;margin:6px 0 12px;font:13px/1.5 var(--font-mono,monospace)}
.tc-prose {white-space:pre-wrap}
.tc-command {margin:10px 0 16px;overflow-wrap:anywhere;font-size:0.92em;color:var(--ui-text-secondary)}
.tc-command strong,.tc-ask small {display:block;color:var(--ui-text-primary);font-weight:600;margin-bottom:4px}
.tc-command .tc-prose {font:0.95em/1.55 var(--font-mono,monospace)}
.tc-settings {border:0;color:var(--ui-text-primary);padding:8px 0;max-width:620px;min-width:0;margin:0}
.tc-settings legend {font-size:16px;font-weight:600;padding:0}
.tc-settings label {display:flex;align-items:center;gap:12px;min-height:52px;padding:12px;border-radius:12px;cursor:pointer}
.tc-settings label:hover,.tc-settings label:has(:checked) {background:color-mix(in srgb,var(--ui-text-primary) 5%,transparent)}
.tc-settings input {flex:none;width:16px;height:16px;accent-color:var(--ui-accent)}
.tc-settings small {display:block;color:var(--ui-text-secondary);line-height:1.45;font-size:13px;margin-top:3px}
.tc-opening {padding:24px;text-align:center;color:var(--ui-text-secondary)}
/* Core can mount its thread before chat.overlay. Decide what paints from the
   saved default, not from when the focused session happens to be published.
   Preserve native layout for history, editing, command rows and approvals. */
[data-chat-surface]:has(.tc-shell[data-mode=t3]) [data-slot=composer-bounds] > * {
  visibility:hidden!important;opacity:0!important;pointer-events:none!important
}
/* Cover the first paint of the main chat only. A mounted reader takes over,
   including its explicit Native/error states. If the overlay never arrives,
   the animation expires and restores the original thread without JS. */
@keyframes tc-wait-for-reader {from,to {visibility:hidden;opacity:0;pointer-events:none}}
html[data-tc-first] [data-chat-surface][data-session-anchor=workspace][data-composer-target=main]:is([data-session-switching],[data-chat-landing=false]):not(:has(.tc-shell))
  [data-slot=composer-bounds]:not(:has(${needsNative},[role=dialog])) > [data-slot=thread] {
  animation:tc-wait-for-reader 1ms step-end 8s 1 backwards
}

.tc-tabs .tc-focus {justify-content:center;width:40px;padding:0;color:var(--ui-text-secondary)}
.tc-tabs .tc-focus[aria-pressed=true] {color:var(--ui-accent);background:color-mix(in srgb,var(--ui-accent) 14%,transparent)}
@container (max-width:360px){.tc-tabs .tc-btn:not(.tc-focus,.tc-latest) svg{display:none}.tc-tabs .tc-btn{padding-inline:6px}}
@container (max-width:315px){.tc-tabs .tc-focus svg,.tc-tabs .tc-latest svg{display:block}}
@container (max-width:245px){.tc-tabs .tc-btn:not(.tc-focus,.tc-latest) svg{display:block}}
.tc-feed[data-focus=true] .tc-prompt {position:relative;top:auto;background:none}
.tc-feed[data-focus=true] .tc-prompt .tc-ask {max-height:none;overflow:visible;mask-image:none;cursor:auto;max-width:100%}
.tc-feed[data-focus=true] .tc-exchange {padding-bottom:8px}
.tc-feed[data-focus=true] .tc-actions {display:none}
.tc-brief {display:flex;align-items:flex-start;gap:9px;padding:9px 10px;min-height:44px;width:100%;font:inherit;font-size:.97em;line-height:1.45;text-align:start;border:0;border-radius:10px;background:none;color:var(--ui-text-secondary);cursor:pointer}
.tc-brief:hover,.tc-brief:focus-visible {background:color-mix(in srgb,var(--ui-text-primary) 5%,transparent)}
.tc-brief span {flex:1;min-width:0;overflow-wrap:anywhere;max-height:2.9em;overflow:hidden;mask-image:linear-gradient(to bottom,black 65%,transparent)}
.tc-brief svg {flex:none;width:16px;height:20px}
.tc-feed[data-visible=no] {visibility:hidden!important;pointer-events:none!important}
.tc-actions {display:flex;justify-content:flex-end;margin:-8px 0 4px;gap:2px}
.tc-actions .tc-btn {justify-content:center;padding:6px;width:32px;opacity:.75}
.tc-actions .tc-btn:is(:hover,:focus-visible) {opacity:1;color:var(--ui-text-primary)}
.tc-notice {flex:none;display:flex;align-items:center;justify-content:center;gap:5px;font-size:13px;pointer-events:auto;background:var(--ui-chat-surface-background)}
@media(max-width:900px),(pointer:coarse){.tc-btn {min-height:44px;min-width:44px;padding-inline:8px}.tc-page {padding-inline:14px}.tc-ask{max-width:95%}.tc-tools{padding-inline-start:8px}}
`
const paths={focus:'M4 4h16v11H9l-5 4zM8 8h8M8 11h5',edit:'M4 20l4-1L20 7l-3-3L5 16zM14 7l3 3',restore:'M3 4v6h6M3 10a9 9 0 1 1 2 8M12 7v5l3 2',native:'M3 4h18v12H9l-6 4z',reader:'M4 5h16M4 12h11M4 19h16',down:'M12 4v16m-7-7 7 7 7-7',arrow:'M9 5l7 7-7 7',file:'M5 3h9l5 5v13H5zM14 3v6h5M8 13h8M8 17h5'}
function button(label,onClick,icon='arrow',extra={}) {
  return h('button',{type:'button',className:'tc-btn',onClick,...extra},
    h('svg',{viewBox:'0 0 24 24','aria-hidden':true,fill:'none',stroke:'currentColor',strokeWidth:1.8,strokeLinecap:'round',strokeLinejoin:'round'},h('path',{d:paths[icon]})),label)
}
class TextFallback extends Component {
  state={failed:false}
  static getDerivedStateFromError(){return {failed:true}}
  render(){return this.state.failed?h('div',{className:'tc-prose'},this.props.text):this.props.children}
}
const Rich=memo(function Rich({text,user=false}) {
  if(!text)return null
  return h('div',{dir:'auto',className:user?'tc-ask':'tc-answer'},
    h(TextFallback,{text},h(MessageTextContent,{text,media:!user})))
})
// Hermes stores uploaded files on leading lines, and image refs after the caption.
function PinnedPrompt({text,pending=false,focus=false}) {
  const node=useRef(null),[long,measure]=useState(false),[open,expand]=useState(false)
  useLayoutEffect(()=>{
    const el=node.current?.firstElementChild
    if(!el||open||focus)return
    const obs=new ResizeObserver(()=>measure(el.scrollHeight>el.clientHeight+1))
    obs.observe(el);return ()=>obs.disconnect()
  },[open,text,focus])
  if(!text)return null
  const toggle=e=>{
    if(e.target.closest('a,button,input,video')||window.getSelection()?.toString())return
    expand(value=>!value)
  }
  return h('div',{ref:node,className:'tc-prompt','data-clamped':long&&!open,'data-expanded':open,
    'data-tc-send':pending?'pending':undefined,...(long&&!focus?{role:'button',tabIndex:0,'aria-expanded':open,
      title:open?'Collapse question':'Show full question',onClick:toggle,onKeyDown:e=>{
        if(e.target===e.currentTarget&&(e.key==='Enter'||e.key===' ')){e.preventDefault();expand(value=>!value)}
      }}:{})},h(Rich,{text,user:true}))
}
function Prompt({text,download,focus}) {
  const files=[],lines=text.split(/\r?\n/)
  const ref=/^@(image|file|folder):(?:"([^"\n]+)"|'([^'\n]+)'|`([^`\n]+)`|(\S+))\s*$/
  function peel(index,types) {
    const m=ref.exec(lines.at(index)||'');if(!m||!types.includes(m[1]))return false
    const path=m.slice(2).find(Boolean)
    if(!path||/[\x00-\x1f]/.test(path)||/^\w+:\/\//.test(path))return false
    files.push({path,type:m[1]});lines.splice(index,1);return true
  }
  while(peel(0,['file','folder','image'])){
    while(lines[0]==='')lines.shift()
  }
  const suffix=[]
  while(['[image]','[screenshot]',''].includes(lines.at(-1)))suffix.unshift(lines.pop())
  const images=[]
  // Older native-vision rows pair one routing hint with each placeholder.
  // Only lift a complete trailing block; leave quoted examples alone.
  const hints=suffix.filter(Boolean).map((_,i)=>/^\[Image attached(?: at)?: ([^\n\]]+)\]$/.exec(lines[lines.length-1-i]||''))
  if(hints.length&&hints.every(m=>m&&/^(?:\/|~\/|[a-z]:[\\/])/i.test(m[1]))){
    lines.splice(-hints.length)
    for(const hint of hints)images.unshift({type:'image',path:hint[1]})
  }
  // Attachment lines belong to the prompt, including image-only messages
  // and multiple uploads separated by blank lines.
  while(peel(-1,['image'])){
    images.unshift(files.pop())
    while(lines.at(-1)==='')lines.pop()
  }
  const placeholders=suffix.filter(Boolean)
  const imageCount=images.length+files.filter(file=>file.type==='image').length
  if(!imageCount||placeholders.length!==imageCount)lines.push(...suffix)
  files.push(...images)
  return h(Fragment,null,h(PinnedPrompt,{focus,text:lines.join('\n').trim()}),files.map(({path,type},i)=>{
    const name=path.split(/[\\/]/).pop()||path
    const image=type==='image'||/\.(?:png|jpe?g|webp|gif|avif|mp4|webm|mov|wav|mp3|ogg)$/i.test(path)
    return h('div',{className:'tc-assets',key:i},image&&!path.includes('"')?
      h(Rich,{text:`MEDIA:"${path}"`}):type==='folder'?h('span',{title:path},name):
      button(name,()=>download(path,name),'file',{title:`Download ${name}`,'aria-label':`Download ${name}`}))
  }))
}
const toolIcons={skill_view:'book',skill_manage:'bookmark',web_search:'globe',web_extract:'link',
  execute_code:'code',terminal:'terminal',read_file:'file',write_file:'save',patch:'edit',search_files:'search',
  delegate_task:'organization',vision_analyze:'eye',todo_list:'checklist',process_manage:'server-process',
  tool_describe:'info',tool_search:'extensions',memory:'database',clarify:'question'}
function hint(tool){
  if(tool.preview)return tool.preview
  let args=tool.live?.input
  if(typeof args==='string'){try{args=JSON.parse(args)}catch{return ''}}
  const field={skill_view:'name',skill_manage:'name',web_search:'query',execute_code:'code',terminal:'command',
    search_files:'pattern',read_file:'path',write_file:'path',patch:'path'}[tool.name]
  let text=field&&args?.[field]
  if(typeof text!=='string'||/password|passwd|secret|token|api.?key|authorization|bearer|private.key|sk-|ghp_|:\/\/[^/ ]+@|[a-z0-9_]{32,}/i.test(text.slice(0,512)))return ''
  if(field==='path')text=text.split(/[\\/]/).pop()
  const short=Array.from(text.slice(0,512).trim().replace(/\s+/g,' ')),limit=field==='name'?64:16
  return short.slice(0,limit).join('')+(short.length>limit?'…':'')
}
function toolLabel(tool,total){
  const name=tool.name,title=name.replaceAll('_',' '),preview=hint(tool)
  return h('span',{className:'tc-label','data-tool':name},
    h(Codicon,{name:toolIcons[name]||'tools',size:15,'aria-hidden':true}),
    h('span',null,total?`${title[0].toUpperCase()+title.slice(1)} × ${total}`:`${tool.index} · ${title}`),
    preview&&h('span',{className:'tc-preview',title:preview},preview),tool.running?'running':null)
}
function progress(text){
  return h('span',{className:'tc-progress'},h('span',{className:'tc-pulse','aria-hidden':true},
    ...[0,1,2].map(i=>h('i',{key:i}))),text)
}
function Fold({label,children,onOpen}) {
  const [open,set]=useState(false)
  return h('div',null,button(label,()=>{if(!open)onOpen?.();set(!open)},'arrow',{'aria-expanded':open}),
    open&&h('div',{className:'tc-tools'},children))
}
function Details({data}) {
  return h('div',{className:'tc-detail'},['input','output'].map(key=>data[key]!=null&&h('div',{key},
    h('strong',null,key==='input'?'Input':'Output'),h('pre',null,typeof data[key]==='string'?data[key]:JSON.stringify(data[key],null,2)))))
}
function Call({tool,read,turn}) {
  const [data,set]=useState(null),[error,fail]=useState(false)
  async function load(){
    if(data||tool.live)return
    fail(false)
    try{set(await read({turn,detail:tool.id}))}catch{fail(true)}
  }
  return h(Fold,{label:toolLabel(tool),onOpen:load},
    error?button('Retry result',load):tool.live||data?h(Details,{data:tool.live||data}):'Loading…')
}
// Prose and other tool types break runs. Every call retains its own identity.
function Steps({items,turn,read}) {
  const runs=[];let index=0
  for(const item of items){
    if(item.text!==undefined){runs.push(item);continue}
    const prev=runs.at(-1),call={...item,index:++index}
    if(prev?.calls&&prev.name===call.name)prev.calls.push(call)
    else runs.push({name:call.name,calls:[call]})
  }
  return runs.map((run,i)=>{
    if(!run.calls)return h(Rich,{key:'note'+i,text:run.text})
    const calls=run.calls.map(tool=>h(Call,{key:tool.id,tool,turn,read}))
    if(calls.length===1)return calls[0]
    return h(Fold,{key:'group'+run.calls[0].id,label:toolLabel(run.calls[0],calls.length)},calls)
  })
}
function Work({t,read}) {
  const [list,set]=useState(null),[error,fail]=useState(false)
  const notes=t.answers.slice(0,-1).map((text,i)=>({text,order:t.order?.[i]??i}))
  const count=t.tools
  if(!count&&!notes.length)return null
  async function load(){
    if(!count||list?.length===count)return
    fail(false)
    try{set((await read({turn:t.id})).tools)}catch{fail(true)}
  }
  const label=count?`${count} tool call${count===1?'':'s'}`:`${notes.length} earlier repl${notes.length===1?'y':'ies'}`
  return h('div',{className:'tc-work'},h(Fold,{label,onOpen:load},error?button('Retry activity',load):
    count&&!list?'Loading…':h(Steps,{items:[...notes,...(list||[])].sort((a,b)=>a.order-b.order),turn:t.id,read})))
}
// Only open the host editor or confirmation. Never submit, confirm or rewind here.
// The physical saved row is distinct from the paging address after compaction.
function PromptActions({turn,act}){
  if(turn.kind!=='prompt'||!Number.isSafeInteger(turn.promptId)||turn.promptId<=0)return null
  return h('div',{className:'tc-actions'},
    button(null,e=>act(e.currentTarget,turn,'edit'),'edit',{title:'Edit message','aria-label':'Edit message'}),
    button(null,e=>act(e.currentTarget,turn,'restore'),'restore',{title:'Restore checkpoint and rerun…','aria-label':'Restore checkpoint'}))
}
// A short plain-text preview keeps rich content and tool details out of the browsing layout.
function FocusReply({text,tools,children,onExpand}){
  const trigger=useRef(null)
  const [open,setOpen]=useState(false)
  useLayoutEffect(()=>{
    if(open&&trigger.current)onExpand(trigger.current)
  },[open,onExpand])
  const preview=text?.slice(0,420)
    .replace(/!?\[([^\]]+)\]\([^)]+\)/g,'$1').replace(/^(?:#{1,6}|>|[-+*])\s+/gm,'')
    .replace(/(\*\*|__|~~|`)(.+?)\1/g,'$2').replace(/\s+/g,' ').trim()
  if(!preview&&!tools)return null
  return h(Fragment,null,button(h('span',{dir:'auto'},open?'Collapse reply':preview||`${tools} tool calls`),
    ()=>setOpen(v=>!v),'arrow',{ref:trigger,className:'tc-btn tc-brief','aria-expanded':open,'aria-label':open?'Collapse reply':'Show full reply'}),open&&children)
}
const Exchange=memo(function Exchange({t,read,download,act,children,focus,onExpand}){
  const answer=t.answers.at(-1)
  const reply=h(Fragment,null,h(Work,{t,read}),h(Rich,{text:answer}))
  return h('article',{className:'tc-exchange','data-turn':t.id,'data-prompt-id':t.promptId},
    t.kind==='loop'?h('div',{className:'tc-command tc-prose'},t.ask):
    t.kind==='steer'?h('div',{className:'tc-ask tc-prose'},h('small',null,'Steered'),t.ask):
    t.ask&&h(Prompt,{text:t.ask,download,focus}),
    h(PromptActions,{turn:t,act}),
    focus?h(FocusReply,{text:answer,tools:t.tools,onExpand},reply):reply,children)
})
function Live({steps,text,busy,focus,onExpand}){
  const count=steps.filter(x=>x.live).length
  if(focus)return h(FocusReply,{onExpand,text:text||(busy?'Working…':'Finished'),tools:count},h(Live,{steps,text,busy}))
  const summary=`${count} tool call${count===1?'':'s'}`
  return h('div',null,h('div',{className:'tc-work'},count?
    h(Fold,{label:busy?progress(summary):`Finished · ${summary}`},h(Steps,{items:steps})):
    busy?h('span',{role:'status'},progress('Working')):null),h(Rich,{text}))
}

// Memory only, scoped to the open gateway and stored conversation. Never
// put transcripts, tool arguments or file results in persistent storage.
const recent=new Map()
const pref='conversation-view-v1'
let preference
const modeKey='default-view-v1'
const modes=[['t3','T3 Chat','Open each session in T3, even after a temporary switch to Native.'],
  ['native','Native Chat','Open each session in the original Hermes view.'],
  ['last','Remember last used','Use the view you last selected in the chat toolbar.']]
const modeListeners=new Set()
function viewMode(ctx){
  const value=ctx.storage.get(modeKey,'t3')
  return modes.some(([id])=>id===value)?value:'t3'
}
function wantsT3(ctx){
  const mode=viewMode(ctx)
  return mode==='last'?(preference??(ctx.storage.get(pref,true)===true)):mode==='t3'
}
function ChatSettings({ctx}){
  const [mode,setMode]=useState(()=>viewMode(ctx)),[error,setError]=useState(false)
  function select(value){
    try{
      ctx.storage.set(modeKey,value)
      if(viewMode(ctx)!==value)throw Error()
      setError(false);setMode(value);modeListeners.forEach(fn=>fn())
    }catch{setError(true)}
  }
  return h('fieldset',{className:'tc-settings'},h('legend',null,'Default chat view'),
    modes.map(([value,title,hint])=>h('label',{key:value},
      h('input',{type:'radio',name:'tc-mode',value,checked:mode===value,onChange:()=>select(value)}),
      h('span',null,h('strong',null,title),h('small',null,hint)))),
    error&&h('p',{role:'alert'},'Could not save the default view.'))
}
function remember(key,data){
  recent.delete(key)
  if(data.turns.length<=100&&JSON.stringify(data.turns).length<=750000)recent.set(key,data)
  while(recent.size>5)recent.delete(recent.keys().next().value)
}
function lookup(key){
  const entry=recent.get(key)
  if(entry&&Date.now()-entry.time<120000)return entry
  recent.delete(key)
}


// Hermes keeps command replies and optimistic sends in the mounted thread,
// sometimes only there. Observe its public rows, never the draft or a secret field.
const nativeRow='[data-slot=aui_user-message-root][data-message-id],[data-slot=aui_system-message-root][data-message-id]'
const norm=value=>value?.replace(/\s+/g,' ').trim()||''
function readExtras(surface){
  const rows=surface.querySelectorAll('[data-slot=composer-bounds] :is('+nativeRow+')')
  const out=[]
  let prior=0
  for(const el of rows){
    const id=el.dataset.messageId
    if(el.dataset.role==='user'){
      const saved=/^history-synthetic-user-row-(\d+)/.exec(id)
      if(saved){prior=Number(saved[1]);continue}
      const text=el.querySelector('[data-slot=aui_user-message-text]')?.textContent?.trim()
      if(text&&id.startsWith('user-'))out.push({id,prior,text,kind:'pending'})
      continue
    }
    const label=el.firstElementChild?.textContent?.trim()||''
    const text=el.querySelector(':scope > .whitespace-pre-wrap')?.textContent?.trim()
    if(!text||el.querySelector('[data-slot=aui_background-result],form,input,button'))continue
    if(label.startsWith('/')&&el.firstElementChild.classList.contains('font-mono')){
      out.push({id,prior,text,label,kind:'command'})
    }else if(el.querySelector('.codicon-compass'))out.push({id,prior,text,kind:'steer'})
    else if(/^\[(btw|bg|background)\b/i.test(text))out.push({id,prior,text,kind:'command'})
  }
  for(const el of surface.querySelectorAll('[data-slot=portal-composer-queued] > span:last-child,[data-slot=status-section]:has(.codicon-layers) [data-slot=status-row] p')){
    const text=el.textContent.trim()
    if(text&&!out.some(r=>r.text===text))out.push({id:'queued-'+out.length,prior,text,kind:'queued'})
  }
  return out
}
function extrasRow(row,focus){
  if(row.kind==='command')return h('div',{key:row.id,className:'tc-command'},
    row.label&&h('strong',null,row.label),h('div',{className:'tc-prose'},row.text))
  if(row.kind==='pending')return h(PinnedPrompt,{key:row.id,text:row.text,pending:true,focus})
  return h('div',{key:row.id,className:'tc-ask tc-prose','data-tc-send':row.kind},
    row.kind!=='pending'&&h('small',null,row.kind==='steer'?'Steered':'Queued'),row.text)
}
function threadRows(turns,count,extras,read,download,act,focus,onExpand,liveRow){
  const visible=turns.slice(-count),tail=[],groups=new Map(),used=new Set()
  for(const row of extras){
    const prior=turns.find(t=>t.id===row.prior||t.promptId===row.prior)
    if(row.kind!=='command'){
      const match=turns.find(t=>!used.has(t.id)&&t.id>(prior?.id||row.prior)&&norm(t.ask)===norm(row.text))
      if(match){used.add(match.id);continue}
    }
    if(row.kind==='command'&&prior){
      if(!groups.has(prior.id))groups.set(prior.id,[])
      groups.get(prior.id).push(extrasRow(row,focus))
    }else tail.push(extrasRow(row,focus))
  }
  const inside=visible.length&&!tail.length&&liveRow
  return [...visible.flatMap(t=>[h(Exchange,{key:t.id,t,read,download,act,focus,onExpand},inside&&t===visible.at(-1)?liveRow:null),
    ...(groups.get(t.id)||[])]),...tail,!inside&&liveRow]
}
// Match the stored user row rather than comparing scroll percentages: the
// two views have different heights and may have loaded different pages.
function readingPoint(box,native,submissions){
  if(!box)return null
  if(box.scrollHeight-box.clientHeight-box.scrollTop<=3)return {bottom:true}
  const rect=box.getBoundingClientRect(),mark=rect.top+rect.height*.4
  const groups=box.querySelectorAll(native?'[data-slot=aui_message-group]':'.tc-exchange[data-prompt-id]')
  let best=null,distance=Infinity
  for(const group of groups){
    const r=group.getBoundingClientRect()
    if(r.bottom<=rect.top||r.top>=rect.bottom)continue
    const d=Math.max(0,r.top-mark,mark-r.bottom)
    if(d>=distance)continue
    const key=native?group.querySelector('[data-slot=aui_user-message-root]')?.dataset.messageId:null
    const id=native?Number(/^history-synthetic-user-row-(\d+)/.exec(key)?.[1])||[...submissions].find(([,v])=>v===key)?.[0]:Number(group.dataset.promptId)
    if(!id)continue
    best={id,offset:r.top-rect.top,progress:(mark-r.top)/Math.max(1,r.height)};distance=d
  }
  return best
}
function restorePoint(box,group,point){
  const r=group.getBoundingClientRect(),rect=box.getBoundingClientRect()
  const offset=point.offset<0&&r.height>rect.height ? rect.height*.4-r.height*point.progress : point.offset
  box.scrollTop+=r.top-rect.top-offset
}
function Reader({ctx,sid,runtime,profile,connection,busy,top}) {
  const key=JSON.stringify([connection,profile,sid])
  const [enabled,enable]=useState(()=>wantsT3(ctx))
  useLayoutEffect(()=>{
    const apply=()=>{pendingAction.current=null;inform('');enable(wantsT3(ctx))}
    modeListeners.add(apply);return ()=>modeListeners.delete(apply)
  },[ctx])
  const [cached]=useState(()=>enabled?lookup(key):null)
  const initial=useRef(true)
  const [turns,setTurns]=useState(cached?.turns??null),[error,fail]=useState(null),[away,setAway]=useState(!!cached?.held)
  const [count,setCount]=useState(cached?.count??3)
  const [live,paint]=useState(null),[protectedUI,protect]=useState(false)
  const shell=useRef(),feed=useRef(),page=useRef(),scroll=useRef(null),follow=useRef(!cached?.held)
  const history=useRef({first:cached?.first||0,more:cached?.more||false,time:cached?.time||0})
  const position=useRef(cached?.offset||0),direction=useRef(0),touch=useRef(null),drag=useRef(false)
  const active=enabled&&!protectedUI,show=active&&turns!==null
  useLayoutEffect(()=>{
    if(!turns)return
    return ()=>remember(key,{...history.current,turns,count,held:!follow.current,offset:position.current})
  },[key,turns,count])
  const [download]=useState(()=>captureGatewayFileDownload())
  const read=useCallback(async(params={})=>{
    function valid(){return host.state.connectionId.get()===connection&&host.state.focusedStoredSessionId.get()===sid&&host.state.profile.get()===profile}
    if(!valid())throw Error('Stale conversation')
    const data=await ctx.rest('/conversation?'+new URLSearchParams({sid,profile,...params}))
    if(!valid()||data.sid!==sid||data.profile!==profile)throw Error('Stale response')
    return data
  },[ctx,sid,connection,profile])
  // For new messages the native row keeps its optimistic id after persistence.
  // Pair only the exact submission id from this session's completion receipt.
  const submissions=useRef(new Map())
  useLayoutEffect(()=>host.onEvent('message.complete',e=>{
    if(e.replayed||(e.session_id!==runtime&&e.session_id!==sid)||
       (e.profile&&e.profile!==profile)||(e.connectionId&&e.connectionId!==connection))return
    const receipt=e.payload?.persisted_turn
    const id=receipt?.user_row_id,token=receipt?.submission_id
    if(!Number.isSafeInteger(id)||id<=0||!token||typeof token!=='string')return
    const ids=submissions.current
    ids.set(id,'user-'+token)
    if(ids.size>128)ids.delete(ids.keys().next().value)
  }),[runtime,sid,profile,connection])
  const pendingAction=useRef(null),revising=useRef(false)
  const [notice,inform]=useState('')
  useLayoutEffect(()=>()=>{pendingAction.current=null},[])
  const act=useCallback(async (source,turn,kind)=>{
    if(pendingAction.current)return
    const surface=shell.current?.closest('[data-chat-surface]')
    const bounds=surface?.querySelector('[data-slot=composer-bounds]')
    if(!bounds)return
    const ticket={}
    pendingAction.current=ticket
    const valid=()=>pendingAction.current===ticket&&source.isConnected&&bounds.isConnected&&
      source.closest('.tc-feed')?.dataset.visible==='yes'&&shell.current?.closest('[data-chat-surface]')===surface&&
      host.state.focusedStoredSessionId.get()===sid&&host.state.focusedSessionId.get()===runtime&&
      host.state.connectionId.get()===connection&&host.state.profile.get()===profile&&
      host.state.gatewayProfile.get()===profile&&!bounds.querySelector(needsNative)
    const selector=`[data-slot=aui_user-message-root][data-message-id="history-synthetic-user-row-${turn.promptId}"]`
    const pause=()=>new Promise(resolve=>setTimeout(resolve,100))
    const fallback='Hermes could not open this exact message. Try Native Chat.'
    try{
      inform('Finding message…')
      const deadline=Date.now()+6500
      let previous=null,lastClick=0
      while(valid()&&Date.now()<deadline){
        const optimistic=submissions.current.get(turn.promptId)
        const saved=bounds.querySelectorAll(selector)
        const matches=saved.length||!optimistic?saved:bounds.querySelectorAll(
          `[data-slot=aui_user-message-root][data-message-id="${globalThis.CSS.escape(optimistic)}"]`)
        if(matches.length===1){
          const row=matches[0]
          const control=kind==='restore'?row.querySelector('[data-slot=aui_user-bubble-tail] button[aria-label="Restore checkpoint"]'):
            row.querySelector('[data-slot=aui_user-touch-edit],button[aria-label="Edit message"]')
          if(!control||control.disabled||!valid())break
          inform('');revising.current=true;history.current.time=0;recent.delete(key)
          if(kind==='edit')row.scrollIntoView({block:'center',behavior:'instant'})
          control.click()
          if(kind==='edit'){
            for(let i=0;i<10&&pendingAction.current===ticket&&bounds.isConnected;i++){
              const input=bounds.querySelector('[data-slot=aui_edit-composer-root] [contenteditable=true]')
              if(input){input.scrollIntoView({block:'center',behavior:'instant'});input.focus({preventScroll:true});return}
              await pause()
            }
            if(valid())inform(fallback)
          }
          return
        }
        if(matches.length>1)break
        // Ask the native transcript for older rows. Never guess by prompt text or ordinal.
        const earlier=bounds.querySelector('[data-slot=aui_thread-content] > button:first-child')
        const first=bounds.querySelector('[data-message-id]')?.dataset.messageId
        if(earlier?.textContent.trim()==='Show earlier messages'&&first&&first!==previous){
          previous=first;lastClick=Date.now();earlier.click()
        }else if(!lastClick) {
          if(Date.now()>deadline-5400)break
        }else if(Date.now()-lastClick>2200)break
        await pause()
      }
      if(valid())inform(fallback)
      else if(pendingAction.current===ticket)inform('')
    }catch{if(valid())inform(fallback)}finally{
      if(pendingAction.current===ticket)pendingAction.current=null
    }
  },[sid,profile,runtime,connection,key])
  // A confirmed edit or restore can remove an arbitrary suffix. Drop the old
  // page window on the next run, even if the host editor hid the reader.
  const [revision,revise]=useState(0)
  useLayoutEffect(()=>host.state.busy.listen(value=>{
    if(!value||!revising.current)return
    revising.current=false;recent.delete(key);initial.current=true
    history.current={first:0,more:false,time:0};follow.current=true;scroll.current=null
    setTurns(null);setCount(3);setAway(false);setExtras([]);revise(n=>n+1)
  }),[key])
  const [extras,setExtras]=useState([])
  const waiting=useRef(false)
  waiting.current=extras.some(row=>row.kind==='pending'||row.kind==='steer')
  const [loop,setLoop]=useState(''),[tick,setTick]=useState('')
  const controlVersion=useRef(0)
  function updateLoop(info){
    setLoop(info?`Loop · ${info.status} · ${info.ticks_fired} runs`:'')
    if(!info)setTick('')
  }
  useEffect(()=>{
    if(!active||!runtime)return
    let disposed=false
    const version=controlVersion.current
    host.request('session.control.read',{session_id:runtime},5000).then(result=>{
      if(!disposed&&version===controlVersion.current&&result?.control&&
         host.state.focusedSessionId.get()===runtime&&host.state.focusedStoredSessionId.get()===sid&&
         host.state.connectionId.get()===connection&&host.state.profile.get()===profile)updateLoop(result.control.loop)
    }).catch(()=>{})
    return ()=>{disposed=true}
  },[runtime,sid,profile,connection,active])
  useLayoutEffect(()=>{
    const surface=shell.current.closest('[data-chat-surface]')
    if(!surface){protect(true);return}
    let frame=0,seen=''
    const sync=()=>{
      frame=0
      if(!shell.current||host.state.focusedStoredSessionId.get()!==sid||host.state.focusedSessionId.get()!==runtime)return
      const rows=readExtras(surface),sig=JSON.stringify(rows)
      if(sig!==seen){seen=sig;setExtras(rows)}
    }
    const guard=()=>{
      const bounds=surface.querySelector('[data-slot=composer-bounds]')
      const dialogs=surface.querySelectorAll('[data-slot=tool-approval-fallback],[role=dialog],[role=alertdialog]')
      protect(!bounds||!!bounds.querySelector(needsNative)||Array.from(dialogs).some(el=>
        !shell.current?.contains(el)&&!el.closest('[hidden],[aria-hidden=true]')&&el.getClientRects().length>0))
    }
    guard();sync()
    const obs=new MutationObserver(changes=>{
      let check=false
      for(const change of changes){
        const node=change.target.nodeType===1?change.target:change.target.parentElement
        if(!node||shell.current?.contains(node))continue
        if(change.type==='characterData'&&!node.closest(nativeRow))continue
        if(node.closest('[data-slot=aui_assistant-message-content]')&&change.type==='characterData')continue
        if(change.type!=='characterData')check=true
        if(!frame&&(node.closest(nativeRow+', [data-slot=portal-composer-queued], [data-slot=status-stack-section]')||
            [...change.addedNodes,...change.removedNodes].some(n=>n.nodeType===1&&(n.matches(nativeRow)||n.querySelector(nativeRow)||n.matches('[data-slot=portal-composer-queued],[data-slot=status-row]')))))frame=requestAnimationFrame(sync)
      }
      if(check)guard()
    })
    obs.observe(surface,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['hidden','aria-hidden','open','disabled','type','data-message-id']})
    return ()=>{obs.disconnect();cancelAnimationFrame(frame)}
  },[sid,runtime])
  const [promptFocus,setPromptFocus]=useState(false)
  const focusAnchor=useRef(null)
  // Expanding is a reading action, not new output. Anchor the control before
  // the resize observer can follow the enlarged reply to its last line.
  const openReply=useCallback(node=>{
    const box=feed.current
    if(!box?.contains(node))return
    transfer.current=null;direction.current=0;follow.current=false
    const y=node.getBoundingClientRect().top-box.getBoundingClientRect().top+box.scrollTop
    scroll.current={node,y}
    box.scrollTop=Math.max(0,y-8)
    position.current=box.scrollTop
    setAway(box.scrollHeight-box.clientHeight-box.scrollTop>1)
  },[])
  function toggleFocus(){
    const box=feed.current
    if(!box)return
    const rect=box.getBoundingClientRect(),line=rect.top+rect.height*.32
    const articles=page.current.querySelectorAll('article[data-prompt-id]')
    let target=null
    for(const item of articles){
      const r=item.getBoundingClientRect()
      if(r.bottom<=rect.top)continue
      if(r.top>=rect.bottom||r.top>line&&target)break
      target=item
    }
    const atEnd=follow.current&&box.scrollHeight-box.clientHeight-box.scrollTop<=2
    focusAnchor.current={target,offset:target?Math.max(0,target.getBoundingClientRect().top-rect.top):0,atEnd}
    transfer.current=null;scroll.current=null;direction.current=0
    setPromptFocus(value=>!value)
  }
  useLayoutEffect(()=>{
    const saved=focusAnchor.current,box=feed.current
    if(!saved||!box)return
    focusAnchor.current=null
    if(saved.atEnd)box.scrollTop=box.scrollHeight
    else if(saved.target?.isConnected)box.scrollTop+=saved.target.getBoundingClientRect().top-box.getBoundingClientRect().top-saved.offset
    position.current=box.scrollTop;follow.current=saved.atEnd;setAway(!saved.atEnd);rememberLine()
  },[promptFocus])
  function bottom(){
    transfer.current=null;direction.current=0;follow.current=true;setAway(false)
    const box=feed.current
    if(box){box.scrollTop=box.scrollHeight;position.current=box.scrollTop}
  }
  const transfer=useRef(null)
  const nativeBox=()=>shell.current?.closest('[data-chat-surface]')?.querySelector('[data-slot=composer-bounds] [data-slot=aui_thread-viewport]')
  function choose(value){
    if(enabled===value)return
    pendingAction.current=null;inform('')
    const point=readingPoint(value?nativeBox():feed.current,value,submissions.current)
    transfer.current=point?{...point,toReader:value,until:Date.now()+12000}:null
    if(value&&point){follow.current=!!point.bottom;setAway(!point.bottom);direction.current=0}
    preference=value
    try{ctx.storage.set(pref,value)}catch{}
    if(viewMode(ctx)==='last')modeListeners.forEach(fn=>fn())
    if(!value&&feed.current)position.current=feed.current.scrollTop
    fail(null);paint(null);scroll.current=null;enable(value)
  }
  useLayoutEffect(()=>{
    const point=transfer.current
    if(!point||point.toReader!==enabled||protectedUI)return
    const box=enabled?feed.current:nativeBox()
    if(error||Date.now()>point.until){transfer.current=null;return}
    if(!box||enabled&&!show)return
    if(point.bottom){box.scrollTop=box.scrollHeight;transfer.current=null;return}
    if(!enabled){
      const id=submissions.current.get(point.id)||`history-synthetic-user-row-${point.id}`
      const group=box.querySelector(`[data-message-id="${globalThis.CSS.escape(id)}"]`)?.closest('[data-slot=aui_message-group]')
      if(group)restorePoint(box,group,point)
      transfer.current=null;return
    }
    const index=turns.findIndex(t=>t.promptId===point.id)
    if(index<0){
      if(history.current.more&&turns.length&&turns[0].id>point.id){
        const frame=requestAnimationFrame(()=>{if(transfer.current===point)request.current?.(true)})
        return ()=>cancelAnimationFrame(frame)
      }
      transfer.current=null;return
    }
    const needed=Math.min(turns.length,turns.length-index+3)
    if(count<needed){setCount(needed);return}
    const group=page.current?.querySelector(`[data-prompt-id="${point.id}"]`)
    if(!group)return
    transfer.current=null;follow.current=false;scroll.current=null
    restorePoint(box,group,point);position.current=box.scrollTop;rememberLine()
  },[enabled,show,protectedUI,turns,count,error])
  function intent(delta){
    if(!delta)return
    transfer.current=null;direction.current=Math.sign(delta)
    if(delta<0&&feed.current?.scrollTop>0){follow.current=false;setAway(true);rememberLine()}
  }
  // Remember a visible block in document coordinates. Scrolling changes its
  // screen position, but only layout above it changes its document position.
  function rememberLine(){
    const box=feed.current
    if(!box||follow.current){scroll.current=null;return}
    const rect=box.getBoundingClientRect()
    const hit=document.elementFromPoint(rect.left+rect.width/2,rect.top+rect.height*.45)
    const node=hit?.closest('p,li,pre,tr,h1,h2,h3,h4,.tc-answer,.tc-work,article')
    if(node&&page.current?.contains(node)){
      scroll.current={node,y:node.getBoundingClientRect().top-rect.top+box.scrollTop}
    }else scroll.current=null
  }
  function align(){
    const box=feed.current,line=scroll.current
    if(!box||!show||transfer.current?.toReader)return
    // A compositor scroll may arrive before the wheel/touch callback.
    if(follow.current&&box.scrollTop<position.current-1&&box.scrollHeight-box.clientHeight-box.scrollTop>1){
      follow.current=false;setAway(true)
    }
    if(follow.current)box.scrollTop=box.scrollHeight
    else if(line?.node.isConnected){
      const delta=line.node.getBoundingClientRect().top-box.getBoundingClientRect().top+box.scrollTop-line.y
      if(Math.abs(delta)>.5)box.scrollTop+=delta
    }
    position.current=box.scrollTop
    rememberLine()
  }
  useLayoutEffect(()=>{
    if(!show)return
    const box=feed.current
    if(!transfer.current?.toReader)box.scrollTop=follow.current?box.scrollHeight:position.current
    position.current=box.scrollTop;rememberLine()
    const obs=new ResizeObserver(align)
    obs.observe(box);obs.observe(page.current)
    const release=()=>{drag.current=false}
    window.addEventListener('pointerup',release);window.addEventListener('pointercancel',release)
    return ()=>{obs.disconnect();window.removeEventListener('pointerup',release);window.removeEventListener('pointercancel',release)}
  },[show])
  useLayoutEffect(()=>{if(show)align()},[turns,show,live,count,extras,error])
  // Read ahead independently of rendering. Limit the unread buffer by both
  // rows and text; tool inputs, results and images are never prefetched here.
  const request=useRef(null)
  const reveal=useCallback(()=>{
    if(!turns||error)return
    if(count<turns.length)startTransition(()=>setCount(n=>Math.min(n+4,turns.length)))
    else request.current?.(true)
  },[turns,count,error])
  useEffect(()=>{
    if(!show||error)return
    const box=feed.current
    const id=requestAnimationFrame(()=>{
      if(box.scrollTop<Math.max(3000,box.clientHeight*5))reveal()
    })
    return ()=>cancelAnimationFrame(id)
  },[show,reveal,error])
  useEffect(()=>{
    if(!show||error||!history.current.more||turns.length-count>=96)return
    let chars=0
    for(let i=0;i<turns.length-count;i++){
      chars+=turns[i].ask.length
      for(const answer of turns[i].answers)chars+=answer.length
      if(chars>=1500000)return
    }
    const id=setTimeout(()=>{if(!document.hidden)request.current?.(true,true)},220)
    return ()=>clearTimeout(id)
  },[turns,count,show,error])
  useEffect(()=>{
    if(!active){
      const invalidate=()=>{history.current.time=0}
      return host.state.busy.listen(invalidate)
    }
    let disposed=false,loading=false,queued=false,timer,frame=0,started=false,retries=0
    let {first,more}=history.current
    let text='',steps=[],attempt=0,segment=null,baseline=null,latest=turns?.at(-1)
    let checkSteer
    function clearLive(){
      clearTimeout(checkSteer);checkSteer=null
      cancelAnimationFrame(frame);frame=0;text='';steps=[];segment=null;attempt=0;paint(null)
    }
    function begin(){
      history.current.time=0;clearLive();started=true;baseline=latest;refresh(150)
    }
    function refresh(delay){clearTimeout(timer);timer=setTimeout(()=>load(false),delay)}
    async function load(older,prefetch=false){
      if(disposed||older&&!more)return
      if(loading){if(!older)queued=true;return}
      loading=true
      try{
        const result=await read(older?{before:first}:{limit:4})
        if(disposed)return
        const rows=result.turns
        if(older&&(!rows.length||rows[0].id>=first))throw Error('History did not progress')
        if(older||!first||!result.more||rows[0]?.id<first){first=rows[0]?.id||0;more=result.more}
        Object.assign(history.current,{first,more})

        const previousLast=latest
        if(!older){
          latest=rows.at(-1)
          const busyNow=host.state.busy.get()
          if(!busyNow){
            const answer=latest?.answers.at(-1)?.trim()
            const saved=answer&&(latest.id!==baseline?.id||latest.order?.at(-1)!==baseline?.order?.at(-1)||
              (answer===text.trim()&&answer!==baseline?.answers.at(-1)?.trim()))
            if((text.trim()||steps.length)&&(!saved||(text.trim()&&answer!==text.trim()&&attempt<4))){
              if(attempt<5)refresh([250,500,1000,2000,4000][attempt++]);else fail('latest')
              return
            }
            clearLive();started=false
          }
        }
        if(!older){
          history.current.time=Date.now();retries=0
          const firstShown=Number(page.current?.querySelector('article')?.dataset.turn)
          if(firstShown){
            const from=rows.findIndex(t=>t.id===firstShown)
            if(from>=0)setCount(n=>Math.max(n,rows.length-from))
            else if(result.more&&firstShown<rows[0]?.id&&previousLast){
              const at=rows.findIndex(t=>t.id===previousLast.id)
              if(at>=0)setCount(n=>n+rows.length-at-1)
            }
          }
        }
        setTurns(previous=>{
          if(!previous)return rows
          const prior=new Map(previous.map(t=>[t.id,t]))
          const stable=rows.map(t=>{
            const old=prior.get(t.id)
            return old&&old.promptId===t.promptId&&old.kind===t.kind&&old.tools===t.tools&&old.ask===t.ask&&old.answers.length===t.answers.length&&
              old.answers.every((a,i)=>a===t.answers[i]&&old.order[i]===t.order[i])?old:t
          })
          if(older)return [...stable,...previous]
          return result.more&&rows.length?[...previous.filter(t=>t.id<rows[0].id),...stable]:stable
        })
        fail(null)
      }catch(e){
        if(disposed)return
        if(prefetch)return
        if(!older&&!first&&retries<3){refresh([160,400,800][retries++]);return}
        fail(older?'older':'latest')
      }
      finally{loading=false;if(queued&&!disposed){queued=false;refresh(100)}}
    }
    request.current=load
    function update(){
      if(!frame)frame=requestAnimationFrame(()=>{frame=0;if(!disposed)paint({text,steps:[...steps]})})
    }
    const off=host.onEvent('*',e=>{
      if(disposed||e.replayed||(e.session_id!==runtime&&e.session_id!==sid)||
         (e.profile&&e.profile!==profile)||(e.connectionId&&e.connectionId!==connection))return
      const p=e.payload||{}
      if(e.type==='status.update'&&p.kind==='loop'&&typeof p.text==='string')setTick(p.text)
      if(e.type==='session.control.update'&&p.control){
        controlVersion.current++;updateLoop(p.control.loop)
      }
      if(e.type==='message.start'){
        // Never display a gateway notice as a prompt, but render the reply
        // that follows it like any other assistant message.
        if(!started)begin()
      }else if(e.type==='message.delta'&&typeof p.text==='string'){
        if(p.segment!=null&&p.segment!==segment){segment=p.segment;text=''}
        const overlap=p.offset==null?0:Math.max(0,text.length-p.offset)
        text+=p.text.slice(overlap);update()
      }else if((e.type==='tool.start'||e.type==='tool.complete')&&p.tool_id){
        if(text.trim()){steps.push({text});text=''}
        const pos=steps.findIndex(x=>x.id===p.tool_id),prior=steps[pos]
        const call={id:p.tool_id,name:p.name||prior?.name||'Tool',running:e.type==='tool.start',
          live:{input:p.args??p.args_text??prior?.live?.input,output:p.result??p.result_text??p.summary}}
        if(pos<0)steps.push(call);else steps[pos]=call
        if(e.type==='tool.complete'&&waiting.current&&!checkSteer){
          checkSteer=setTimeout(()=>{checkSteer=null;if(!disposed&&host.state.busy.get())load(false)},650)
        }
        update()
      }else if(e.type==='message.complete'){
        if(typeof p.text==='string'&&p.text.trim()){text=p.text;update()}
        refresh(450)
      }
    })
    const stop=host.state.busy.listen(value=>{
      history.current.time=0
      if(value){if(!started)begin()}else refresh(450)
    })
    const focus=()=>{if(!host.state.busy.get())refresh(300)}
    window.addEventListener('focus',focus)
    // A warm switch never waits for the server. Refresh after a cold mount,
    // a missed turn, or when the cached view is no longer fresh.
    if(initial.current||!turns||Date.now()-history.current.time>10000||host.state.busy.get())load(false)
    initial.current=false
    return ()=>{disposed=true;off();stop();clearTimeout(checkSteer);clearTimeout(timer);cancelAnimationFrame(frame);request.current=null;window.removeEventListener('focus',focus)}
  },[revision,active,read,runtime,sid,profile,connection])
  function onScroll(e){
    if(!show)return
    const el=e.currentTarget,top=el.scrollTop,motion=top-position.current
    position.current=top
    if(motion<0&&el.scrollHeight-el.clientHeight-top>1){follow.current=false;setAway(true)}
    if(motion>0&&(direction.current>0||drag.current)&&el.scrollHeight-el.clientHeight-top<=1){
      follow.current=true;setAway(false);direction.current=0
    }
    rememberLine()
    if(top<Math.max(3000,el.clientHeight*5))reveal()
  }
  return h('section',{ref:shell,'data-mode':active&&(show||!error)?'t3':'native',className:'tc-shell',style:{height:Math.max(0,top)+'px'},'aria-label':'Conversation view'},
    !protectedUI&&h('div',{className:'tc-strip'},
      h('div',{className:'tc-tabs',role:'group','aria-label':'Conversation view'},
        show&&button(null,toggleFocus,'focus',{className:'tc-btn tc-focus',title:promptFocus?'Show full conversation':'Prompt Focus','aria-label':'Prompt Focus','aria-pressed':promptFocus}),
        button('Native Chat',()=>choose(false),'native',{'aria-pressed':!active,'aria-label':'Native Chat'}),
        button(show?'T3 Chat':error?'Retry T3 Chat':active?'Opening…':'T3 Chat',()=>{
          if(error&&!show){fail(null);request.current?.(false)}else if(!enabled)choose(true)
        },'reader',{'aria-pressed':active,'aria-label':'T3 Chat'}),
        show&&away&&button(null,bottom,'down',{className:'tc-btn tc-latest',title:'Jump to latest','aria-label':'Jump to latest'}))),
    active&&!show&&!error&&h('div',{className:'tc-opening',role:'status'},'Opening T3 Chat…'),
    show&&notice&&h('div',{role:'status',className:'tc-notice'},notice,button('Dismiss',()=>{pendingAction.current=null;inform('')})),
    turns!==null&&h('div',{ref:feed,className:'tc-feed','data-focus':promptFocus,'data-visible':show?'yes':'no',inert:!show,onScroll,tabIndex:0,'aria-label':'T3 conversation',
      onWheel:e=>{if(!e.ctrlKey)intent(e.deltaY)},
      onTouchStart:e=>{touch.current=e.touches[0]?.clientY},
      onTouchMove:e=>{const y=e.touches[0]?.clientY;intent(touch.current-y);touch.current=y},
      onPointerDown:e=>{if(e.pointerType==='mouse'&&e.target===e.currentTarget)drag.current=true},
      onKeyDown:e=>{
        if(e.defaultPrevented)return
        if(['PageUp','ArrowUp','Home'].includes(e.key))intent(-1)
        if(['PageDown','ArrowDown','End'].includes(e.key))intent(1)
      }},
      h('div',{className:'tc-page',ref:page},
        error&&button('Retry history',()=>request.current?.(error==='older')),
        !turns.length&&!busy&&!live&&h('div',{className:'tc-work'},'No conversation messages yet.'),
        threadRows(turns,count,extras,read,download,act,promptFocus,openReply,(busy||live)&&h(Live,{focus:promptFocus,onExpand:openReply,key:'live',busy,steps:live?.steps||[],text:live?.text})),
        loop&&h('div',{className:'tc-command',role:'status'},loop),
        tick&&h('div',{className:'tc-command tc-prose'},tick))))
}
function View({ctx}){
  const overlay=useChatOverlay(0),sid=useValue(host.state.focusedStoredSessionId)
  const connection=useValue(host.state.connectionId),profile=useValue(host.state.profile)
  const runtime=useValue(host.state.focusedSessionId),owner=useValue(host.state.focusedSessionOwner)
  const gateway=useValue(host.state.gatewayProfile)
  if(!sid||!profile||profile!==gateway||!overlay.sessionId||overlay.landing||
     (owner?.connectionId&&connection!==owner.connectionId)||overlay.sessionId!==runtime)return null
  return h(Reader,{key:JSON.stringify([sid,profile,connection,runtime]),ctx,sid,profile,connection,runtime,busy:overlay.busy,top:overlay.composer.top})
}
function addReader(ctx){
  const style=document.createElement('style');style.textContent=skin;document.head.append(style)
  const purge=()=>recent.clear()
  const stops=[host.state.connectionId.listen(purge),host.state.gatewayProfile.listen(purge),host.state.gateway.listen(purge)]
  const root=document.documentElement
  function applyDefault(){
    const profile=host.state.profile.get(),gateway=host.state.gatewayProfile.get()
    root.toggleAttribute('data-tc-first',wantsT3(ctx)&&(!profile||!gateway||profile===gateway))
  }
  // Keep the preference ready before any selection, including mobile sidebar,
  // keyboard navigation and cached sessions. Never wait for a focus event.
  modeListeners.add(applyDefault)
  stops.push(host.state.profile.listen(applyDefault),host.state.gatewayProfile.listen(applyDefault))
  applyDefault()
  ctx.registerSettingsPage?.({id:'settings',title:'T3 Chat',icon:'comment-discussion',render:()=>h(ChatSettings,{ctx})})
  ctx.onDispose(()=>{modeListeners.delete(applyDefault);root.removeAttribute('data-tc-first')})
  window.addEventListener('pagehide',purge)
  ctx.onDispose(()=>{purge();stops.forEach(stop=>stop());window.removeEventListener('pagehide',purge);style.remove()})
  ctx.register({id:'conversation',area:'chat.overlay',render:()=>h(View,{ctx})})
}

// Native activity disclosure
// Hermes 1.0.6: the native work summary takes over as soon as the turn settles.
// Reuse the native rows and their handlers. Never reparent or replace a chat node.
const GROUP = '[data-slot="aui_response-group"]'
const LIVE = '[data-slot="aui_message-streaming-marker"][data-message-streaming="true"]'
const SUMMARY = '[data-slot="aui_turn-work-summary"]'
const BLOCK = '[data-slot="aui_assistant-message-content"] > [data-slot="tool-block"]'
const ROW = '[data-tool-row]'
const BUTTON = 'button[data-t3-activity]'
const PROTECTED = '[data-slot^="tool-approval"], [data-slot*="clarify"], [role="alert"], form, [role="dialog"], input, textarea, [contenteditable="true"]'
const CSS = `
${BUTTON} {
  display:inline-flex; align-items:center; align-self:flex-start; gap:.45rem;
  box-sizing:border-box; max-width:100%; min-height:30px; padding:3px 9px 3px 5px;
  font:inherit; font-size:var(--conversation-tool-font-size, .85rem); line-height:1.35;
  color:var(--ui-text-secondary); background:transparent; border:0; border-radius:999px;
  font-variant-numeric:tabular-nums; cursor:pointer; touch-action:manipulation;
}
${BUTTON}:hover {background:var(--chrome-action-hover); color:var(--ui-text-primary)}
${BUTTON}:focus-visible {outline:2px solid var(--ui-accent); outline-offset:-2px}
${BUTTON} svg {flex:none; width:14px; height:14px}
${BUTTON}[aria-expanded="true"] svg {transform:rotate(90deg)}
${BUTTON} span {white-space:nowrap; overflow:hidden; text-overflow:ellipsis}
@media (max-width:900px), (pointer:coarse) { ${BUTTON} {min-height:44px} }
/* Removing the button, settling the turn, or inserting a prompt immediately reveals the original UI. */
${GROUP}:has(> ${BUTTON}[aria-expanded="false"]):has(${LIVE}):not(:has(${SUMMARY}))
  ${BLOCK}:is([data-tool-group],[data-tool-row]):not(:has(${PROTECTED})) {display:none !important}
`

function control() {
  const btn = document.createElement('button')
  btn.type = 'button'
  btn.setAttribute('data-t3-activity','')
  btn.setAttribute('aria-expanded','false')
  const ns = 'http://www.w3.org/2000/svg'
  const icon = document.createElementNS(ns,'svg')
  icon.setAttribute('viewBox','0 0 16 16')
  icon.setAttribute('aria-hidden','true')
  const path = document.createElementNS(ns,'path')
  path.setAttribute('d','M6 3l5 5-5 5')
  path.setAttribute('fill','none')
  path.setAttribute('stroke','currentColor')
  path.setAttribute('stroke-linecap','round')
  path.setAttribute('stroke-linejoin','round')
  path.setAttribute('stroke-width','1.6')
  icon.append(path)
  btn.append(icon,document.createElement('span'))
  // Keep Enter and Space on this native button, away from chat shortcuts.
  btn.onkeydown = btn.onkeyup = event => {
    if (event.key === 'Enter' || event.key === ' ') event.stopPropagation()
  }
  btn.onclick = () => btn.setAttribute('aria-expanded',String(btn.getAttribute('aria-expanded') !== 'true'))
  return btn
}

// Hermes can mount both a restored history and a matching live stream after
// a chat switch. Count a matching replay once. Never delete or hide a result
// based on a title match: distinct commands may have identical short labels.
function countCalls(group, rows) {
  if (!group.querySelector('[data-message-id^="history-synthetic-assistant-row-"]')) return rows.length
  const saved = [], stream = []
  for (const row of rows) {
    const id = row.closest('[data-message-id]')?.dataset.messageId || ''
    const title = row.querySelector('[data-slot="tool-title"]')?.textContent
    if (!title) return rows.length
    if (id.startsWith('history-synthetic-assistant-row-')) saved.push(title)
    else if (id.startsWith('assistant-stream-')) stream.push(title)
    else return rows.length
  }
  if (saved.length && stream.length >= saved.length && saved.every((s,i) => s === stream[i])) return stream.length
  return rows.length
}

export default {
  id: 'hermes-t3activity',
  name: 'T3 Activity · T3 Chat',
  description: 'Fold live tool calls into one expandable row. Open a tool for details.',
  register(ctx) {
    if (!CSSSupport() || !document.body) return
    if (ctx.register) addReader(ctx)
    const style = document.createElement('style')
    style.textContent = CSS
    const mounted = new Map()
    let frame = 0, stopped = false
    function drop(group) {
      mounted.get(group)?.remove()
      mounted.delete(group)
    }
    function reconcile(group) {
      if (!group.isConnected || !group.closest('[data-slot="aui_thread-viewport"]') ||
          !group.querySelector(LIVE) || group.querySelector(SUMMARY)) return drop(group)
      const rows = group.querySelectorAll(`${BLOCK}[data-tool-group] ${ROW},${BLOCK}${ROW}`)
      if (!rows.length) return drop(group)
      let btn = mounted.get(group)
      if (!btn) {
        btn = control()
        mounted.set(group,btn)
      }
      if (btn.parentNode !== group) {
        const first = rows[0].closest('[data-slot="aui_assistant-message-root"]')
        group.insertBefore(btn,first?.parentNode === group ? first : group.firstChild)
      }
      let running = 0
      for (const row of rows) if (row.querySelector('[data-slot="activity-timer"]')) running++
      const total = countCalls(group, rows)
      const label = `Working · ${total} tool call${total === 1 ? '' : 's'}` +
        (running ? ` · ${running} running` : '')
      if (btn.lastChild.textContent !== label) btn.lastChild.textContent = label
    }
    function stop() {
      stopped = true
      observer.disconnect()
      cancelAnimationFrame(frame)
      dirty.clear()
      style.remove()
      for (const g of mounted.keys()) drop(g)
    }
    const dirty = new Set()
    function refresh() {
      frame = 0
      try {
        for (const g of mounted.keys()) if (!g.isConnected) drop(g)
        for (const g of dirty) reconcile(g)
        dirty.clear()
      } catch { stop() }
    }
    // Ignore text streaming, progress ticks and our own writes. Only inspect changed groups.
    const observer = new MutationObserver(records => {
      if (stopped) return
      for (const rec of records) {
        if (rec.target.closest?.('.tc-shell')) continue
        if (rec.type === 'attributes') {
          const g = rec.target.closest(GROUP)
          if (g) dirty.add(g)
          continue
        }
        if (!rec.addedNodes.length && !rec.removedNodes.length) continue
        for (const node of rec.addedNodes) {
          if (node.nodeType !== 1 || node.matches(BUTTON)) continue
          const g = node.closest(GROUP)
          if (g) dirty.add(g)
          else {
            for (const marker of node.querySelectorAll(LIVE)) {
              const parent = marker.closest(GROUP)
              if (parent) dirty.add(parent)
            }
          }
        }
        if (rec.removedNodes.length && mounted.size && rec.target.nodeType === 1) {
          const g = rec.target.closest(GROUP)
          if (g && mounted.has(g) && Array.from(rec.removedNodes).some(n => n.nodeType === 1)) dirty.add(g)
        }
      }
      if (!frame && (dirty.size || Array.from(mounted.keys()).some(g => !g.isConnected))) {
        frame = requestAnimationFrame(refresh)
      }
    })
    ctx.onDispose(stop)
    document.head.append(style)
    observer.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['data-message-streaming']})
    for (const marker of document.querySelectorAll(LIVE)) {
      const g = marker.closest(GROUP)
      if (g) dirty.add(g)
    }
    refresh()
  }
}
function CSSSupport() { return typeof document !== 'undefined' && globalThis.CSS?.supports('selector(:has(*))') }
