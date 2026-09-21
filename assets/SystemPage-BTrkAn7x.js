import{c as e}from"./tslib.es6-B50zIwoW.js";import{f as t,m as n,p as r,t as i}from"./styled-components.browser.esm-DHy5LH3R.js";import"./react-DHoaZGBx.js";import{i as a,t as o}from"./Logger-B8vwEzlX.js";import{t as s}from"./Constants-B3c5qnLQ.js";import{n as c}from"./MetadataKeys-B8r1GjUF.js";import"./createLucideIcon-zedOgkim.js";import{t as l}from"./upload-T8-TIneq.js";import{t as u}from"./x-B3wMVwOE.js";import{t as d}from"./Translation-DR9ziE88.js";import{i as ee}from"./hpAttributeMapping-Ddl1B2MU.js";import{a as te,c as f,i as ne,l as p,n as re,r as ie,t as m}from"./systemKeys-lecT5tOo.js";import{a as ae}from"./supabaseClient-D2AzA1nz.js";import{d as oe,f as se,i as ce,m as le,p as ue,r as de}from"./authHelpers-BqTkfQ1R.js";import"./forgeMetrics-BhtV86J1.js";import{l as fe,o as pe,u as me}from"./main-XI9ROD5v.js";import{i as h}from"./defaultgamesystem-BwC5OhkI.js";import{a as he,i as ge,n as _e,r as ve,t as g}from"./SharedStyledComponents-BuZfIewc.js";var _=n(),v=r(),ye=`com.battle-system.forge`,be=(e,t)=>{if(e===`buff`||e===`debuff`||e===`neutral`)return e;let n=t.toLowerCase();return/\b(buff|bless|haste|shield|inspiration|rage|fortif|quicken|resist)\b/.test(n)?`buff`:/\b(debuff|poison\w*|restrain|blind|charm|fright|paraly|stun|slow|exhaust|burn|bleed|daze|curse)\b/.test(n)?`debuff`:`neutral`},xe=e=>{let t=Number(e);return!Number.isFinite(t)||t<=0?1:Math.max(1,Math.trunc(t))},Se=e=>e===`turns`?`turns`:`rounds`,Ce=e=>e===`end`?`end`:`start`,we=e=>Array.isArray(e)?e.filter(e=>!!e&&typeof e==`object`).map((e,t)=>{let n=typeof e.name==`string`?e.name.trim().slice(0,80):``;return n?{id:typeof e.id==`string`&&e.id.trim()?e.id:`default-preset-${t+1}`,name:n,type:be(e.type,n),duration:xe(e.duration),durationType:Se(e.durationType),endTiming:Ce(e.endTiming)}:null}).filter(e=>!!e).slice(0,30):[],Te=ee(h.attributes),Ee=(e,t)=>e instanceof Error&&e.message?e.message:t,De=i.div`
  display: flex;
  gap: 10px;
  margin-bottom: 20px;
`,Oe=i.div`
  background-color: ${e=>t(e.theme.BACKGROUND,.3)};
  border: 2px solid ${e=>e.theme.BORDER};
  border-radius: 6px;
  padding: 20px;
  margin: 20px 0;
`,ke=i.h2`
  color: ${e=>e.theme.PRIMARY};
  border-bottom: 2px solid ${e=>e.theme.BORDER};
  padding: 12px 15px;
  margin: 0 0 15px 0;
  font-size: 20px;
  font-weight: 400;
`,Ae=i.p`
  color: ${e=>t(e.theme.PRIMARY,.8)};
  font-size: 14px;
  margin: 0 0 15px 0;
  font-style: italic;
`,je=i.div`
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 10px;
  margin-top: 15px;
`,y=i.div`
  background-color: ${e=>e.color};
  border: 2px solid ${e=>e.theme.BORDER};
  border-radius: 6px;
  height: 30px;
  width: 60px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 10px;
  font-weight: 600;
  color: ${e=>e.theme.PRIMARY};
  text-shadow: 0 0 3px rgba(0, 0, 0, 0.8);
`,b=i.div`
  text-align: center;
  font-size: 12px;
  color: ${e=>e.theme.PRIMARY};
  margin-top: 5px;
`,Me=i.div`
  margin-top: 16px;
  background-color: ${e=>t(e.theme.BACKGROUND,.3)};
  border: 2px solid ${e=>e.theme.BORDER};
  border-radius: 6px;
  padding: 14px;
`,Ne=i.h3`
  color: ${e=>e.theme.PRIMARY};
  margin: 0 0 10px 0;
  font-size: 15px;
`,x=i.div`
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 8px;

  &:last-child {
    margin-bottom: 0;
  }
`,S=i.label`
  color: ${e=>e.theme.PRIMARY};
  min-width: 84px;
  font-size: 13px;
`,C=i.select`
  flex: 1;
  background-color: rgba(0, 0, 0, 0.5);
  color: ${e=>e.theme.PRIMARY};
  border: 2px solid ${e=>e.theme.BORDER};
  border-radius: 6px;
  padding: 6px 20px 6px 8px;
  text-overflow: ellipsis;
  overflow: hidden;
  width: 100%;
  font-size: 13px;

  &:focus {
    outline: none;
    border-color: ${e=>e.theme.OFFSET};
  }
`,Pe=i.div`
  background-color: ${()=>t(`#FF0000`,.2)};
  border: 2px solid #FF0000;
  border-radius: 6px;
  padding: 15px;
  color: ${e=>e.theme.PRIMARY};
  margin: 15px 0;
`,Fe=i.div`
  background-color: ${()=>t(`#00FF00`,.2)};
  border: 2px solid #00FF00;
  border-radius: 6px;
  padding: 15px;
  color: ${e=>e.theme.PRIMARY};
  margin: 15px 0;
`,Ie=i.div`
  display: flex;
  gap: 10px;
  margin-top: 15px;
`,Le=i.p`
  color: ${e=>t(e.theme.PRIMARY,.9)};
  margin: 0 0 20px 0;
  line-height: 1.5;
`,Re=i.div`
  margin-top: 30px;
`,ze=i.div`
  display: flex;
  flex-direction: column;
  gap: 10px;
`,Be=i.div`
  background-color: ${e=>t(e.theme.BACKGROUND,.3)};
  border: 2px solid ${e=>e.theme.BORDER};
  border-radius: 6px;
  padding: 15px;
  display: flex;
  justify-content: space-between;
  align-items: center;
`,Ve=i.div`
  flex: 1;
`,He=i.div`
  color: ${e=>e.theme.PRIMARY};
  font-size: 16px;
  font-weight: 600;
  margin-bottom: 5px;
`,Ue=i.div`
  color: ${e=>t(e.theme.PRIMARY,.7)};
  font-size: 13px;
  font-style: italic;
`,We=i.div`
  display: flex;
  gap: 8px;
`,Ge=i.button`
  background-color: ${e=>e.$variant===`danger`?t(`#FF0000`,.2):t(e.theme.OFFSET,.5)};
  border: 2px solid ${e=>e.$variant===`danger`?`#FF0000`:e.theme.BORDER};
  border-radius: 6px;
  color: ${e=>e.$variant===`danger`?`#FF0000`:e.theme.PRIMARY};
  padding: 8px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s ease;

  &:hover {
    background-color: ${e=>e.$variant===`danger`?t(`#FF0000`,.3):e.theme.OFFSET};
  }

  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
`,Ke={initial:{opacity:0,y:20},animate:{opacity:1,y:0},exit:{opacity:0,y:-20}},w=[`circle`,`square`,`diamond`,`hex`,`shield`],T={shape:`circle`,color:`#f5c542`,attribute:``},qe=e=>typeof e==`string`&&w.includes(e),E=(e,t)=>{if(typeof e!=`string`)return t;let n=e.trim();return/^#[0-9a-fA-F]{6}$/.test(n)?n:t},D=(e,t,n,r)=>({shape:qe(e[t])?e[t]:T.shape,color:E(e[n],T.color),attribute:typeof e[r]==`string`?e[r]:T.attribute});const O=()=>{let{theme:n,updateThemeFromSystem:r}=me(),{t:i,locale:s}=d(),ee=a(e=>e.sceneMetadata),E=a(e=>e.roomMetadata),O=E,k=a(e=>e.systemData),A=a(e=>e.setSystemData),[j,Je]=(0,_.useState)(()=>ce().premiumAuthorized),[M,Ye]=(0,_.useState)(``),[N,P]=(0,_.useState)(!1),[Xe,F]=(0,_.useState)(null),[Ze,I]=(0,_.useState)(null),[Qe,L]=(0,_.useState)(``),[$e,R]=(0,_.useState)(null),[z,B]=(0,_.useState)(null),[et,V]=(0,_.useState)([]),[tt,H]=(0,_.useState)(``),[nt,U]=(0,_.useState)(``),[rt,W]=(0,_.useState)(ne),[it,G]=(0,_.useState)(te),[at,ot]=(0,_.useState)(!1),[st,ct]=(0,_.useState)(!1),[K,lt]=(0,_.useState)(null),[q,ut]=(0,_.useState)(null),[dt,J]=(0,_.useState)(T),[ft,Y]=(0,_.useState)({...T,color:`#5bb5ff`}),[pt,mt]=(0,_.useState)([]),[ht,gt]=(0,_.useState)(!1),[_t,vt]=(0,_.useState)(null),[yt,bt]=(0,_.useState)(``),xt={buff_effect_one:i(`system.buffVisualPreset.buff_effect_one`),buff_effect_two:i(`system.buffVisualPreset.buff_effect_two`)},St={debuff_effect_one:i(`system.debuffVisualPreset.debuff_effect_one`),debuff_effect_two:i(`system.debuffVisualPreset.debuff_effect_two`)},Ct={circle:i(`system.tokenBadgeShape.circle`),square:i(`system.tokenBadgeShape.square`),diamond:i(`system.tokenBadgeShape.diamond`),hex:i(`system.tokenBadgeShape.hex`),shield:i(`system.tokenBadgeShape.shield`)};(0,_.useEffect)(()=>{let e=!0,t=async()=>{await ue(),e&&Je(ce().premiumAuthorized)},n=se(t=>{e&&Je(t.premiumAuthorized)});return t(),()=>{e=!1,n()}},[]),(0,_.useEffect)(()=>{wt(),Ot()},[ee,E,k,j]);let wt=()=>{try{if(k){let e=O[c.HP_CURRENT_BID],t=O[c.HP_MAX_BID],n=O[c.BUFF_VISUAL_PRESET],r=O[c.DEBUFF_VISUAL_PRESET],i=f(n)?n:null,a=p(r)?r:null,o=D(O,c.TOKEN_BADGE_ONE_SHAPE,c.TOKEN_BADGE_ONE_COLOR,c.TOKEN_BADGE_ONE_ATTRIBUTE),s=D(O,c.TOKEN_BADGE_TWO_SHAPE,c.TOKEN_BADGE_TWO_COLOR,c.TOKEN_BADGE_TWO_ATTRIBUTE);L(k.systemName),R(k.importDate),B(k.theme),V(k.attributes),H(e||``),U(t||``),K&&i===K&&lt(null),q&&a===q&&ut(null),!at&&!K&&W(e=>i||e),!st&&!q&&G(e=>a||e),J(o),Y(s);return}if(!j){let e={primary:h.theme_primary,offset:h.theme_offset,background:h.theme_background,border:h.theme_border,background_url:h.background_url},t=O[c.BUFF_VISUAL_PRESET],n=O[c.DEBUFF_VISUAL_PRESET],r=f(t)?t:ne,i=p(n)?n:te,a=D(O,c.TOKEN_BADGE_ONE_SHAPE,c.TOKEN_BADGE_ONE_COLOR,c.TOKEN_BADGE_ONE_ATTRIBUTE),o=D(O,c.TOKEN_BADGE_TWO_SHAPE,c.TOKEN_BADGE_TWO_COLOR,c.TOKEN_BADGE_TWO_ATTRIBUTE);L(h.name),R(null),B(e),V(h.attributes),H(Te.currentHpBid),U(Te.maxHpBid),W(r),G(i),J(a),Y(o);return}let e=E[m.SYSTEM_NAME],t=E[m.IMPORT_DATE],n=O[c.HP_CURRENT_BID],r=O[c.HP_MAX_BID],i=O[c.BUFF_VISUAL_PRESET],a=O[c.DEBUFF_VISUAL_PRESET],o=f(i)?i:null,s=p(a)?a:null,l=D(O,c.TOKEN_BADGE_ONE_SHAPE,c.TOKEN_BADGE_ONE_COLOR,c.TOKEN_BADGE_ONE_ATTRIBUTE),u=D(O,c.TOKEN_BADGE_TWO_SHAPE,c.TOKEN_BADGE_TWO_COLOR,c.TOKEN_BADGE_TWO_ATTRIBUTE);L(e||h.name),R(t||null),B({primary:h.theme_primary,offset:h.theme_offset,background:h.theme_background,border:h.theme_border,background_url:h.background_url}),V(h.attributes),H(n||``),U(r||``),K&&o===K&&lt(null),q&&s===q&&ut(null),!at&&!K&&W(e=>o||e),!st&&!q&&G(e=>s||e),J(l),Y(u)}catch(e){o.error(`Error loading system from cache:`,e)}},X=async(t,n)=>{await e.room.setMetadata({[t]:n})},Tt=(e,t)=>{if(Array.isArray(e))return e;if(typeof e==`string`){let n;try{n=JSON.parse(e)}catch{throw Error(i(`system.error.invalidJsonField`,{field:t}))}if(!Array.isArray(n))throw Error(i(`system.error.invalidArrayField`,{field:t}));return n}throw Error(i(`system.error.invalidFieldType`,{field:t}))},Et=et.filter(e=>{let t=String(e.attr_type||``).toLowerCase();return t===`numb`||t===`resource`}),Dt=et.filter(e=>{let t=String(e.attr_type||``).toLowerCase();return t===`numb`||t===`resource`||t===`derived`}),Z=async(e,t,n)=>{let r=e===1?J:Y,i=e===1?{shape:c.TOKEN_BADGE_ONE_SHAPE,color:c.TOKEN_BADGE_ONE_COLOR,attribute:c.TOKEN_BADGE_ONE_ATTRIBUTE}:{shape:c.TOKEN_BADGE_TWO_SHAPE,color:c.TOKEN_BADGE_TWO_COLOR,attribute:c.TOKEN_BADGE_TWO_ATTRIBUTE};r(e=>({...e,[t]:n})),await X(i[t],n)},Ot=()=>{try{let e=[];for(let t=0;t<localStorage.length;t++){let n=localStorage.key(t);if(n&&n.startsWith(`${ye}.`)&&n.endsWith(`.backup`)){let t=localStorage.getItem(n);if(t){let n=JSON.parse(t);e.push(n)}}}e.sort((e,t)=>new Date(t.backupDate).getTime()-new Date(e.backupDate).getTime()),mt(e)}catch(e){o.error(`Error loading backups:`,e)}},kt=async e=>{try{if(!k){o.warn(`Cannot create backup: runtime system data is unavailable`);return}let e=k.systemName||h.name,t={name:e,backupDate:new Date().toISOString(),theme_primary:k.theme.primary,theme_offset:k.theme.offset,theme_background:k.theme.background,theme_border:k.theme.border,background_url:k.theme.background_url,card_layout:k.cardLayout,list_layout:k.listLayout,attributes:k.attributes},n=`${ye}.${e}.backup`;localStorage.setItem(n,JSON.stringify(t)),o.log(`Backup created for ${e}`),Ot()}catch(e){throw o.error(`Error creating backup:`,e),e}},At=e=>{try{let t=`${ye}.${e}.backup`;localStorage.removeItem(t),o.log(`Backup deleted for ${e}`),Ot(),I(i(`system.success.backupDeleted`,{name:e}))}catch(e){o.error(`Error deleting backup:`,e),F(i(`system.error.deleteBackup`))}},jt=(e,t)=>{bt(e),vt(()=>t),gt(!0)},Mt=async()=>{gt(!1),_t&&(await _t(),vt(null))},Nt=()=>{gt(!1),vt(null),bt(``)},Pt=async()=>{if(!M.trim()){F(i(`system.error.enterShareId`));return}jt(i(`system.confirm.importSystem`),async()=>{await Ft()})},Ft=async()=>{if(!oe()){F(i(`system.error.premiumImport`));return}P(!0),F(null),I(null);try{await de();let{data:t,error:n}=await le(async()=>ae.rpc(`bs_forge_import_system_snapshot`,{p_source_share_id:M.trim()}));if(n)throw n;if(!t){F(i(`system.error.noSystemFound`)),P(!1);return}let a=Array.isArray(t)?t[0]:t;if(!a||typeof a.snapshot_public_id!=`string`)throw Error(i(`system.error.snapshotInvalid`));let s=Tt(a.card_layout,`card_layout`),c=Tt(a.list_layout,`list_layout`),l=Tt(a.attributes,`attributes`);if(!Array.isArray(l))throw Error(i(`system.error.attributesInvalid`));await kt(Qe);let u={primary:a.theme_primary,offset:a.theme_offset,background:a.theme_background,border:a.theme_border,background_url:a.background_url},d=new Date().toISOString();await e.room.setMetadata({[m.SNAPSHOT_PUBLIC_ID]:a.snapshot_public_id,[m.SYSTEM_NAME]:a.system_name,[m.IMPORT_DATE]:d}),A({theme:u,cardLayout:s,listLayout:c,attributes:l,effectPresets:Array.isArray(a.effect_presets)?a.effect_presets.filter(e=>!!e&&typeof e==`object`).map(e=>({id:typeof e.id==`string`?e.id:crypto.randomUUID(),name:typeof e.name==`string`?e.name.slice(0,80):``,type:be(e.type,typeof e.name==`string`?e.name:``),duration:xe(e.duration),durationType:Se(e.durationType),endTiming:Ce(e.endTiming)})).filter(e=>e.name.length>0):[],systemName:a.system_name,importDate:d,snapshotPublicId:a.snapshot_public_id}),L(a.system_name),R(d),B(u),r(u.primary,u.offset,u.background,u.border,u.background_url),I(i(`system.success.systemImported`,{name:a.system_name})),Ye(``),o.log(`System snapshot imported and loaded:`,{systemName:a.system_name,snapshotPublicId:a.snapshot_public_id})}catch(e){o.error(`Error fetching system:`,e),F(Ee(e,i(`system.error.fetchSystem`)))}finally{P(!1)}},It=async e=>{jt(i(`system.confirm.restoreBackup`,{name:e.name}),async()=>{await Lt(e)})},Lt=async t=>{P(!0),F(null),I(null);try{if(!oe()){F(i(`system.error.premiumRestore`));return}await de(),await kt(Qe);let n={primary:t.theme_primary,offset:t.theme_offset,background:t.theme_background,border:t.theme_border,background_url:t.background_url};if(!Array.isArray(t.card_layout)||!Array.isArray(t.list_layout)||!Array.isArray(t.attributes))throw Error(i(`system.error.backupInvalid`));let a=new Date().toISOString(),s=`forge-backup:${t.name.trim().toLowerCase()}`,{data:c,error:l}=await le(async()=>ae.rpc(`bs_forge_upsert_user_snapshot_payload`,{p_source_share_id:s,p_system_name:t.name,p_background_url:t.background_url,p_theme_primary:t.theme_primary,p_theme_offset:t.theme_offset,p_theme_background:t.theme_background,p_theme_border:t.theme_border,p_card_layout:t.card_layout,p_list_layout:t.list_layout,p_attributes:t.attributes}));if(l)throw l;let u=Array.isArray(c)?c[0]:c;if(!u||typeof u.snapshot_public_id!=`string`)throw Error(i(`system.error.backupPublishFailed`));A({theme:n,cardLayout:t.card_layout,listLayout:t.list_layout,attributes:t.attributes,effectPresets:[],systemName:t.name,importDate:a,snapshotPublicId:u.snapshot_public_id}),await e.room.setMetadata({[m.SNAPSHOT_PUBLIC_ID]:u.snapshot_public_id,[m.SYSTEM_NAME]:t.name,[m.IMPORT_DATE]:a}),L(t.name),R(a),B(n),r(n.primary,n.offset,n.background,n.border,n.background_url),I(i(`system.success.backupRestored`,{name:t.name})),o.log(`System restored from backup:`,t.name)}catch(e){o.error(`Error restoring backup:`,e),F(i(`system.error.restoreBackup`))}finally{P(!1)}},Rt=async()=>{P(!0),F(null),I(null);try{let t={primary:h.theme_primary,offset:h.theme_offset,background:h.theme_background,border:h.theme_border,background_url:h.background_url};A({theme:t,cardLayout:h.card_layout,listLayout:h.list_layout,attributes:h.attributes,effectPresets:we(h.effect_presets),systemName:h.name,importDate:null,snapshotPublicId:null}),await e.room.setMetadata({[m.SNAPSHOT_PUBLIC_ID]:null,[m.SYSTEM_NAME]:h.name,[m.IMPORT_DATE]:null}),L(h.name),R(null),B(t),r(t.primary,t.offset,t.background,t.border,t.background_url),I(i(`system.success.resetDefault`))}catch(e){F(i(`system.error.resetDefault`)),o.error(`Error resetting to default:`,e)}finally{P(!1)}},zt=e=>e?new Date(e).toLocaleDateString(s,{year:`numeric`,month:`long`,day:`numeric`,hour:`2-digit`,minute:`2-digit`}):null,Q=!j,$=!j;return(0,v.jsxs)(fe.div,{variants:Ke,initial:`initial`,animate:`animate`,exit:`exit`,children:[(0,v.jsxs)(ge,{theme:n,children:[(0,v.jsx)(he,{theme:n,children:i(`system.pageTitle`)}),(0,v.jsx)(ke,{theme:n,children:Qe}),$e?(0,v.jsx)(Ae,{theme:n,children:i(`system.importedOn`,{value:zt($e)})}):(0,v.jsx)(Ae,{theme:n,children:i(`system.usingDefaultSystem`)}),z&&(0,v.jsxs)(v.Fragment,{children:[(0,v.jsxs)(je,{children:[(0,v.jsxs)(`div`,{children:[(0,v.jsx)(y,{color:z.primary,theme:n,children:z.primary}),(0,v.jsx)(b,{theme:n,children:i(`system.swatch.primary`)})]}),(0,v.jsxs)(`div`,{children:[(0,v.jsx)(y,{color:z.offset,theme:n,children:z.offset}),(0,v.jsx)(b,{theme:n,children:i(`system.swatch.offset`)})]}),(0,v.jsxs)(`div`,{children:[(0,v.jsx)(y,{color:z.background,theme:n,children:z.background}),(0,v.jsx)(b,{theme:n,children:i(`system.swatch.background`)})]}),(0,v.jsxs)(`div`,{children:[(0,v.jsx)(y,{color:z.border,theme:n,children:z.border}),(0,v.jsx)(b,{theme:n,children:i(`system.swatch.border`)})]})]}),(0,v.jsxs)(Me,{theme:n,children:[(0,v.jsx)(Ne,{theme:n,children:i(`system.settingsSectionTitle`)}),(0,v.jsxs)(x,{children:[(0,v.jsx)(S,{theme:n,children:i(`system.currentHp`)}),(0,v.jsxs)(C,{theme:n,value:tt,disabled:$,onChange:async e=>{if($)return;let t=e.target.value;H(t),await X(c.HP_CURRENT_BID,t)},children:[(0,v.jsx)(`option`,{value:``,children:i(`system.selectAttribute`)}),Et.map(e=>(0,v.jsxs)(`option`,{value:e.attr_bid,children:[e.attr_abbr,` — `,e.attr_name,String(e.attr_type||``).toLowerCase()===`resource`?i(`system.resourceOptionSuffix`):``]},e.attr_bid))]})]}),(0,v.jsxs)(x,{children:[(0,v.jsx)(S,{theme:n,children:i(`system.maxHp`)}),(0,v.jsxs)(C,{theme:n,value:nt,disabled:$,onChange:async e=>{if($)return;let t=e.target.value;U(t),await X(c.HP_MAX_BID,t)},children:[(0,v.jsx)(`option`,{value:``,children:i(`system.selectAttribute`)}),Et.map(e=>(0,v.jsxs)(`option`,{value:e.attr_bid,children:[e.attr_abbr,` — `,e.attr_name,String(e.attr_type||``).toLowerCase()===`resource`?i(`system.resourceOptionSuffix`):``]},e.attr_bid))]})]}),$&&(0,v.jsx)(Ae,{theme:n,children:i(`system.premiumHpMappingLocked`)}),(0,v.jsxs)(x,{children:[(0,v.jsx)(S,{theme:n,children:i(`system.buffVisual`)}),(0,v.jsx)(C,{theme:n,value:rt,onChange:async e=>{let t=e.target.value;if(f(t)){W(t),lt(t),ot(!0);try{await X(c.BUFF_VISUAL_PRESET,t)}finally{ot(!1)}}},children:re.map(e=>(0,v.jsx)(`option`,{value:e.value,children:xt[e.value]},e.value))})]}),(0,v.jsxs)(x,{children:[(0,v.jsx)(S,{theme:n,children:i(`system.debuffVisual`)}),(0,v.jsx)(C,{theme:n,value:it,onChange:async e=>{let t=e.target.value;if(p(t)){G(t),ut(t),ct(!0);try{await X(c.DEBUFF_VISUAL_PRESET,t)}finally{ct(!1)}}},children:ie.map(e=>(0,v.jsx)(`option`,{value:e.value,children:St[e.value]},e.value))})]}),(0,v.jsxs)(x,{children:[(0,v.jsx)(S,{theme:n,children:i(`system.tokenBadgeOne`)}),(0,v.jsxs)(`div`,{style:{display:`flex`,flexDirection:`column`,gap:`8px`,width:`100%`},children:[(0,v.jsxs)(`div`,{style:{display:`flex`,gap:`8px`,width:`100%`,alignItems:`center`},children:[(0,v.jsx)(C,{theme:n,value:dt.shape,"aria-label":i(`system.tokenBadgeShape`),onChange:async e=>{let t=e.target.value;qe(t)&&await Z(1,`shape`,t)},children:w.map(e=>(0,v.jsx)(`option`,{value:e,children:Ct[e]},e))}),(0,v.jsx)(ve,{theme:n,type:`color`,"aria-label":i(`system.tokenBadgeColor`),value:dt.color,onChange:async e=>{await Z(1,`color`,e.target.value)},style:{width:`56px`,padding:`4px`,minHeight:`36px`,flexShrink:0}})]}),(0,v.jsx)(`div`,{style:{width:`100%`,boxSizing:`border-box`},children:(0,v.jsxs)(C,{theme:n,value:dt.attribute,"aria-label":i(`system.tokenBadgeAttribute`),onChange:async e=>{await Z(1,`attribute`,e.target.value)},children:[(0,v.jsx)(`option`,{value:``,children:i(`system.tokenBadgeNoAttribute`)}),Dt.map(e=>(0,v.jsxs)(`option`,{value:e.attr_bid,children:[e.attr_abbr,` — `,e.attr_name,String(e.attr_type||``).toLowerCase()===`resource`?i(`system.resourceOptionSuffix`):``]},`badge-one-${e.attr_bid}`))]})})]})]}),(0,v.jsxs)(x,{children:[(0,v.jsx)(S,{theme:n,children:i(`system.tokenBadgeTwo`)}),(0,v.jsxs)(`div`,{style:{display:`flex`,flexDirection:`column`,gap:`8px`,width:`100%`},children:[(0,v.jsxs)(`div`,{style:{display:`flex`,gap:`8px`,width:`100%`,alignItems:`center`},children:[(0,v.jsx)(C,{theme:n,value:ft.shape,"aria-label":i(`system.tokenBadgeShape`),onChange:async e=>{let t=e.target.value;qe(t)&&await Z(2,`shape`,t)},children:w.map(e=>(0,v.jsx)(`option`,{value:e,children:Ct[e]},e))}),(0,v.jsx)(ve,{theme:n,type:`color`,"aria-label":i(`system.tokenBadgeColor`),value:ft.color,onChange:async e=>{await Z(2,`color`,e.target.value)},style:{width:`56px`,padding:`4px`,minHeight:`36px`,flexShrink:0}})]}),(0,v.jsx)(`div`,{style:{width:`100%`,boxSizing:`border-box`},children:(0,v.jsxs)(C,{theme:n,value:ft.attribute,"aria-label":i(`system.tokenBadgeAttribute`),onChange:async e=>{await Z(2,`attribute`,e.target.value)},children:[(0,v.jsx)(`option`,{value:``,children:i(`system.tokenBadgeNoAttribute`)}),Dt.map(e=>(0,v.jsxs)(`option`,{value:e.attr_bid,children:[e.attr_abbr,` — `,e.attr_name,String(e.attr_type||``).toLowerCase()===`resource`?i(`system.resourceOptionSuffix`):``]},`badge-two-${e.attr_bid}`))]})})]})]})]})]}),(0,v.jsxs)(Oe,{theme:n,children:[(0,v.jsx)(`h3`,{style:{color:n.PRIMARY,marginTop:0},children:i(`system.importSectionTitle`)}),(0,v.jsx)(`p`,{style:{color:t(n.PRIMARY,.8),fontSize:`14px`},children:i(Q?`system.importLockedDescription`:`system.importDescription`)}),(0,v.jsx)(De,{children:(0,v.jsx)(ve,{theme:n,type:`text`,value:M,onChange:e=>Ye(e.target.value),placeholder:Q?``:i(`system.shareIdPlaceholder`),disabled:N||Q,onKeyPress:e=>e.key===`Enter`&&Pt()})}),(0,v.jsxs)(Ie,{children:[(0,v.jsx)(g,{theme:n,onClick:Pt,disabled:N||Q||!M.trim(),children:i(N?`system.importButtonLoading`:`system.importButton`)}),(0,v.jsx)(g,{theme:n,variant:`secondary`,onClick:Rt,disabled:N,children:i(`system.useDefaultButton`)})]})]}),Xe&&(0,v.jsxs)(Pe,{theme:n,children:[(0,v.jsx)(`strong`,{children:i(`system.errorPrefix`)}),` `,Xe]}),Ze&&(0,v.jsxs)(Fe,{theme:n,children:[(0,v.jsx)(`strong`,{children:i(`system.successPrefix`)}),` `,Ze]}),pt.length>0&&(0,v.jsx)(Re,{children:(0,v.jsxs)(_e,{theme:n,children:[(0,v.jsx)(`h3`,{style:{color:n.PRIMARY,marginTop:0,marginBottom:`15px`},children:i(`system.backupsSectionTitle`)}),(0,v.jsx)(ze,{children:pt.map(e=>(0,v.jsxs)(Be,{theme:n,children:[(0,v.jsxs)(Ve,{children:[(0,v.jsx)(He,{theme:n,children:e.name}),(0,v.jsx)(Ue,{theme:n,children:i(`system.backedUpOn`,{value:zt(e.backupDate)})})]}),(0,v.jsxs)(We,{children:[(0,v.jsx)(Ge,{theme:n,onClick:()=>It(e),disabled:N,title:i(`system.importBackupTitle`),children:(0,v.jsx)(l,{size:18})}),(0,v.jsx)(Ge,{theme:n,$variant:`danger`,onClick:()=>At(e.name),disabled:N,title:i(`system.deleteBackupTitle`),children:(0,v.jsx)(u,{size:18})})]})]},`${e.name}-${e.backupDate}`))})]})})]}),(0,v.jsx)(pe,{isOpen:ht,title:i(`system.confirmActionTitle`),onClose:Nt,actions:(0,v.jsxs)(v.Fragment,{children:[(0,v.jsx)(g,{theme:n,variant:`secondary`,onClick:Nt,children:i(`system.cancel`)}),(0,v.jsx)(g,{theme:n,onClick:Mt,children:i(`system.confirm`)})]}),children:(0,v.jsx)(Le,{theme:n,children:yt})})]},`system`)};export{O as SystemPage};