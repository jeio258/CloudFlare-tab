
(function(){
  var PLAN = document.body.getAttribute('data-plan') || '1';
  var PAGE = document.body.getAttribute('data-page') || 'home';
  var KEY = 'pv:' + PLAN + ':state';

  var DEF = {
    mode:'dark', theme:'#5b8def', radius:16, cols:4, gap:20, layout:'standard',
    colorMode:'pure', bgColor:'#0f1216', gFrom:'#1e3c72', gTo:'#2a5298', wallpaper:'', dim:0.2,
    showClock:true, clock24h:false, clockSeconds:true, clockHeight:56, clockOpacity:1, clockShadow:false, clockAlign:'center',
    showDate:true, dateYear:true, dateMonth:true, dateDay:true, showWeek:true, showLunar:true,
    showWeather:true, showHistory:true, showHot:true, showRate:true, showYiyan:true, showBottom:true, showSub:false,
    searchW:640, searchH:52, searchR:14, searchBtn:'icon', searchPlaceholder:'搜索或输入网址', searchAuto:false,
    simpleMode:false, simpleRemove:false, simpleText:'', immersive:false,
    autoSync:true, shareEnabled:true, openType:'新标签页', tabTitle:'CloudFlare-tab',
    cards:[
      {id:'c1',t:'GitHub',s:'代码托管',u:'https://github.com',g:'开发',c:'#24292f',ab:'GH'},
      {id:'c2',t:'Linear',s:'项目管理',u:'https://linear.app',g:'开发',c:'#5e6ad2',ab:'Li'},
      {id:'c3',t:'Figma',s:'设计协作',u:'https://figma.com',g:'开发',c:'#a259ff',ab:'Fi'},
      {id:'c4',t:'Notion',s:'知识库',u:'https://notion.so',g:'工具',c:'#111111',ab:'No'},
      {id:'c5',t:'Excalidraw',s:'白板',u:'https://excalidraw.com',g:'工具',c:'#6965db',ab:'Ex'},
      {id:'c6',t:'少数派',s:'效率阅读',u:'https://sspai.com',g:'阅读',c:'#d71a1b',ab:'少'},
      {id:'c7',t:'Bilibili',s:'视频',u:'https://bilibili.com',g:'影音',c:'#fb7299',ab:'B'},
      {id:'c8',t:'Spotify',s:'音乐',u:'https://spotify.com',g:'影音',c:'#1db954',ab:'Sp'}
    ],
    groups:['全部','开发','工具','阅读','影音'], group:'全部'
  };

  var PRESET = {
    '1': { mode:'dark',  theme:'#5b8def', cols:10, radius:18, gap:20, clockHeight:56 },
    '2': { mode:'light', theme:'#0f766e', cols:9, radius:18, gap:18, clockHeight:52 },
    '3': { mode:'dark',  theme:'#b45309', cols:10, radius:18, gap:16, clockHeight:44 },
    '4': { mode:'dark',  theme:'#22d3ee', cols:8, radius:20, gap:16, clockHeight:52 },
    '5': { mode:'dark',  theme:'#a855f7', cols:7, radius:18, gap:18, clockHeight:52 },
    '6': { mode:'dark',  theme:'#a78bfa', cols:10, radius:18, gap:20, clockHeight:64, colorMode:'gradient', gFrom:'#2b1055', gTo:'#7597de' }
  };
  Object.assign(DEF, PRESET[PLAN] || {});
  var S = {};
  try { S = Object.assign({}, DEF, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch(e){ S = Object.assign({}, DEF); }
  if (!Array.isArray(S.cards)) S.cards = DEF.cards.slice();
  function save(){ try{ localStorage.setItem(KEY, JSON.stringify(S)); }catch(e){} }
  function $(s,r){ return (r||document).querySelector(s); }
  function $$(s,r){ return Array.prototype.slice.call((r||document).querySelectorAll(s)); }
  function esc(s){ return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
  function toast(m){ var t=$('#toast'); if(!t) return; t.textContent=m; t.classList.add('on'); clearTimeout(t._h); t._h=setTimeout(function(){t.classList.remove('on');},1600); }

  // ---------- 应用状态到页面 ----------
  function apply(){
    var b = document.body, r = document.body.style;
    b.setAttribute('data-mode', S.mode);
    b.setAttribute('data-layout', S.layout);
    b.setAttribute('data-simple', S.simpleMode ? '1' : '0');
    b.setAttribute('data-simple-remove', S.simpleRemove ? '1' : '0');
    b.setAttribute('data-immersive', S.immersive ? '1' : '0');
    b.setAttribute('data-show-sub', S.showSub ? '1' : '0');
    r.setProperty('--accent', S.theme);
    r.setProperty('--radius', S.radius + 'px');
    r.setProperty('--gap', S.gap + 'px');
    r.setProperty('--cols', String(S.cols));
    r.setProperty('--clock-h', S.clockHeight + 'px');
    r.setProperty('--clock-op', String(S.clockOpacity));
    r.setProperty('--clock-shadow', S.clockShadow ? '0 2px 18px rgba(0,0,0,.55)' : 'none');
    r.setProperty('--clock-align', S.clockAlign);
    r.setProperty('--search-w', S.searchW + 'px');
    r.setProperty('--search-h', S.searchH + 'px');
    r.setProperty('--search-r', S.searchR + 'px');
    var wall = $('.wall');
    if (wall) {
      if (S.colorMode === 'wallpaper' && S.wallpaper) { wall.style.background = 'url(' + JSON.stringify(S.wallpaper).slice(1,-1) + ') center/cover no-repeat'; }
      else if (S.colorMode === 'gradient') { wall.style.background = 'linear-gradient(135deg,' + S.gFrom + ',' + S.gTo + ')'; }
      else { wall.style.background = (S.bgColor && S.bgColor !== '#0f1216') ? S.bgColor : ''; }
    }
    var ph = $('#sph'); if (ph) ph.placeholder = S.searchPlaceholder || '';
    var ei = $('#engIcon'); if (ei) ei.textContent = (S.engine || '必应').slice(0, 1);
    renderEngineMenu();
    var sb = $('#sbtn');
    if (sb) sb.innerHTML = S.searchBtn === 'text'
      ? '搜索'
      : '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>';
    var w = $('#weatherChip'); if (w) w.style.display = S.showWeather ? '' : 'none';
    [['w-weather', 'showWeather'], ['w-hot', 'showHot'], ['w-rate', 'showRate'], ['w-yiyan', 'showYiyan']].forEach(function(p){
      var el = $('#' + p[0]); if (el) el.style.display = S[p[1]] ? '' : 'none';
    });
    var bl = $('#bottom'); if (bl) bl.style.display = S.showBottom ? '' : 'none';
    var si = $('#simpleText'); if (si) { si.style.display = (S.simpleMode && S.simpleRemove && S.simpleText) ? 'block' : 'none'; si.textContent = S.simpleText || ''; }
    if (S.tabTitle) document.title = S.tabTitle;
    renderCards();
    renderClock();
  }

  var ENGINES = [
    { name: '必应', c: '#0a7cff' }, { name: '百度', c: '#2932e1' },
    { name: 'Google', c: '#4285f4' }, { name: 'DuckDuckGo', c: '#de5833' }
  ];
  function renderEngineMenu(){
    var em = $('#engineMenu'); if (!em) return;
    em.innerHTML = ENGINES.map(function(e){
      return '<button type="button" data-engine="' + e.name + '" role="option" aria-selected="' + (e.name === (S.engine || '必应')) + '" class="' + (e.name === (S.engine || '必应') ? 'on' : '') + '"><span class="eng" style="background:' + e.c + '">' + e.name.slice(0, 1) + '</span>' + e.name + '</button>';
    }).join('');
  }

  // ---------- 时钟 ----------
  function renderClock(){
    var c = $('#clock'), d = $('#date');
    if (!c) return;
    var now = new Date();
    var h = now.getHours(), m = now.getMinutes(), sec = now.getSeconds();
    var hh = S.clock24h ? h : (h % 12 || 12);
    var txt = (S.clock24h ? String(hh).padStart(2,'0') : String(hh)) + ':' + String(m).padStart(2,'0') + (S.clockSeconds ? ':' + String(sec).padStart(2,'0') : '');
    c.textContent = S.showClock ? txt : '';
    c.style.display = S.showClock ? '' : 'none';
    if (d) {
      d.style.display = S.showDate ? '' : 'none';
      var parts = [];
      if (S.dateYear) parts.push(now.getFullYear() + ' 年');
      if (S.dateMonth) parts.push((now.getMonth() + 1) + ' 月');
      if (S.dateDay) parts.push(now.getDate() + ' 日');
      if (S.showWeek) parts.push('星期' + '日一二三四五六'.charAt(now.getDay()));
      if (S.showLunar) parts.push('农历十月十五');
      d.textContent = parts.join(' ');
    }
  }
  setInterval(renderClock, 1000);

  // ---------- 卡片 ----------
  function renderCards(){
    var box = $('#cards'); if (!box) return;
    var q = ($('#sph') && $('#sph').value || '').trim().toLowerCase();
    var list = S.cards.filter(function(c){
      if (S.group && S.group !== '全部' && c.g !== S.group) return false;
      if (q && (c.t.toLowerCase().indexOf(q) < 0 && (c.u||'').toLowerCase().indexOf(q) < 0)) return false;
      return true;
    });
    box.innerHTML = list.map(function(c, i){
      var size = (PLAN === '4' && i === 0) ? '2x2' : (PLAN === '4' && i === 1 ? '2x1' : '1x1');
      return '<div class="card" data-id="' + c.id + '" data-size="' + size + '">'
        + '<span class="ico" style="background:' + (c.ic ? 'transparent' : c.c) + '">' + (c.ic ? '<img src="' + esc(c.ic) + '" alt="">' : esc(c.ab || c.t.slice(0,2))) + '</span>'
        + '<span style="min-width:0"><p class="t">' + esc(c.t) + '</p><p class="s">' + esc(c.s || c.u) + '</p></span>'
        + '<span class="ops"><b data-op="edit" title="编辑">✎</b><b data-op="del" title="删除">✕</b></span>'
        + '</div>';
    }).join('') || '<div style="color:var(--muted);font-size:13px">该分组暂无卡片</div>';
    var g = $('#groups');
    if (g) g.innerHTML = S.groups.map(function(n){ return '<button data-g="' + esc(n) + '" class="' + (n === S.group ? 'on' : '') + '">' + esc(n) + '</button>'; }).join('');
    var rl = $('#railList');
    if (rl) rl.innerHTML = S.groups.map(function(n){
      var cnt = n === '全部' ? S.cards.length : S.cards.filter(function(c){ return c.g === n; }).length;
      var on = n === S.group;
      return '<a data-g="' + esc(n) + '" style="display:flex;justify-content:space-between;align-items:center;padding:9px 12px;border-radius:9px;font-size:13px;cursor:pointer;margin-bottom:2px;color:' + (on ? 'var(--text)' : 'var(--muted)') + ';background:' + (on ? 'var(--panel2)' : 'transparent') + '"><span>' + esc(n) + '</span><span style="font-size:11px;opacity:.65">' + cnt + '</span></a>';
    }).join('');
  }

  // ---------- 设置面板 ----------
  var SCHEMA = [
    { id:'profile', name:'个人中心', sub:'账号资料与密码', secs:[
      { t:'账号', rows:[
        { k:'userName', l:'用户名', d:'字母开头 3–20 位', c:'txt', v:'lanyue' },
        { k:'nickName', l:'昵称', d:'最多 20 字符', c:'txt', v:'蓝月' },
        { k:'sex', l:'性别', c:'seg', o:['未设置','男','女'], v:'未设置' },
        { k:'phone', l:'手机号', d:'可选', c:'txt', v:'' },
        { k:'birthday', l:'生日', d:'可选', c:'txt', v:'' } ]},
      { t:'安全', rows:[ { k:'pwd', l:'修改密码', d:'原密码 + 新密码', c:'btn', v:'修改' } ]}
    ]},
    { id:'home', name:'主界面', sub:'背景、页面元素与打开方式', secs:[
      { t:'背景与壁纸', rows:[
        { k:'colorMode', l:'颜色模式', d:'纯色 / 渐变 / 壁纸', c:'seg', o:['纯色','渐变','壁纸'] },
        { k:'bgColor', l:'纯色背景', c:'color' },
        { k:'gFrom', l:'渐变起始', c:'color' }, { k:'gTo', l:'渐变结束', c:'color' },
        { k:'wallpaper', l:'壁纸地址', d:'图片 URL', c:'txt' },
        { k:'dim', l:'壁纸亮度', c:'range', min:0, max:0.8, step:0.05, fmt:'pct' } ]},
      { t:'页面元素', rows:[
        { k:'showClock', l:'时钟与日期', c:'sw' }, { k:'showWeather', l:'天气挂件', c:'sw' },
        { k:'showHistory', l:'历史记录挂件', c:'sw' }, { k:'showHot', l:'热榜挂件', c:'sw' },
        { k:'showRate', l:'汇率挂件', c:'sw' }, { k:'showYiyan', l:'一言挂件', c:'sw' },
        { k:'showBottom', l:'底部链接', c:'sw' }, { k:'immersive', l:'沉浸状态', d:'隐藏卡片网格', c:'sw' } ]},
      { t:'外观', rows:[
        { k:'mode', l:'明暗模式', c:'seg', o:['dark','light'], ox:['深色','浅色'] },
        { k:'theme', l:'主题色', c:'theme' },
        { k:'radius', l:'卡片圆角', c:'range', min:0, max:26, step:1, fmt:'px' },
        { k:'gap', l:'卡片间距', c:'range', min:8, max:36, step:2, fmt:'px' },
        { k:'cols', l:'每行最多卡片数', c:'range', min:4, max:12, step:1, fmt:'' } ]},
      { t:'其他', rows:[ { k:'openType', l:'打开方式', c:'seg', o:['新标签页','新窗口','当前页'] },
        { k:'tabTitle', l:'标签页标题', c:'txt' } ]}
    ]},
    { id:'layout', name:'排版布局', sub:'卡片形态与密度', secs:[
      { t:'布局', rows:[ { k:'layout', l:'卡片布局', d:'标准卡行 / 64px 方块', c:'seg', o:['standard','squares'], ox:['标准','方块'] },
        { k:'cols', l:'每行最多卡片数', c:'range', min:4, max:12, step:1, fmt:'' },
        { k:'gap', l:'卡片间距', c:'range', min:8, max:36, step:2, fmt:'px' },
        { k:'radius', l:'卡片圆角', c:'range', min:0, max:26, step:1, fmt:'px' },
        { k:'showSub', l:'显示卡片副标题', d:'关闭则只显示图标与名称', c:'sw' } ]}
    ]},
    { id:'simple', name:'简约模式', sub:'隐藏顶部与卡片，只留必要内容', secs:[
      { t:'简约模式', rows:[
        { k:'simpleMode', l:'启用简约模式', d:'隐藏卡片区', c:'sw' },
        { k:'simpleRemove', l:'移除顶部', d:'时间与搜索一并隐藏', c:'sw' },
        { k:'simpleText', l:'自定义文本', c:'txt' },
        { k:'simpleExit', l:'点击文本退出', c:'sw', v:true } ]}
    ]},
    { id:'clock', name:'时间日期', sub:'时钟格式、日期组成与替换', secs:[
      { t:'时钟', rows:[
        { k:'showClock', l:'显示时钟', c:'sw' }, { k:'clock24h', l:'24 小时制', c:'sw' },
        { k:'clockSeconds', l:'显示秒', c:'sw' },
        { k:'clockHeight', l:'时间高度', c:'range', min:32, max:96, step:2, fmt:'px' },
        { k:'clockOpacity', l:'透明度', c:'range', min:0.3, max:1, step:0.05, fmt:'pct' },
        { k:'clockShadow', l:'文字阴影', c:'sw' },
        { k:'clockAlign', l:'对齐方式', c:'seg', o:['left','center','right'], ox:['左','中','右'] } ]},
      { t:'日期', rows:[
        { k:'showDate', l:'显示日期', c:'sw' }, { k:'dateYear', l:'年份', c:'sw' },
        { k:'dateMonth', l:'月份', c:'sw' }, { k:'dateDay', l:'日', c:'sw' },
        { k:'showWeek', l:'星期', c:'sw' }, { k:'showLunar', l:'农历', d:'总开关', c:'sw' } ]}
    ]},
    { id:'search', name:'搜索栏', sub:'引擎、联想与外观', secs:[
      { t:'搜索', rows:[
        { k:'engine', l:'默认引擎', c:'seg', o:['必应','百度','Google','DuckDuckGo'], v:'必应' },
        { k:'searchSuggest', l:'搜索联想', c:'sw', v:true },
        { k:'searchHistory', l:'本地搜索历史', c:'sw', v:true },
        { k:'searchAuto', l:'自动聚焦', c:'sw' },
        { k:'searchPlaceholder', l:'提示词', c:'txt' } ]},
      { t:'外观', rows:[
        { k:'searchW', l:'最大宽度', c:'range', min:480, max:900, step:20, fmt:'px' },
        { k:'searchH', l:'高度', c:'range', min:40, max:72, step:2, fmt:'px' },
        { k:'searchR', l:'圆角', c:'range', min:4, max:26, step:1, fmt:'px' },
        { k:'searchBtn', l:'按钮样式', c:'seg', o:['icon','text'], ox:['图标','文字'] } ]}
    ]},
    { id:'cards', name:'卡片管理', sub:'增删改、分组与书签导入', secs:[ { t:'卡片', rows:[ { k:'cards', c:'cards' } ]} ]},
    { id:'sync', name:'数据同步', sub:'云端快照与冲突处理', secs:[
      { t:'同步', rows:[
        { k:'autoSync', l:'自动同步', d:'改动 2 秒内推送云端', c:'sw' },
        { k:'cloudTime', l:'云端时间', c:'info', v:'2026-11-04 09:41' },
        { k:'pull', l:'拉取云端', d:'用云端覆盖本机', c:'btn', v:'拉取' },
        { k:'push', l:'推送本机', d:'用本机覆盖云端', c:'btn', v:'推送' } ]}
    ]},
    { id:'share', name:'个性分享', sub:'只读主页的公开开关', secs:[
      { t:'分享', rows:[
        { k:'shareEnabled', l:'开启分享', d:'隐藏记事本等隐私字段', c:'sw' },
        { k:'shareUrl', l:'分享地址', c:'info', v:'vab.994613.xyz/s/lanyue' } ]}
    ]},
    { id:'backup', name:'迁移备份', sub:'导出与导入配置', secs:[
      { t:'备份', rows:[ { k:'export', l:'导出配置', d:'设置 + 卡片 + 记事本', c:'btn', v:'导出' },
        { k:'import', l:'导入配置', d:'JSON，非法值自动净化', c:'btn', v:'导入' } ]}
    ]},
    { id:'reset', name:'重置回退', sub:'清除本机数据', secs:[
      { t:'重置', rows:[
        { k:'resetSettings', l:'重置设置', d:'保留卡片', c:'btn', v:'重置' },
        { k:'clearCards', l:'清除卡片', d:'删除全部卡片', c:'btn', v:'清除', danger:true },
        { k:'clearAll', l:'清除全部数据', d:'恢复初始状态', c:'btn', v:'清除', danger:true } ]}
    ]},
    { id:'admin', name:'管理后台', sub:'用户、公告与默认主页', secs:[
      { t:'概览', rows:[ { k:'adminDash', c:'admin' } ]}
    ]},
    { id:'about', name:'关于我们', sub:'版本与反馈', secs:[
      { t:'关于', rows:[
        { k:'ver', l:'版本', c:'info', v:'v1.0.0' },
        { k:'repo', l:'开源地址', c:'info', v:'jeio258/CloudFlare-tab' } ]}
    ]}
  ];
  var cur = 'home';

  function getVal(k){ return (k in S) ? S[k] : (DEF[k]); }
  function setVal(k, v){ S[k] = v; save(); apply(); if (PAGE === 'home' && $('#drawer').classList.contains('on')) renderPanel(); }

  function ctl(row){
    var k = row.k, v = row.c === 'seg' || row.c === 'sw' ? (row.v !== undefined && !(k in S) ? row.v : getVal(k)) : getVal(k);
    if (row.c === 'sw') return '<span class="sw ' + (v ? 'on' : '') + '" data-k="' + k + '" data-t="sw"><i></i></span>';
    if (row.c === 'seg') {
      var opts = row.o, labels = row.ox || opts;
      return '<span class="seg" data-k="' + k + '">' + opts.map(function(o, i){ return '<span data-v="' + esc(o) + '" class="' + (String(v) === String(o) ? 'on' : '') + '">' + esc(labels[i]) + '</span>'; }).join('') + '</span>';
    }
    if (row.c === 'range') {
      var val = v == null ? row.min : v;
      var disp = row.fmt === 'pct' ? Math.round(val * 100) + '%' : val + (row.fmt || '');
      return '<span class="ctl"><input type="range" data-k="' + k + '" min="' + row.min + '" max="' + row.max + '" step="' + (row.step||1) + '" value="' + val + '"><span style="font-size:11.5px;color:var(--muted);width:52px;text-align:right">' + disp + '</span></span>';
    }
    if (row.c === 'color') return '<span class="ctl"><input class="inp" style="width:96px" data-k="' + k + '" value="' + esc(v || '') + '" placeholder="#000000"></span>';
    if (row.c === 'theme') return '<span class="colors">' + ['#5b8def','#0f766e','#b45309','#a855f7','#ef4444','#22d3ee'].map(function(c){ return '<i data-k="theme" data-t="theme" data-v="' + c + '" style="background:' + c + '" class="' + (v === c ? 'on' : '') + '"></i>'; }).join('') + '</span>';
    if (row.c === 'txt') return '<input class="inp" style="width:200px" data-k="' + k + '" value="' + esc(row.v !== undefined && !(k in S) ? row.v : (v || '')) + '" placeholder="' + esc(row.d || '') + '">';
    if (row.c === 'btn') return '<button class="btn ' + (row.danger ? 'danger' : '') + '" data-act="' + k + '">' + esc(row.v || '') + '</button>';
    if (row.c === 'info') return '<span style="font-size:12px;color:var(--muted)">' + esc(row.v || '') + '</span>';
    if (row.c === 'cards') return '<div style="padding:8px 0">' + S.cards.map(function(c){
        return '<div class="row"><span class="nm"><span class="ico" style="background:' + c.c + '">' + esc(c.ab||c.t.slice(0,2)) + '</span><span><div class="lb">' + esc(c.t) + '</div><div class="ds">' + esc(c.u) + '</div></span></span>'
          + '<span class="ctl"><button class="btn" data-act="card-edit" data-id="' + c.id + '">编辑</button><button class="btn danger" data-act="card-del" data-id="' + c.id + '">删除</button></span></div>';
      }).join('') + '<div style="padding:10px 0 4px"><button class="btn pri" data-act="card-add">＋ 添加卡片</button> <button class="btn" data-act="import">导入书签</button></div></div>';
    if (row.c === 'admin') return '<div style="padding:10px 0"><div style="display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin-bottom:14px"><div><div class="ds">总用户</div><div style="font-size:22px">128</div></div><div><div class="ds">今日新增</div><div style="font-size:22px">6</div></div><div><div class="ds">开启分享</div><div style="font-size:22px">23</div></div></div><div class="ds">用户列表：lanyue（管理员） · tester（普通）</div></div>';
    return '';
  }
  var batchMode = false, sel = new Set();

  function cardRow(c){
    return '<div class="row"><span class="nm">'
      + (batchMode ? '<input type="checkbox" data-sel="' + c.id + '" ' + (sel.has(c.id) ? 'checked' : '') + ' style="accent-color:var(--accent)">' : '')
      + '<span class="ico" style="background:' + c.c + '">' + esc(c.ab || c.t.slice(0,2)) + '</span>'
      + '<span><div class="lb">' + esc(c.t) + '</div><div class="ds">' + esc(c.u) + '</div></span></span>'
      + '<span class="ctl"><button class="btn" data-act="card-edit" data-id="' + c.id + '">编辑</button><button class="btn danger" data-act="card-del" data-id="' + c.id + '">删除</button></span></div>';
  }

  function cardsPanel(){
    var h = '<div class="sec"><div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:4px">'
      + '<button class="btn pri" data-act="card-add">＋ 添加卡片</button>'
      + '<button class="btn" data-act="batch-toggle">' + (batchMode ? '退出批量' : '批量管理') + '</button>'
      + '<button class="btn" data-act="import">导入书签</button></div></div>';
    if (batchMode) {
      h += '<div class="sec"><div class="box"><div style="display:flex;gap:8px;align-items:center;padding:10px 0;flex-wrap:wrap">'
        + '<span style="font-size:12px;color:var(--muted)">已选 ' + sel.size + ' 张</span>'
        + '<button class="btn" data-act="sel-all">' + (sel.size === S.cards.length ? '全不选' : '全选') + '</button>'
        + '<select class="inp" id="batchGroup"><option value="">移动到分组…</option>' + S.groups.filter(function(g){return g!=='全部';}).map(function(g){return '<option value="'+esc(g)+'">'+esc(g)+'</option>';}).join('') + '</select>'
        + '<button class="btn" data-act="batch-move">移动</button>'
        + '<button class="btn danger" data-act="batch-del">删除</button>'
        + '</div></div></div>';
    }
    S.groups.filter(function(g){ return g !== '全部'; }).forEach(function(g){
      var items = S.cards.filter(function(c){ return c.g === g; });
      h += '<div class="sec"><div class="st">' + esc(g) + '（' + items.length + '）</div><div class="box">'
        + (items.length ? items.map(cardRow).join('') : '<div class="row"><span class="ds">暂无卡片</span></div>')
        + '</div></div>';
    });
    var rest = S.cards.filter(function(c){ return !S.groups.includes(c.g) || c.g === ''; });
    if (rest.length) h += '<div class="sec"><div class="st">未分组（' + rest.length + '）</div><div class="box">' + rest.map(cardRow).join('') + '</div></div>';
    h += '<div class="sec"><div class="st">分组管理</div><div class="box">'
      + '<div class="row"><input class="inp" id="newGroup" placeholder="新分组名称" style="width:170px"><button class="btn" data-act="group-add">添加分组</button></div>'
      + S.groups.filter(function(g){ return g !== '全部'; }).map(function(g){
          return '<div class="row"><div class="lb">' + esc(g) + '</div><div class="ctl"><button class="btn" data-act="group-rename" data-g="' + esc(g) + '">改名</button><button class="btn danger" data-act="group-del" data-g="' + esc(g) + '">删除</button></div></div>';
        }).join('')
      + '</div></div>';
    return h;
  }

  function renderPanel(){
    var p = SCHEMA.filter(function(x){ return x.id === cur; })[0];
    $('#dtitle').textContent = p.name;
    $('#dsub').textContent = p.sub;
    $('#dmenu').innerHTML = SCHEMA.map(function(x){ return '<a data-tab="' + x.id + '" class="' + (x.id === cur ? 'on' : '') + '">' + x.name + '</a>'; }).join('');
    $('#dbody').innerHTML = p.secs.map(function(sec){
      return '<div class="sec"><div class="st">' + sec.t + '</div><div class="box">' + sec.rows.map(function(r){
        if (r.c === 'cards') return '';
        return '<div class="row"><div><div class="lb">' + esc(r.l || '') + '</div>' + (r.d ? '<div class="ds">' + esc(r.d) + '</div>' : '') + '</div><div class="ctl">' + ctl(r) + '</div></div>';
      }).join('') + '</div></div>';
    }).join('') + (p.id === 'cards' ? cardsPanel() : '');
  }

  // ---------- 事件 ----------
  document.addEventListener('click', function(e){
    var t = e.target;
    var tab = t.closest && t.closest('[data-tab]');
    if (tab) { cur = tab.getAttribute('data-tab'); renderPanel(); return; }
    var g = t.closest && t.closest('[data-g]');
    if (g) { S.group = g.getAttribute('data-g'); save(); renderCards(); return; }
    var op = t.closest && t.closest('[data-op]');
    if (op) {
      e.stopPropagation();
      var id = op.closest('.card').getAttribute('data-id');
      if (op.getAttribute('data-op') === 'del') { if (confirm('删除该卡片？')) { S.cards = S.cards.filter(function(c){return c.id!==id;}); save(); apply(); renderPanel(); toast('已删除'); } }
      else openCard(id);
      return;
    }
    var act = t.closest && t.closest('[data-act]');
    if (act) {
      var a = act.getAttribute('data-act');
      if (a === 'card-add') return openCard(null);
      if (a === 'fetch-info') {
        var fu = ($('#f-u') && $('#f-u').value) || '';
        var host = '';
        try { host = new URL(fu).hostname; } catch (e) { host = ''; }
        if (!host) return toast('请先填写正确的 http(s) 链接');
        $('#f-t').value = $('#f-t').value || host.replace(/^www\./, '');
        $('#f-ic').value = '/api/icon?host=' + host;
        $('#f-prev').innerHTML = '<img src="/api/icon?host=' + host + '" style="height:24px;object-fit:contain" onerror="this.parentNode.innerHTML=\'<span class=&quot;ds&quot; style=&quot;margin:0&quot;>无法预览</span>\'">';
        $('#f-fetch-msg').textContent = '已获取：标题 ' + host.replace(/^www\./, '') + ' · 图标 /api/icon';
        return toast('已获取站点信息');
      }
      if (a === 'card-edit') return openCard(act.getAttribute('data-id'));
      if (a === 'card-del') { var cid = act.getAttribute('data-id'); S.cards = S.cards.filter(function(c){return c.id!==cid;}); save(); apply(); renderPanel(); return toast('已删除'); }
      if (a === 'import') return toast('已导入 42 个书签（演示）');
      if (a === 'resetSettings') { S = Object.assign({}, DEF, {cards:S.cards}); save(); apply(); renderPanel(); return toast('已重置设置'); }
      if (a === 'clearCards') { if (confirm('清除全部卡片？')) { S.cards = []; save(); apply(); renderPanel(); toast('已清除'); } return; }
      if (a === 'clearAll') { if (confirm('清除全部数据？')) { localStorage.removeItem(KEY); location.reload(); } return; }
      if (a === 'push') return toast('已推送到云端（演示）');
      if (a === 'pull') return toast('已从云端拉取（演示）');
      if (a === 'export') return toast('已导出 JSON（演示）');
      if (a === 'import2') return toast('选择文件（演示）');
      if (a === 'batch-toggle') { batchMode = !batchMode; sel.clear(); renderPanel(); return; }
      if (a === 'sel-all') { if (sel.size === S.cards.length) sel.clear(); else S.cards.forEach(function(c){ sel.add(c.id); }); renderPanel(); return; }
      if (a === 'batch-move') { var bg = $('#batchGroup') ? $('#batchGroup').value : ''; if (!bg) return toast('请选择目标分组'); S.cards = S.cards.map(function(c){ return sel.has(c.id) ? Object.assign({}, c, { g: bg }) : c; }); sel.clear(); save(); apply(); renderPanel(); return toast('已移动'); }
      if (a === 'batch-del') { if (!sel.size) return toast('未选择卡片'); if (confirm('删除选中的 ' + sel.size + ' 张？')) { S.cards = S.cards.filter(function(c){ return !sel.has(c.id); }); sel.clear(); save(); apply(); renderPanel(); } return; }
      if (a === 'group-add') { var ng = $('#newGroup') ? $('#newGroup').value : ''; ng = ng.trim(); if (!ng) return toast('请输入分组名'); if (S.groups.indexOf(ng) >= 0) return toast('分组已存在'); S.groups.push(ng); save(); renderPanel(); return toast('已添加分组'); }
      if (a === 'group-rename') { var og = act.getAttribute('data-g'); var rn = prompt('新的分组名称', og); if (!rn || rn === og) return; rn = rn.trim(); if (S.groups.indexOf(rn) >= 0) return toast('已存在'); S.groups = S.groups.map(function(g){ return g === og ? rn : g; }); S.cards = S.cards.map(function(c){ return c.g === og ? Object.assign({}, c, { g: rn }) : c; }); save(); apply(); renderPanel(); return toast('已改名'); }
      if (a === 'group-del') { var dg = act.getAttribute('data-g'); if (!confirm('删除分组「' + dg + '」？组内卡片移至未分组')) return; S.groups = S.groups.filter(function(g){ return g !== dg; }); S.cards = S.cards.map(function(c){ return c.g === dg ? Object.assign({}, c, { g: '' }) : c; }); save(); apply(); renderPanel(); return toast('已删除分组'); }
      if (a === 'pwd') return toast('修改密码（演示）');
      return toast('演示：' + a);
    }
    var sw = t.closest && t.closest('.sw[data-k]');
    if (sw) { var k = sw.getAttribute('data-k'); setVal(k, !getVal(k)); renderPanel(); return; }
    var seg = t.closest && t.closest('.seg[data-k] [data-v]');
    if (seg) { var k2 = seg.closest('.seg').getAttribute('data-k'); setVal(k2, seg.getAttribute('data-v')); renderPanel(); return; }
    var theme = t.closest && t.closest('[data-t="theme"]');
    if (theme) { setVal('theme', theme.getAttribute('data-v')); renderPanel(); return; }
    if (t.closest && t.closest('#openDrawer')) { cur = 'home'; $('#mask').classList.add('on'); $('#drawer').classList.add('on'); renderPanel(); return; }
    if (t.closest && (t.closest('#mask') || t.closest('#closeDrawer'))) { $('#mask').classList.remove('on'); $('#drawer').classList.remove('on'); return; }
    if (t.closest && t.closest('#engineBtn')) { var em0 = $('#engineMenu'); if (em0) em0.classList.toggle('on'); return; }
    var emi = t.closest && t.closest('[data-engine]');
    if (emi) { S.engine = emi.getAttribute('data-engine'); save(); apply(); var em1 = $('#engineMenu'); if (em1) em1.classList.remove('on'); return toast('已切换为 ' + S.engine); }
    if (!(t.closest && t.closest('.engine-wrap'))) { var em2 = $('#engineMenu'); if (em2) em2.classList.remove('on'); }
    if (t.closest && t.closest('#toggleImmersive')) { setVal('immersive', !S.immersive); renderPanel(); return; }
  });
  document.addEventListener('input', function(e){
    var el = e.target;
    if (!el.matches('input[data-k]')) return;
    var k = el.getAttribute('data-k');
    var v = el.type === 'range' ? Number(el.value) : el.value;
    S[k] = v; save(); apply();
    var disp = el.parentNode && el.parentNode.querySelector('span');
    if (disp && el.type === 'range') { var step = Number(el.getAttribute('step'))||1; var fmt = (k==='clockOpacity'||k==='dim') ? Math.round(v*100)+'%' : v + (el.parentNode.querySelector('span') && el.parentNode.querySelector('span').dataset.fmt || ''); disp.textContent = (k==='clockOpacity'||k==='dim')?Math.round(v*100)+'%':(v+(k.indexOf('Height')>=0||k==='radius'||k==='gap'||k==='searchW'||k==='searchH'||k==='searchR'?'px':'')); }
  });
  document.addEventListener('change', function(e){
    var el = e.target;
    if (el.matches('[data-sel]')) { var sid = el.getAttribute('data-sel'); if (el.checked) sel.add(sid); else sel.delete(sid); renderPanel(); return; }
    if (el.matches('input[data-k][type=color]') || el.matches('select[data-k]')) { S[el.getAttribute('data-k')] = el.value; save(); apply(); }
  });

  // 搜索
  var searchEl = $('#sph');
  if (searchEl) {
    searchEl.addEventListener('input', function(){ renderCards(); });
    searchEl.addEventListener('keydown', function(e){ if (e.key === 'Enter' && searchEl.value) { toast('搜索：' + searchEl.value + '（演示）'); } });
  }

  // ---------- 卡片编辑弹窗 ----------
  function openCard(id){
    var c = id ? S.cards.filter(function(x){return x.id===id;})[0] : {id:'',t:'',s:'',u:'https://',g:'未分组',c:'#5b8def',ab:''};
    $('#ceTitle').textContent = id ? '编辑卡片' : '添加卡片';
    $('#ceBody').innerHTML = ''
      + '<div class="f"><label>名称</label><input id="f-t" value="' + esc(c.t) + '"></div>'
      + '<div class="f"><label>副标题</label><input id="f-s" value="' + esc(c.s||'') + '"></div>'
      + '<div class="f"><label>链接（仅 http/https）</label><input id="f-u" value="' + esc(c.u||'') + '"></div>'
      + '<div class="f"><label>网站信息</label><button type="button" class="btn" data-act="fetch-info" style="width:100%;height:34px">自动获取标题 / 描述 / 图标</button><div class="ds" id="f-fetch-msg" style="margin-top:6px">输入链接后点击获取，将从该站点抓取标题、描述与图标</div></div>'
      + '<div class="grid2"><div class="f"><label>图标</label><input id="f-ic" value="' + esc(c.ic||'') + '" placeholder="留空则使用站点图标"></div>'
      + '<div class="f"><label>图标预览</label><div id="f-prev" style="height:34px;display:grid;place-items:center;border:1px solid var(--line);border-radius:8px;background:var(--panel2);overflow:hidden">' + (c.ic ? '<img src="' + esc(c.ic) + '" style="height:24px;object-fit:contain">' : '<span class="ds" style="margin:0">—</span>') + '</div></div></div>'
      + '<div class="grid2"><div class="f"><label>所属分组</label><select id="f-g">' + S.groups.filter(function(g){return g!=='全部';}).map(function(g){ return '<option ' + (c.g===g?'selected':'') + '>' + esc(g) + '</option>'; }).join('') + '</select></div>'
      + '<div class="f"><label>展示样式</label><select id="f-st"><option>默认</option><option>横版</option><option>竖版</option><option>纯图</option><option>纯文本</option></select></div></div>'
      + '<div class="grid2"><div class="f"><label>卡片大小</label><select id="f-sz"><option>1×1</option><option>2×1</option><option>4×1</option><option>1×2</option><option>2×2</option><option>4×2</option></select></div>'
      + '<div class="f"><label>字号</label><input id="f-fs" type="number" value="14"></div></div>';
    $('#ce').classList.add('on');
    $('#ce').dataset.editId = id || '';
  }
  var ceSave = $('#ceSave');
  if (ceSave) ceSave.addEventListener('click', function(){
    var id = $('#ce').dataset.editId;
    var t = $('#f-t').value.trim(), u = $('#f-u').value.trim();
    if (!t) return toast('请填写名称');
    if (!/^https?:\/\//i.test(u)) return toast('链接需以 http(s):// 开头');
    var prev = S.cards.filter(function(x){ return x.id === id; })[0];
    var obj = { id: id || ('c' + Date.now()), t: t, s: $('#f-s').value.trim(), u: u, g: $('#f-g').value, c: (prev && prev.c) || '#5b8def', ic: $('#f-ic').value.trim(), ab: '' };
    if (id) { S.cards = S.cards.map(function(c){ return c.id === id ? obj : c; }); } else { S.cards.push(obj); }
    save(); apply(); renderPanel(); $('#ce').classList.remove('on'); toast(id ? '已保存' : '已添加');
  });
  var ceCancel = $('#ceCancel');
  if (ceCancel) ceCancel.addEventListener('click', function(){ $('#ce').classList.remove('on'); });

  // ---------- 其他页面 ----------
  if (PAGE === 'auth') {
    $$('.atab').forEach(function(t){ t.addEventListener('click', function(){ $$('.atab').forEach(function(x){x.classList.remove('on');}); t.classList.add('on'); $('#aform').setAttribute('data-tab', t.getAttribute('data-tab')); }); });
    var ab = $('#aBtn'); if (ab) ab.addEventListener('click', function(){ toast('登录成功（演示）'); setTimeout(function(){ location.href='home.html'; }, 600); });
  }
  if (PAGE === 'share' && $('#shareCards')) { renderShare(); }
  function renderShare(){
    var box = $('#shareCards');
    box.innerHTML = S.cards.map(function(c){
      return '<div class="card"><span class="ico" style="background:' + c.c + '">' + esc(c.ab||c.t.slice(0,2)) + '</span><span><p class="t">' + esc(c.t) + '</p><p class="s">' + esc(c.s||c.u) + '</p></span></div>';
    }).join('');
  }

  apply();
  if (PAGE === 'home') { apply(); }
})();
