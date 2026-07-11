/* =========================================================
   ソーラーオークション -- ルーティング / 描画ロジック
   ハッシュベースの簡易 SPA ルーター。バックエンド接続時は
   render系・submit系の各関数内にある DB 直接操作を fetch() に
   置き換えてください。
   ========================================================= */

function toast(msg){
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toast._timer);
  toast._timer = setTimeout(()=>t.classList.remove('show'), 2200);
}

/* ---------- routing ---------- */
window.addEventListener('hashchange', render);
window.addEventListener('DOMContentLoaded', ()=>{
  if(!location.hash) location.hash = '#/login';
  render();
});

function go(hash){ location.hash = hash; window.scrollTo(0,0); }

function currentRoute(){
  const h = location.hash.replace(/^#/,'') || '/login';
  return h.split('/').filter(Boolean);
}

function requireRole(role){
  if(!DB.currentUser || DB.currentUser.role !== role){
    go('#/login');
    return false;
  }
  return true;
}

/* ---------- shared chrome ---------- */
function headerHTML(){
  const u = DB.currentUser;
  const isAdmin = u && u.role === 'admin';
  let rightHTML;
  if(u){
    let mypageLink = '#/mypage';
    if(u.role==='seller') mypageLink = '#/seller';
    if(u.role==='admin') mypageLink = '#/admin';
    rightHTML = `<a href="${mypageLink}"><span class="uname">${esc(u.name)} 様</span></a><a class="sub-link" href="#/logout">ログアウト</a>`;
  } else {
    rightHTML = `<a class="login-cta" href="#/login">ログイン</a>`;
  }
  return `
  <header class="site-header ${isAdmin?'admin-header':''}">
    <a href="#/top" class="logo">ソーラーオークション<small>SOLAR AUCTIONS</small></a>
    <nav class="nav-center">
      <a href="#/top">出品一覧</a>
      <a href="#/results">落札結果</a>
      <a href="#/howto">使い方</a>
      <a href="assessment/index.html">かんたん査定</a>
    </nav>
    <div class="nav-right">${rightHTML}</div>
  </header>`;
}

function footerHTML(){
  return `
  <footer class="site-footer">
    <div class="footer-links">
      <a href="assessment/index.html">かんたん査定</a>
      <a href="#/faq">よくある質問</a>
      <a href="#/company">会社情報</a>
      <a href="#/contact">お問い合わせ</a>
      <a href="#/terms">利用規約</a>
      <a href="#/privacy">プライバシーポリシー</a>
    </div>
    <div class="footer-logo">ソーラーオークション<small>SOLAR AUCTIONS</small></div>
    <div class="footer-company">運営会社：株式会社ソーラーリノベーション　／　本サイトはフロントエンドのみのプロトタイプ実装です（データは保存されません）</div>
  </footer>`;
}

function titleBar(crumb, title){
  return `<div class="page-title-bar"><div class="crumb">${crumb}</div><h1>${title}</h1></div>`;
}
function crumbLight(text){
  return `<div class="crumb-light">${text}</div>`;
}

function sidebarNav(items, activeKey, accentClass, badgeText, badgeClass, userName){
  const links = items.map(it=>`<a href="${it.href}" class="${it.key===activeKey?('active '+accentClass):''}">${it.label} <span>›</span></a>`).join('');
  return `<div class="sidebar">
    <span class="badge ${badgeClass}">${badgeText}</span>
    <div class="uname">${esc(userName)} 様</div>
    <nav>${links}</nav>
  </div>`;
}

/* ================= RENDER ROOT ================= */
function render(){
  const parts = currentRoute();
  const root = parts[0] || 'login';
  let html = '';
  switch(root){
    case 'login': html = renderLoginRoutes(parts); break;
    case 'logout': html = renderLogout(); break;
    case 'top': html = renderTop(); break;
    case 'curated': html = renderCurated(); break;
    case 'results': html = renderResults(); break;
    case 'howto': html = renderHowto(); break;
    case 'faq': html = renderFaq(); break;
    case 'company': html = renderCompany(); break;
    case 'contact': html = renderContact(); break;
    case 'privacy': html = renderPrivacy(); break;
    case 'terms': html = renderTerms(); break;
    case 'detail': html = renderDetailRoutes(parts); break;
    case 'mypage': html = renderBidderMypage(parts); break;
    case 'seller': html = renderSeller(parts); break;
    case 'admin': html = renderAdmin(parts); break;
    default: html = renderTop();
  }
  document.getElementById('app').innerHTML = `<div id="main">${html}</div>${footerHTML()}`;
}

/* ================= LOGIN ================= */
function renderLoginRoutes(parts){
  const sub = parts[1];
  if(sub === 'bidder') return loginForm('bidder');
  if(sub === 'seller') return loginForm('seller');
  if(sub === 'admin') return loginForm('admin');
  if(sub === 'reset') return resetForm();
  return loginSelect();
}

function loginSelect(){
  return `
  ${headerHTML()}
  <div class="content center" style="max-width:600px;">
    <h1 class="mt24">ログイン</h1>
    <p class="muted">ログイン形式をお選びください。</p>
    <div style="max-width:460px;margin:30px auto 0;display:flex;flex-direction:column;gap:16px;">
      <a class="btn btn-red btn-block" href="#/login/bidder">入札ログイン・新規会員登録はこちら ▶</a>
      <a class="btn btn-block" style="background:var(--seller);color:#fff;" href="#/login/seller">出品ログイン・新規会員登録はこちら ▶</a>
      <a class="btn btn-gray btn-block mt16" href="#/top">特設ページへ（ログインせず一覧を見る）</a>
      <a class="small muted mt8" href="#/login/admin">管理者の方はこちら</a>
    </div>
  </div>`;
}

function loginForm(role){
  const roleLabel = role==='bidder' ? '入札者用ログイン画面' : role==='seller' ? '出品者用ログイン画面' : '管理者用ログイン画面';
  return `
  ${headerHTML()}
  <div class="content form-narrow center">
    <h1>${roleLabel}</h1>
    <form onsubmit="doLogin(event,'${role}')" class="mt24" style="text-align:left;">
      <label class="field"><span class="label-txt">メールアドレス</span><input type="email" value="demo@example.com" required></label>
      <label class="field"><span class="label-txt">PASS</span><input type="password" value="demopass" required></label>
      <label class="field small"><input type="checkbox" style="width:auto;display:inline-block;"> ログインしたままにする</label>
      <button class="btn btn-gray btn-block" type="submit">ログイン</button>
      ${role!=='admin' ? `<button class="btn ${role==='bidder'?'btn-red':'btn-blue'} btn-block mt16" type="button" onclick="toast('新規会員登録はデモでは省略しています。ログインボタンからお試しください。')">新規会員登録</button>` : ''}
      <div class="center mt16"><a href="#/login/reset" style="text-decoration:underline;">パスワードを忘れた方</a></div>
    </form>
  </div>`;
}

function resetForm(){
  return `
  ${headerHTML()}
  <div class="content form-narrow center">
    <h1>パスワード再発行</h1>
    <label class="field mt24" style="text-align:left;"><span class="label-txt">登録メールアドレス</span><input type="email" placeholder="you@example.com"></label>
    <button class="btn btn-gray btn-block" onclick="toast('再設定メールを送信しました（デモ）'); go('#/login')">送信</button>
  </div>`;
}

function doLogin(e, role){
  e.preventDefault();
  const names = {bidder:'山田太郎', seller:'田中二郎', admin:'管理者'};
  DB.currentUser = {role, name: names[role]};
  toast('ログインしました');
  if(role==='bidder') go('#/top');
  else if(role==='seller') go('#/seller');
  else go('#/admin');
}

function renderLogout(){
  DB.currentUser = null;
  return `
  ${headerHTML()}
  <div class="content center">
    <h1 class="mt24">ログアウトしました。</h1>
    <div style="max-width:320px;margin:24px auto;display:flex;flex-direction:column;gap:12px;">
      <a class="btn btn-blue" href="#/top">TOPへ</a>
      <a class="btn btn-gray" href="#/login">ログイン画面へ戻る</a>
    </div>
  </div>`;
}

/* ================= TOP / listing ================= */
let sortState = 'default';
let filterScale = '';
let filterPriceBand = '';
let filterGrid = '';

function applyFilters(list){
  let out = list.filter(l=>l.status!=='非公開' || (DB.currentUser && DB.currentUser.role==='admin'));
  if(filterScale) out = out.filter(l=>l.scale===filterScale);
  if(filterGrid) out = out.filter(l=>l.grid===filterGrid);
  if(filterPriceBand){
    out = out.filter(l=>{
      const p = l.start;
      if(filterPriceBand==='under1000') return p<1000;
      if(filterPriceBand==='1000-4999') return p>=1000 && p<=4999;
      if(filterPriceBand==='5000-9999') return p>=5000 && p<=9999;
      if(filterPriceBand==='over10000') return p>=10000;
      return true;
    });
  }
  if(sortState==='bidcount') out = [...out].sort((a,b)=>b.bids-a.bids);
  if(sortState==='price') out = [...out].sort((a,b)=>b.current-a.current);
  if(sortState==='unit') out = [...out].sort((a,b)=>b.unitPrice-a.unitPrice);
  return out;
}

function listingCard(l){
  const days = daysLeft(l.end);
  return `
  <div class="card">
    <img src="${solarSvgDataUri()}" alt="${esc(l.pref)}の太陽光発電所（イメージ）">
    <div class="card-body">
      <div class="card-tags">
        <span class="tag">${l.scale}</span>
        <span class="tag" style="background:#444;">${l.grid}</span>
        ${l.curated?'<span class="tag curated">厳選</span>':''}
        <span class="star ${l.favorite?'on':''}" onclick="toggleFav(event,'${l.id}')">${l.favorite?'★':'☆'}</span>
      </div>
      <div class="card-title"><a href="#/detail/${l.id}">${esc(l.pref)}<br>${esc(l.town)}</a></div>
      <div class="row-between">
        <div>売電単価<b>${l.unitPrice}円</b></div>
        <div>容量<b>${l.kw.toLocaleString()}kW</b></div>
        <div>年間売電額<b>${(l.annual/10000).toFixed(0)}万円</b></div>
      </div>
      <div class="price-row">現在価格 ${fmtManShort(l.current)}</div>
      <div class="row-between"><span>入札 ${l.bids}件</span><span>${l.status==='落札'?'終了':'終了まで '+days+'日'}</span></div>
    </div>
  </div>`;
}

function renderTop(){
  const list = applyFilters(DB.listings);
  const curated = DB.listings.filter(l=>l.curated);
  return `
  ${headerHTML()}
  <div class="content">
    <div class="crumb-light" style="padding:0 0 6px;">TOP</div>
    <div class="filters">
      <select onchange="sortState=this.value;render()">
        <option value="default" ${sortState==='default'?'selected':''}>並び替え</option>
        <option value="bidcount" ${sortState==='bidcount'?'selected':''}>入札数順</option>
        <option value="price" ${sortState==='price'?'selected':''}>価格順</option>
        <option value="unit" ${sortState==='unit'?'selected':''}>売電単価順</option>
      </select>
      <select onchange="filterScale=this.value;render()">
        <option value="">規模</option>
        <option value="高圧" ${filterScale==='高圧'?'selected':''}>高圧</option>
        <option value="低圧" ${filterScale==='低圧'?'selected':''}>低圧</option>
      </select>
      <select onchange="filterPriceBand=this.value;render()">
        <option value="">入札開始価格</option>
        <option value="under1000" ${filterPriceBand==='under1000'?'selected':''}>1,000万円未満</option>
        <option value="1000-4999" ${filterPriceBand==='1000-4999'?'selected':''}>1,000万円〜4,999万円</option>
        <option value="5000-9999" ${filterPriceBand==='5000-9999'?'selected':''}>5000万円〜9,999万円</option>
        <option value="over10000" ${filterPriceBand==='over10000'?'selected':''}>1億円以上</option>
      </select>
      <select onchange="filterGrid=this.value;render()">
        <option value="">管轄電力会社</option>
        ${['北海道電力','東京電力','東北電力','中部電力','北陸電力','関西電力','中国電力','四国電力','九州電力','沖縄電力'].map(g=>`<option value="${g}" ${filterGrid===g?'selected':''}>${g}</option>`).join('')}
      </select>
    </div>

    <a href="#/curated">
    <div class="banner mt16">
      <span class="tagline">入札開始中</span>
      <h2>厳選オークション Vol.1</h2>
      <div class="dates">開催期間：2026年7月1日 - 2026年8月15日 ／ 掲載 ${curated.length}件</div>
    </div>
    </a>

    <div class="grid">
      ${list.length? list.map(listingCard).join('') : '<div class="empty-state">条件に一致する物件がありません</div>'}
    </div>
  </div>`;
}

function toggleFav(e,id){
  e.stopPropagation(); e.preventDefault();
  const l = findListing(id);
  l.favorite = !l.favorite;
  toast(l.favorite? 'お気に入りに追加しました':'お気に入りを解除しました');
  render();
}

function renderCurated(){
  const list = DB.listings.filter(l=>l.curated);
  return `
  ${headerHTML()}
  ${crumbLight('TOP &gt; 厳選オークション')}
  <div class="content">
    <div class="banner">
      <span class="tagline">入札開始中</span>
      <h2>厳選オークション Vol.1</h2>
      <div class="dates">開催期間：2026年7月1日 - 2026年8月15日</div>
    </div>
    <div class="grid">${list.map(listingCard).join('')}</div>
  </div>`;
}

function renderResults(){
  const list = DB.listings.filter(l=>l.status==='落札');
  return `
  ${headerHTML()}
  ${crumbLight('TOP &gt; 落札結果')}
  <div class="content">
    <div class="section-title">落札結果</div>
    <div class="table-wrap mt16">
    <table>
      <tr><th>商品</th><th>落札者</th><th>価格</th><th>落札価格</th><th>落札日</th></tr>
      ${list.map(l=>`<tr>
        <td><a href="#/detail/${l.id}">${esc(l.title)}</a></td>
        <td>${esc(l.winner||'-')}</td>
        <td>${fmtMan(l.start)}</td>
        <td>${fmtMan(l.current)}</td>
        <td>${l.end} 00:00</td>
      </tr>`).join('')}
      ${!list.length? '<tr><td colspan="5" class="empty-state">落札結果はまだありません</td></tr>':''}
    </table>
    </div>
  </div>`;
}

function renderHowto(){
  return `
  ${headerHTML()}
  ${titleBar('TOP &gt; 使い方','使い方')}
  <div class="content">
    <div class="section-title">入札者の使い方</div>
    <div class="mt16">
      <p><b>① 物件を検索する</b><br>ログイン後、トップページの検索メニュー「並び替え」「規模」「入札開始価格」を任意の設定に変更して物件を検索できます。</p>
      <p><b>② 物件の詳細を見る</b><br>物件のサムネイルを選択すると、詳細ページが表示されます。より詳しい物件情報を知りたいときは、出品者とメッセージをやりとりしてください。出品者への質問メッセージは、一度送信すると削除できないので、注意して書き込んでください。</p>
      <p><b>③ 入札する</b><br>「入札価格」の金額バーを選択し、入札価格を決定してください。決済手数料は発生しませんが、入札後のキャンセルは行えませんのでご注意ください。</p>
      <p><b>④ 落札後の流れ</b><br>落札結果はマイページ「落札結果」に表示されます。本サイトでの決済は行えません。メッセージ機能で落札後の請求は出品者様と個別でご相談し、任意の方法で取引を行なってください。</p>
    </div>
    <div class="section-title mt24">出品者の使い方</div>
    <div class="mt16">
      <p><b>① 物件情報を登録する</b><br>物件情報の登録は基本的にソーラーオークション事務局が行います。会員登録後、事務局から物件情報の登録メールが届きます。</p>
      <p><b>② 入札者からのメッセージに返信する</b><br>入札者から質問メッセージが送信されると、マイページ「質問一覧」画面に表示されます。入札者からの質問に応えると落札の可能性が高くなるため、積極的に返信しましょう。</p>
      <p><b>③ 落札後の流れ</b><br>入札期間が終了すると、最高価格で入札したユーザーが自動的に落札者になります。落札者とのメッセージは「取引メッセージ一覧」で確認できます。</p>
    </div>
  </div>`;
}

/* ================= DETAIL ================= */
let bidModalOpen = false;
let bidModalListing = null;
let bidModalAmount = 0;

function renderDetailRoutes(parts){
  const id = parts[1];
  const sub = parts[2];
  const l = findListing(id);
  if(!l) return `${headerHTML()}<div class="content empty-state">物件が見つかりません</div>`;
  l.viewed = true;
  if(sub === 'bids') return renderBidHistory(l);
  if(sub === 'questions') return renderQuestions(l);
  return renderDetail(l);
}

function renderDetail(l){
  return `
  ${headerHTML()}
  ${crumbLight('TOP &gt; 詳細')}
  <div class="content grid2">
    <div>
      <img class="hero-shot" src="${solarSvgDataUri()}" alt="${esc(l.title)}（イメージ）">
    </div>
    <div>
      <div class="flex-between">
        <span class="muted">No.${l.no}</span>
        <span class="star ${l.favorite?'on':''}" style="font-size:22px;" onclick="toggleFav(event,'${l.id}')">${l.favorite?'★ お気に入り':'☆ お気に入り'}</span>
      </div>
      <h2>${esc(l.title)}</h2>
      <div class="row-between" style="border-top:1px solid var(--border);border-bottom:1px solid var(--border);padding:12px 0;">
        <div>売電単価<b>${l.unitPrice}円</b></div>
        <div>容量<b>${l.kw.toLocaleString()}kW</b></div>
        <div>年間売電額(実績)<b>${(l.annual/10000).toFixed(0)}万円</b></div>
      </div>
      <p class="small muted mt8">入札期間 2026年07月01日(水) 〜 ${l.end} 00:00</p>
      <div style="background:#333;color:#fff;text-align:center;padding:15px;border-radius:8px;font-weight:700;">
        ${l.status==='落札'? '終了しました' : '終了まで ' + daysLeft(l.end) + '日'}
      </div>
      <div class="flex-between mt16">
        <div class="price-row" style="margin:0;">現在価格 ${fmtMan(l.current)}</div>
        <div class="small"><a href="#/detail/${l.id}/bids">入札件数 ${l.bids}件 履歴</a></div>
      </div>
      <div class="small mt8"><a href="#/detail/${l.id}/questions">この出品へ質問一覧へ（${l.questions.length}件）</a></div>

      ${l.status!=='落札' ? `
      <label class="field mt16"><span class="label-txt">入札価格（万円単位・10万円刻み）</span>
        <input type="number" id="bidAmount" min="${l.current+10}" step="10" value="${l.current+10}">
      </label>
      <button class="btn btn-red btn-block" onclick="openBidModal('${l.id}')">上記価格で入札する</button>
      <div class="small muted mt8">10万円単位で入札</div>
      ` : `<div class="notice mt16">この物件は ${esc(l.winner)} 様が落札しました。</div>`}

      <div class="mt24">
        <p><b>管轄：</b>${l.grid}</p>
        <p style="white-space:pre-line;">${sampleDescription()}</p>
      </div>
      <div class="mt16" style="display:flex;gap:10px;flex-wrap:wrap;">
        <button class="btn btn-outline">発電・売電シミュレーション ⬇</button>
        <button class="btn btn-outline">詳細資料ダウンロード ⬇</button>
      </div>
    </div>
  </div>
  ${bidModalOpen ? bidModalHTML(l) : ''}
  `;
}

function sampleDescription(){
  return `本文ダミー
【土地利用形態】売買：707,650円 ※土地代は販売価格に含まれておりません。
登記関連費用：別途

【O&M概要】
初年度のO&M費用は販売価格に含まれております。
◇自然災害補償
対象：火災、落雷、破裂、爆発、風災、雹災、雪災、水害、盗難、外部からの落下物・飛来、衝突等
免責：地震、津波、噴火、紛争等
◇売電補償：自然災害補値範囲内の事故により発電が停止した場合、復旧まで1日あたり3万円を上限とし補償
◇施設賠償保険：設備の管理不足が原因の事故が起きた場合のお客様の損害を補償

その他、詳細はお問い合わせください。`;
}

function openBidModal(id){
  if(!DB.currentUser || DB.currentUser.role!=='bidder'){ toast('入札にはログインが必要です'); go('#/login/bidder'); return; }
  const amount = parseFloat(document.getElementById('bidAmount').value);
  const l = findListing(id);
  if(!amount || amount <= l.current){ toast('現在価格より高い金額を入力してください'); return; }
  bidModalOpen = true; bidModalListing = id; bidModalAmount = amount;
  render();
}
function closeBidModal(){ bidModalOpen=false; render(); }
function confirmBid(){
  const l = findListing(bidModalListing);
  l.current = bidModalAmount;
  l.bids += 1;
  l.bidHistory.unshift({name:'あなた（山田太郎）', price:bidModalAmount, date:new Date().toISOString().slice(0,10)+' '+new Date().toTimeString().slice(0,5)});
  bidModalOpen=false;
  toast('入札が完了しました');
  go('#/detail/'+l.id);
}
function bidModalHTML(l){
  return `
  <div class="modal-overlay">
    <div class="modal-box">
      <h3>※ご注意</h3>
      <p class="small">入札後のキャンセルはできません。落札後のキャンセルは違約金が発生いたしますのでご了承ください。</p>
      <div class="modal-price">${fmtMan(bidModalAmount)}</div>
      <button class="btn btn-red btn-block" onclick="confirmBid()">上記価格で入札する</button>
      <button class="btn btn-block mt16" style="background:none;color:#666;" onclick="closeBidModal()">入札をやめる</button>
    </div>
  </div>`;
}

function renderBidHistory(l){
  return `
  ${headerHTML()}
  ${crumbLight('TOP &gt; 詳細 &gt; 入札履歴')}
  <div class="content">
    <div class="section-title">${esc(l.title)}</div>
    <h3>入札履歴</h3>
    <div class="table-wrap">
    <table>
      <tr><th>入札者</th><th>入札日</th></tr>
      ${l.bidHistory.length ? l.bidHistory.map(b=>`<tr><td>${esc(b.name)}</td><td>${b.date}</td></tr>`).join('') : '<tr><td colspan="2" class="empty-state">入札はまだありません</td></tr>'}
    </table>
    </div>
    <a class="btn btn-outline mt16" href="#/detail/${l.id}">← 出品ページに戻る</a>
  </div>`;
}

function renderQuestions(l){
  return `
  ${headerHTML()}
  ${crumbLight('TOP &gt; 詳細 &gt; 質問一覧')}
  <div class="content">
    <div class="flex-between">
      <div>
        <div class="muted small">No.${l.no}</div>
        <div class="section-title">${esc(l.title)}</div>
      </div>
      <a href="#/detail/${l.id}">出品ページに戻る ›</a>
    </div>
    <div style="border-top:1px solid var(--border);margin-top:20px;">
    <h3 class="mt16">出品者に質問する</h3>
    <p class="small muted">出品者への質問を入力し「質問を送信」ボタンを押してください。（300文字）</p>
    <textarea id="newQuestion" rows="4"></textarea>
    <div style="display:flex;gap:10px;margin-top:12px;">
      <button class="btn btn-blue" onclick="submitQuestion('${l.id}')">質問を送信</button>
      <button class="btn btn-outline" onclick="document.getElementById('newQuestion').value=''">キャンセル</button>
    </div>
    <p class="small" style="color:var(--danger);">質問者のみが回答を知った場合不公平になるため、送信した質問は削除できないようにします。</p>
    </div>

    <h3 class="mt24">質問一覧</h3>
    ${l.questions.length? l.questions.map((qa,i)=>`
      <div class="qa-block">
        <h4>Q 質問${l.questions.length-i}</h4>
        <p>${esc(qa.q)}</p>
        <h4 class="mt8">A 回答</h4>
        <p>${qa.a? esc(qa.a) : '<span class="muted">未回答</span>'}</p>
      </div>
    `).reverse().join('') : '<div class="empty-state">まだ質問はありません</div>'}
  </div>`;
}
function submitQuestion(id){
  const val = document.getElementById('newQuestion').value.trim();
  if(!val){ toast('質問内容を入力してください'); return; }
  const l = findListing(id);
  l.questions.push({q:val, a:null, date:new Date().toISOString().slice(0,10)});
  toast('質問を送信しました');
  go('#/detail/'+id+'/questions');
}

/* ================= BIDDER MYPAGE ================= */
function bidderSidebarItems(){
  return [
    {key:'hub', href:'#/mypage', label:'マイページ'},
    {key:'notices', href:'#/mypage/notices', label:'お知らせ'},
    {key:'history', href:'#/mypage/history', label:'閲覧履歴'},
    {key:'favorites', href:'#/mypage/favorites', label:'お気に入り'},
    {key:'bids', href:'#/mypage/bids', label:'入札一覧'},
    {key:'wins', href:'#/mypage/wins', label:'落札結果'},
    {key:'messages', href:'#/mypage/messages', label:'取引メッセージ'},
    {key:'profile', href:'#/mypage/profile', label:'登録情報'},
  ];
}
function renderBidderMypage(parts){
  if(!requireRole('bidder')) return '';
  const sub = parts[1];
  const sub2 = parts[2];
  let body;
  if(!sub) body = mypageHub();
  else if(sub==='notices') body = noticeList();
  else if(sub==='history') body = historyTable();
  else if(sub==='favorites') body = favoritesTable();
  else if(sub==='bids') body = bidsTable();
  else if(sub==='wins') body = winsTable();
  else if(sub==='messages' && sub2) body = messageThread(sub2, 'bidder');
  else if(sub==='messages') body = messagesTable('bidder');
  else if(sub==='profile' && sub2==='edit') body = profileEdit('bidder');
  else if(sub==='profile') body = profileView('bidder');
  else body = mypageHub();

  return `
  ${headerHTML()}
  ${crumbLight('入札マイページ')}
  <div class="content with-sidebar">
    ${sidebarNav(bidderSidebarItems(), sub||'hub', 'side-bidder', '入札マイページ','badge-bidder', DB.currentUser.name)}
    <div class="sidebar-content">${body}</div>
  </div>`;
}
function mypageHub(){
  const tiles = [
    ['お知らせ','#/mypage/notices'],['閲覧履歴','#/mypage/history'],['お気に入り','#/mypage/favorites'],['入札一覧','#/mypage/bids'],
    ['落札結果','#/mypage/wins'],['取引メッセージ','#/mypage/messages'],['登録情報','#/mypage/profile'],['ログアウト','#/logout'],
  ];
  return `<h2>マイページ</h2><div class="grid" style="grid-template-columns:repeat(4,1fr);">
    ${tiles.map(t=>`<a href="${t[1]}"><div class="card center" style="padding:28px 10px;font-weight:700;">${t[0]}</div></a>`).join('')}
  </div>`;
}
function noticeList(){
  return `<h2>お知らせ</h2>${DB.notices.slice().reverse().map(n=>`
    <div style="border-bottom:1px solid var(--border);padding:18px 0;">
      <div class="muted small">${n.date}</div>
      <b>${esc(n.title)}</b>
      <p class="small">${esc(n.body)}</p>
    </div>`).join('')}`;
}
function historyTable(){
  const list = DB.listings.filter(l=>l.viewed);
  return `<h2>閲覧履歴</h2><p class="small muted">物件クリックで出品中のページへ遷移</p>
  <div class="table-wrap"><table>
    <tr><th>商品</th><th>出品者</th><th>現在価格</th><th>状態</th><th>入札終了日</th></tr>
    ${list.length? list.map(l=>`<tr><td><a href="#/detail/${l.id}">${esc(l.title)}</a></td><td>ソーラーリノベーション</td><td>${fmtMan(l.current)}</td><td>${l.status==='落札'?'<span class="status-won">終了</span>':daysLeft(l.end)+'日'}</td><td>${l.end} 00:00</td></tr>`).join('') : '<tr><td colspan="5" class="empty-state">閲覧履歴はまだありません。気になる物件の詳細ページを見てみましょう。</td></tr>'}
  </table></div>`;
}
function favoritesTable(){
  const list = DB.listings.filter(l=>l.favorite);
  return `<h2>お気に入り</h2><p class="small muted">物件クリックで出品中のページへ遷移</p>
  <div class="table-wrap"><table>
    <tr><th>商品</th><th>出品者</th><th>現在価格</th><th>状態</th><th>入札終了日</th></tr>
    ${list.length? list.map(l=>`<tr><td><a href="#/detail/${l.id}">${esc(l.title)}</a></td><td>ソーラーリノベーション</td><td>${fmtMan(l.current)}</td><td>${l.status==='落札'?'<span class="status-won">終了</span>':daysLeft(l.end)+'日'}</td><td>${l.end} 00:00</td></tr>`).join('') : '<tr><td colspan="5" class="empty-state">お気に入りはまだありません。☆マークから登録できます。</td></tr>'}
  </table></div>`;
}
function bidsTable(){
  const rows=[];
  DB.listings.forEach(l=>l.bidHistory.forEach(b=>{ if(b.name.includes('あなた')) rows.push({l,b}); }));
  return `<h2>入札一覧</h2><p class="small muted">物件クリックで出品中のページへ遷移</p>
  <div class="table-wrap"><table>
    <tr><th>商品</th><th>出品者</th><th>価格</th><th>落札</th><th>入札日</th></tr>
    ${rows.length? rows.map(r=>`<tr><td><a href="#/detail/${r.l.id}">${esc(r.l.title)}</a></td><td>ソーラーリノベーション</td><td>${fmtMan(r.b.price)}</td><td>${r.l.status==='落札' && r.l.winner==='山田太郎' ? '<span class="status-won">落札</span>':'-'}</td><td>${r.b.date}</td></tr>`).join('') : '<tr><td colspan="5" class="empty-state">入札履歴はまだありません</td></tr>'}
  </table></div>`;
}
function winsTable(){
  const list = DB.listings.filter(l=>l.status==='落札' && l.winner==='山田太郎');
  return `<h2>落札結果</h2><p class="small muted">物件クリックで出品中のページへ遷移</p>
  <div class="table-wrap"><table>
    <tr><th>商品</th><th>出品者</th><th>価格</th><th>落札</th><th>落札日</th></tr>
    ${list.length? list.map(l=>`<tr><td><a href="#/detail/${l.id}">${esc(l.title)}</a></td><td>ソーラーリノベーション</td><td>${fmtMan(l.current)}</td><td><span class="status-won">落札</span></td><td>${l.end}</td></tr>`).join('') : '<tr><td colspan="5" class="empty-state">落札実績はまだありません</td></tr>'}
  </table></div>`;
}
function messagesTable(role){
  const list = DB.listings.filter(l=>l.messages.length);
  const base = role==='bidder'?'#/mypage/messages/':(role==='seller'?'#/seller/messages/':'#/admin/messages/');
  return `<h2>取引メッセージ</h2><p class="small muted">落札後のメッセージ（出品者・入札者・ソーラーリノベーション様の3者で利用）</p>
  <div class="table-wrap"><table>
    <tr><th>商品No.</th><th>商品</th><th>相手</th><th>状態</th><th>受信日</th></tr>
    ${list.length? list.map(l=>`<tr><td>No.${l.no}</td><td><a href="${base}${l.id}">${esc(l.title)}</a></td><td>${esc(l.winner||'-')}</td><td>既読</td><td>${l.messages[l.messages.length-1].date}</td></tr>`).join('') : '<tr><td colspan="5" class="empty-state">取引メッセージはまだありません</td></tr>'}
  </table></div>`;
}
function messageThread(id, role){
  const l = findListing(id);
  const base = role==='bidder'?'#/mypage/messages':(role==='seller'?'#/seller/messages':'#/admin/messages');
  return `
  <div class="flex-between"><h2>${esc(l.title)}</h2><a href="${base}">メッセージ一覧へ ›</a></div>
  <div style="max-width:700px;">
  ${l.messages.map(m=>`
    <div class="msg-bubble ${m.mine?'mine':''}">
      <div class="msg-from">${esc(m.from)} ／ ${m.date}</div>
      ${esc(m.text)}
    </div>
  `).join('')}
  </div>
  <div class="msg-input-row" style="max-width:700px;">
    <input type="text" id="msgInput" placeholder="メッセージを入力">
    <button class="btn btn-blue" onclick="sendMessage('${id}','${role}')">送信 ›</button>
  </div>`;
}
function sendMessage(id, role){
  const input = document.getElementById('msgInput');
  const val = input.value.trim();
  if(!val) return;
  const l = findListing(id);
  const label = role==='bidder' ? 'あなた（入札者）' : role==='seller' ? 'あなた（出品者）' : 'ソーラーオークション事務局';
  l.messages.push({from:label, text:val, date:new Date().toISOString().slice(0,10)+' '+new Date().toTimeString().slice(0,5), mine:true});
  toast('送信しました');
  const base = role==='bidder'?'#/mypage/messages/':(role==='seller'?'#/seller/messages/':'#/admin/messages/');
  go(base+id);
}
function profileView(role){
  const editHref = role==='bidder' ? '#/mypage/profile/edit' : '#/seller/profile/edit';
  return `<div class="flex-between"><h2>登録情報</h2></div>
  <table class="kv-table" style="max-width:600px;">
    <tr><td>メールアドレス</td><td>solar_auction@email.com</td></tr>
    <tr><td>電話番号</td><td>090-1234-5678</td></tr>
    <tr><td>氏名</td><td>${esc(DB.currentUser.name)}</td></tr>
    <tr><td>ふりがな</td><td>やまだたろう</td></tr>
    <tr><td>ニックネーム</td><td>たろう</td></tr>
    <tr><td>会社名</td><td>-</td></tr>
    <tr><td>会社URL</td><td>-</td></tr>
    <tr><td>パスワード</td><td>••••••••</td></tr>
  </table>
  <a class="btn btn-gray mt16" href="${editHref}" style="display:inline-block;">登録情報変更</a>`;
}
function profileEdit(role){
  const hub = role==='bidder' ? '#/mypage/profile' : '#/seller/profile';
  return `<h2>登録情報変更</h2>
  <div style="max-width:600px;">
  <label class="field"><span class="label-txt">メールアドレス</span><input type="email" value="solar_auction@email.com"></label>
  <label class="field"><span class="label-txt">電話番号</span><input type="tel" value="090-1234-5678"></label>
  <label class="field"><span class="label-txt">氏名</span><input type="text" value="${esc(DB.currentUser.name)}"></label>
  <label class="field"><span class="label-txt">ふりがな</span><input type="text" value="やまだたろう"></label>
  <label class="field"><span class="label-txt">ニックネーム</span><input type="text" value="たろう"></label>
  <label class="field"><span class="label-txt">会社名</span><input type="text"></label>
  <label class="field"><span class="label-txt">会社URL</span><input type="text"></label>
  <label class="field"><span class="label-txt">パスワード</span><input type="password" value="demopass"></label>
  <label class="field"><span class="label-txt">パスワード(確認)</span><input type="password" value="demopass"></label>
  <button class="btn btn-red" onclick="toast('変更を申請しました（ソーラーリノベーション様の審査後に反映）'); go('${hub}')">申請</button>
  <p class="small muted mt8">ソーラーリノベーション様の審査を経て変更する。</p>
  </div>`;
}

/* ================= SELLER ================= */
function sellerSidebarItems(){
  return [
    {key:'hub', href:'#/seller', label:'マイページ'},
    {key:'listings', href:'#/seller/listings', label:'出品一覧'},
    {key:'messages', href:'#/seller/messages', label:'取引メッセージ'},
    {key:'questions', href:'#/seller/questions', label:'質問一覧'},
    {key:'profile', href:'#/seller/profile', label:'登録情報'},
    {key:'new', href:'#/seller/new', label:'発電所新規出品'},
  ];
}
function renderSeller(parts){
  if(!requireRole('seller')) return '';
  const sub = parts[1], sub2 = parts[2];
  let body;
  if(!sub) body = sellerHub();
  else if(sub==='listings') body = sellerListings();
  else if(sub==='messages' && sub2) body = messageThread(sub2,'seller');
  else if(sub==='messages') body = messagesTable('seller');
  else if(sub==='questions' && sub2) body = sellerQuestionDetail(sub2);
  else if(sub==='questions') body = sellerQuestions();
  else if(sub==='profile' && sub2==='edit') body = profileEdit('seller');
  else if(sub==='profile') body = profileView('seller');
  else if(sub==='new') body = sellerNewListing();
  else body = sellerHub();
  return `
  ${headerHTML()}
  ${crumbLight('出品マイページ')}
  <div class="content with-sidebar">
    ${sidebarNav(sellerSidebarItems(), sub||'hub', 'side-seller', '出品マイページ','badge-seller', DB.currentUser.name)}
    <div class="sidebar-content">${body}</div>
  </div>`;
}
function sellerHub(){
  const tiles = [['出品一覧','#/seller/listings'],['取引メッセージ','#/seller/messages'],['質問一覧','#/seller/questions'],['登録情報','#/seller/profile'],['発電所新規出品','#/seller/new'],['ログアウト','#/logout']];
  return `<h2>マイページ</h2><div class="grid" style="grid-template-columns:repeat(4,1fr);">
    ${tiles.map(t=>`<a href="${t[1]}"><div class="card center" style="padding:28px 10px;font-weight:700;">${t[0]}</div></a>`).join('')}
  </div>`;
}
function sellerListings(){
  return `<h2>出品一覧</h2>
  <p class="small muted">物件クリックで出品中のページへ遷移。出品登録者は出品中の物件の確認のみができます（物件情報の変更は事務局側で行います）</p>
  <div class="table-wrap"><table>
    <tr><th>商品</th><th>最高額入札者</th><th>開始</th><th>価格</th><th>入札数</th><th>状態</th></tr>
    ${DB.listings.map(l=>`<tr>
      <td><a href="#/detail/${l.id}">${esc(l.title)}</a></td>
      <td>${l.bids? '○○○○○':'-'}</td>
      <td>2026/07/01</td>
      <td>${fmtMan(l.current)}</td>
      <td>${l.bids}</td>
      <td>${l.status==='落札'?'<span class="status-won">落札</span>':l.status}</td>
    </tr>`).join('')}
  </table></div>`;
}
function sellerQuestions(){
  const rows=[];
  DB.listings.forEach(l=>l.questions.forEach((q,i)=>rows.push({l,q,i})));
  return `<h2>質問一覧</h2>
  <div class="table-wrap"><table>
    <tr><th>商品No.</th><th>商品</th><th>状態</th><th>メッセージ受付</th></tr>
    ${rows.length? rows.map(r=>`<tr><td>No.${r.l.no}</td><td><a href="#/seller/questions/${r.l.id}-${r.i}">${esc(r.l.title)}</a></td><td>${r.q.a?'<span style="color:#3b5bdb;">済</span>':'<span style="color:var(--danger);">未読</span>'}</td><td>${r.q.date}</td></tr>`).join('') : '<tr><td colspan="4" class="empty-state">質問はまだありません</td></tr>'}
  </table></div>`;
}
function sellerQuestionDetail(key){
  const [id, idxStr] = key.split('-');
  const idx = parseInt(idxStr,10);
  const l = findListing(id);
  const q = l.questions[idx];
  return `<div class="flex-between"><h2>${esc(l.title)}</h2><a href="#/seller/questions">質問一覧へ</a></div>
  <div class="qa-block">
    <h4>質問</h4>
    <p>${esc(q.q)}</p>
    ${q.a ? `<h4 class="mt8">回答</h4><p>${esc(q.a)}</p>` : `
    <div class="answer-box">
      <textarea id="answerInput" rows="4" placeholder="回答を入力"></textarea>
      <button class="btn btn-blue mt8" onclick="answerQuestion('${id}',${idx})">回答する</button>
    </div>`}
  </div>`;
}
function answerQuestion(id, idx){
  const val = document.getElementById('answerInput').value.trim();
  if(!val){ toast('回答内容を入力してください'); return; }
  findListing(id).questions[idx].a = val;
  toast('回答しました');
  go('#/seller/questions');
}
function sellerNewListing(){
  return `<h2>発電所新規出品</h2>
  <div class="notice">物件情報の登録は基本的にソーラーオークション事務局が行います。下記ボタンを押すとメーラーが起動しますので、本文に発電所情報を記載してご送信ください（会員コードは自動記載されます）。</div>
  <a class="btn btn-red" href="mailto:info@solar-auction.example.com?subject=発電所新規出品申請&body=会員コード：0000000003%0D%0A発電所所在地：%0D%0A容量：%0D%0A売電単価：">📧 メールで申請する（メーラー起動）</a>`;
}

/* ================= ADMIN ================= */
function adminSidebarItems(){
  return [
    {key:'hub', href:'#/admin', label:'マイページ'},
    {key:'newlisting', href:'#/admin/newlisting', label:'発電所新規出品'},
    {key:'newmember', href:'#/admin/newmember', label:'新規会員登録'},
    {key:'bids', href:'#/admin/bids', label:'入札一覧'},
    {key:'wins', href:'#/admin/wins', label:'落札一覧'},
    {key:'listings', href:'#/admin/listings', label:'出品一覧'},
    {key:'members', href:'#/admin/members', label:'会員一覧'},
    {key:'messages', href:'#/admin/messages', label:'取引メッセージ'},
    {key:'notices', href:'#/admin/notices', label:'お知らせ一覧'},
    {key:'dealsim', href:'#/admin/dealsim', label:'仕入収支シミュレーション'},
  ];
}
function renderAdmin(parts){
  if(!requireRole('admin')) return '';
  const sub = parts[1], sub2 = parts[2], sub3 = parts[3];
  let body;
  if(!sub) body = adminHub();
  else if(sub==='newlisting') body = adminNewListingForm();
  else if(sub==='newmember') body = adminNewMemberForm();
  else if(sub==='bids') body = adminBids();
  else if(sub==='wins') body = adminWins();
  else if(sub==='listings' && sub2 && sub3==='edit') body = adminListingEdit(sub2);
  else if(sub==='listings') body = adminListings();
  else if(sub==='members' && sub2 && sub3==='edit') body = adminMemberEdit(sub2);
  else if(sub==='members' && sub2) body = adminMemberDetail(sub2);
  else if(sub==='members') body = adminMembers();
  else if(sub==='messages' && sub2) body = messageThread(sub2, 'admin');
  else if(sub==='messages') body = messagesTable('admin');
  else if(sub==='notices' && sub2) body = adminNoticeEdit(sub2);
  else if(sub==='notices') body = adminNotices();
  else if(sub==='dealsim') body = adminDealSim();
  else body = adminHub();
  return `
  ${headerHTML()}
  ${crumbLight('管理ページ')}
  <div class="content with-sidebar">
    ${sidebarNav(adminSidebarItems(), sub||'hub', 'side-admin', '管理ページ','badge-admin', '物件管理')}
    <div class="sidebar-content">${body}</div>
  </div>`;
}
function adminHub(){
  const tiles = [['発電所新規出品','#/admin/newlisting'],['新規会員登録','#/admin/newmember'],['入札一覧','#/admin/bids'],['落札一覧','#/admin/wins'],['出品一覧','#/admin/listings'],['会員一覧','#/admin/members'],['取引メッセージ','#/admin/messages'],['お知らせ','#/admin/notices'],['仕入収支シミュレーション','#/admin/dealsim']];
  return `<h2>マイページ</h2><div class="grid" style="grid-template-columns:repeat(4,1fr);">
    ${tiles.map(t=>`<a href="${t[1]}"><div class="card center" style="padding:28px 10px;font-weight:700;">${t[0]}</div></a>`).join('')}
  </div>`;
}
function gridOptions(sel){
  return ['北海道電力','東京電力','東北電力','中部電力','北陸電力','関西電力','中国電力','四国電力','九州電力','沖縄電力']
    .map(g=>`<option value="${g}" ${g===sel?'selected':''}>${g}</option>`).join('');
}
function listingFormFields(l){
  return `
  <label class="field"><span class="label-txt">出品番号</span><input id="f_no" type="text" value="${l?l.no:'No.'+Date.now().toString().slice(-9)}" disabled></label>
  <label class="field"><span class="label-txt">商品名</span><input id="f_title" type="text" value="${l?esc(l.title):''}"></label>
  <div class="kv-form-row">
    <label class="field"><span class="label-txt">都道府県・市区町村</span><input id="f_pref" type="text" value="${l?esc(l.pref):''}"></label>
    <label class="field"><span class="label-txt">町名</span><input id="f_town" type="text" value="${l?esc(l.town):''}"></label>
  </div>
  <div class="kv-form-row">
    <label class="field"><span class="label-txt">出品形態</span>
      <select id="f_scale"><option value="低圧" ${l&&l.scale==='低圧'?'selected':''}>低圧</option><option value="高圧" ${l&&l.scale==='高圧'?'selected':''}>高圧</option></select>
    </label>
    <label class="field"><span class="label-txt">管轄電力会社</span><select id="f_grid">${gridOptions(l?l.grid:'東京電力')}</select></label>
  </div>
  <div class="kv-form-row">
    <label class="field"><span class="label-txt">売電単価（円）</span><input id="f_unit" type="number" value="${l?l.unitPrice:14}"></label>
    <label class="field"><span class="label-txt">容量（kW）</span><input id="f_kw" type="number" value="${l?l.kw:100}"></label>
  </div>
  <label class="field"><span class="label-txt">年間売電額（円）</span><input id="f_annual" type="number" value="${l?l.annual:1000000}"></label>
  <label class="field"><span class="label-txt">最低入札価格（万円）</span><input id="f_start" type="number" value="${l?l.start:500}"></label>
  <label class="field"><span class="label-txt">入札終了日</span><input id="f_end" type="date" value="${l?l.end:'2026-09-30'}"></label>
  <label class="field"><span class="label-txt">会員コード（出品者）</span><input id="f_member" type="text" value="0000000003"></label>
  `;
}
function adminNewListingForm(){
  return `<h2>発電所新規出品</h2>
  ${listingFormFields(null)}
  <div style="display:flex;gap:10px;">
    <button class="btn btn-gray" onclick="go('#/admin')">戻る</button>
    <button class="btn btn-blue" onclick="toast('一時保存しました')">一時保存</button>
    <button class="btn btn-red" onclick="submitNewListing()">保存</button>
  </div>`;
}
function submitNewListing(){
  const id = 'L' + (DB.listings.length+1) + '_' + Date.now().toString().slice(-4);
  const l = mkListing({
    id, title: document.getElementById('f_title').value || '新規出品物件',
    pref: document.getElementById('f_pref').value || '未設定',
    town: document.getElementById('f_town').value || '',
    kw: parseFloat(document.getElementById('f_kw').value)||100,
    unitPrice: parseFloat(document.getElementById('f_unit').value)||14,
    annual: parseFloat(document.getElementById('f_annual').value)||1000000,
    grid: document.getElementById('f_grid').value,
    scale: document.getElementById('f_scale').value,
    start: parseFloat(document.getElementById('f_start').value)||500,
    current: parseFloat(document.getElementById('f_start').value)||500,
    bids:0, curated:false, status:'出品中',
    end: document.getElementById('f_end').value || '2026-09-30',
  });
  DB.listings.push(l);
  toast('新規出品を保存しました');
  go('#/admin/listings');
}

/* =========================================================
   仕入収支シミュレーション（管理者向け・社内検討ツール）
   ---------------------------------------------------------
   ご提供いただいた「太陽光発電所評価計算シート」（シニアローン／
   メザニン／エクイティ出資による仕入れスキームの検討資料）に基づき、
   出資構成・年間返済額・エクイティ配当・各種利回りを試算します。
   出品ページやカンタン査定ページとは別の、社内の仕入判断専用ツール
   という位置付けです（本サイトの入札者・出品者には非公開）。

   検証済みの計算式（資料内のサンプル数値と一致）：
     Ⓐシニアローン = 売買代金 × LTV
     Ⓑメザニン　　 = 売買代金 × (1-LTV) / 2
     ©エクイティ　 = 売買代金 × (1-LTV) / 2
     ①銀行返済(年) = Ⓐ × r ÷ (1-(1+r)^-n)   ※元利均等返済
     ②メザニン利息 = Ⓑ × メザニン金利
     ③エクイティ配当 = EBITDA − ① − ②
     各利回り = 各金額 ÷ 売買代金（または出資額）× 100

   「投資回収率」は資料内の両面パネル上振れ調整など一部再現できて
   いない箇所があるため、本ツールでは簡易的に
     投資回収率 = EBITDA(実績) × 売電期間 ÷ 売買代金 × 100
   として近似表示しています（社内の正式資料とは数値が異なる場合が
   あります）。
   ========================================================= */
function dealSimCalc(input){
  const { price, ltv, bankRate, loanYears, mezzRate, ebitdaNedo, ebitdaActual, sellYears } = input;
  const loanA = price * ltv;
  const mezzB = price * (1 - ltv) / 2;
  const equityC = price * (1 - ltv) / 2;

  const r = bankRate;
  const n = loanYears;
  const annuityFactor = n > 0 ? (1 - Math.pow(1 + r, -n)) / r : 0;
  const loanPayment = annuityFactor > 0 ? loanA / annuityFactor : 0; // ①元利均等返済(年間)
  const mezzInterest = mezzB * mezzRate; // ②

  const equityDistNedo = ebitdaNedo - loanPayment - mezzInterest; // ③(NEDOベース)
  const equityDistActual = ebitdaActual - loanPayment - mezzInterest; // ③(実績ベース)

  const yieldOf = (v, base) => base > 0 ? (v / base * 100) : 0;

  return {
    loanA, mezzB, equityC,
    loanPayment, mezzInterest,
    equityDistNedo, equityDistActual,
    equityYieldNedo: yieldOf(equityDistNedo, equityC),
    equityYieldActual: yieldOf(equityDistActual, equityC),
    ebitdaYieldNedo: yieldOf(ebitdaNedo, price),
    ebitdaYieldActual: yieldOf(ebitdaActual, price),
    paybackRatio: yieldOf(ebitdaActual * sellYears, price),
  };
}

function adminDealSim(){
  return `
  <h2>仕入収支シミュレーション <span class="small muted">（社内検討用・試作）</span></h2>
  <p class="small muted mb16">
    シニアローン／メザニン／エクイティ出資を組み合わせた仕入れ案件の収支構造を試算します。
    入札者・出品者には公開されません。
  </p>
  <div class="kv-form-row">
    <label class="field"><span class="label-txt">案件名</span><input id="ds_name" type="text" value="千葉県山武市 56.1kW"></label>
    <label class="field"><span class="label-txt">売買代金（仕入設備金額合計・万円）</span><input id="ds_price" type="number" value="2582"></label>
  </div>
  <div class="kv-form-row">
    <label class="field"><span class="label-txt">LTV（シニアローン比率・%）</span><input id="ds_ltv" type="number" value="80"></label>
    <label class="field"><span class="label-txt">銀行金利（%）</span><input id="ds_bankrate" type="number" step="0.1" value="2.5"></label>
  </div>
  <div class="kv-form-row">
    <label class="field"><span class="label-txt">返済期間（年）</span><input id="ds_loanyears" type="number" value="14"></label>
    <label class="field"><span class="label-txt">メザニン金利（%）</span><input id="ds_mezzrate" type="number" step="0.1" value="10"></label>
  </div>
  <div class="kv-form-row">
    <label class="field"><span class="label-txt">EBITDA（NEDOベース・年間万円）</span><input id="ds_ebitda_nedo" type="number" value="215"></label>
    <label class="field"><span class="label-txt">EBITDA（実績ベース・年間万円）</span><input id="ds_ebitda_actual" type="number" value="278"></label>
  </div>
  <label class="field" style="max-width:260px;"><span class="label-txt">売電期間（投資回収率の目安算出用・年）</span><input id="ds_sellyears" type="number" value="17"></label>

  <div style="display:flex;gap:10px;margin:18px 0;">
    <button class="btn btn-gray" onclick="go('#/admin')">戻る</button>
    <button class="btn btn-red" onclick="runDealSim()">試算する</button>
  </div>

  <div id="dealSimResult"></div>
  `;
}

function runDealSim(){
  const input = {
    price: parseFloat(document.getElementById('ds_price').value) || 0,
    ltv: (parseFloat(document.getElementById('ds_ltv').value) || 0) / 100,
    bankRate: (parseFloat(document.getElementById('ds_bankrate').value) || 0) / 100,
    loanYears: parseFloat(document.getElementById('ds_loanyears').value) || 0,
    mezzRate: (parseFloat(document.getElementById('ds_mezzrate').value) || 0) / 100,
    ebitdaNedo: parseFloat(document.getElementById('ds_ebitda_nedo').value) || 0,
    ebitdaActual: parseFloat(document.getElementById('ds_ebitda_actual').value) || 0,
    sellYears: parseFloat(document.getElementById('ds_sellyears').value) || 0,
  };
  const name = document.getElementById('ds_name').value || '';
  const r = dealSimCalc(input);
  const fmt = (n) => Math.round(n).toLocaleString('ja-JP') + '万円';
  const pct = (n) => n.toFixed(1) + '%';

  document.getElementById('dealSimResult').innerHTML = `
  <div class="notice">${esc(name)} の試算結果（売買代金 ${fmt(input.price)}）</div>
  <table class="kv-table">
    <tr><td>Ⓐ シニアローン（LTV ${(input.ltv*100).toFixed(0)}%）</td><td>${fmt(r.loanA)}</td></tr>
    <tr><td>Ⓑ メザニン</td><td>${fmt(r.mezzB)}</td></tr>
    <tr><td>© エクイティ（出資額）</td><td>${fmt(r.equityC)}</td></tr>
    <tr><td>① 銀行返済額（年間・元利均等）</td><td>${fmt(r.loanPayment)}</td></tr>
    <tr><td>② メザニン利息返済額（年間）</td><td>${fmt(r.mezzInterest)}</td></tr>
    <tr><td>③ エクイティ配当（NEDOベース）</td><td>${fmt(r.equityDistNedo)} <span class="small muted">（利回り ${pct(r.equityYieldNedo)}）</span></td></tr>
    <tr><td>③ エクイティ配当（実績ベース）</td><td>${fmt(r.equityDistActual)} <span class="small muted">（利回り ${pct(r.equityYieldActual)}）</span></td></tr>
    <tr><td>EBITDA利回り（NEDO／実績、対売買代金）</td><td>${pct(r.ebitdaYieldNedo)} ／ ${pct(r.ebitdaYieldActual)}</td></tr>
    <tr><td>投資回収率の目安（実績EBITDA×売電期間 ÷ 売買代金）</td><td>${pct(r.paybackRatio)}</td></tr>
  </table>
  <p class="small muted">
    ※ 元の社内資料にある「両面パネル上振れ調整」等、一部再現できていない計算要素があります。
    正式な意思決定の際は、事務局にて元のExcelシートをご確認ください。
  </p>
  `;
}

function adminNewMemberForm(){
  return `<h2>新規会員登録</h2>
  <label class="field"><span class="label-txt">会員コード</span><input id="m_code" type="text" value="${'00000000'+(DB.members.length+1)}"></label>
  <div class="kv-form-row">
    <label class="field"><span class="label-txt small">会員区分</span>
      <select id="m_type"><option value="入札">入札者</option><option value="出品">出品者</option></select>
    </label>
    <label class="field"><span class="label-txt">メールアドレス</span><input id="m_email" type="email" value="new_member@example.com"></label>
  </div>
  <label class="field"><span class="label-txt">電話番号</span><input id="m_phone" type="tel" value="090-0000-0000"></label>
  <label class="field"><span class="label-txt">氏名 / 会社名</span><input id="m_name" type="text" value="新規会員"></label>
  <div style="display:flex;gap:10px;">
    <button class="btn btn-gray" onclick="go('#/admin')">戻る</button>
    <button class="btn btn-red" onclick="submitNewMember()">登録</button>
  </div>`;
}
function submitNewMember(){
  DB.members.push({
    code: document.getElementById('m_code').value,
    name: document.getElementById('m_name').value,
    email: document.getElementById('m_email').value,
    phone: document.getElementById('m_phone').value,
    type: document.getElementById('m_type').value,
    registered: new Date().toISOString().slice(0,10),
  });
  toast('会員を登録しました');
  go('#/admin/members');
}
function adminBids(){
  return `<h2>入札一覧</h2>
  <div class="table-wrap"><table>
    <tr><th>商品</th><th>最高額入札者</th><th>開始</th><th>価格</th><th>入札数</th><th>状態</th></tr>
    ${DB.listings.map(l=>`<tr><td><a href="#/detail/${l.id}">${esc(l.title)}</a></td><td>${l.bids?'○○○○○':'-'}</td><td>2026/07/01</td><td>${fmtMan(l.current)}</td><td>${l.bids}</td><td>${l.status}</td></tr>`).join('')}
  </table></div>`;
}
function adminWins(){
  const list = DB.listings.filter(l=>l.status==='落札');
  return `<h2>落札一覧</h2>
  <div class="table-wrap"><table>
    <tr><th>商品</th><th>落札者</th><th>落札価格</th><th>状態</th></tr>
    ${list.length? list.map(l=>`<tr><td><a href="#/detail/${l.id}">${esc(l.title)}</a></td><td>${esc(l.winner)}</td><td>${fmtMan(l.current)}</td><td><span class="status-won">終了</span></td></tr>`).join(''):'<tr><td colspan="4" class="empty-state">落札実績はまだありません</td></tr>'}
  </table></div>`;
}
function adminListings(){
  return `<h2>出品一覧</h2>
  <p class="small muted">物件名クリックで詳細ページ、編集クリックで編集ページへ遷移</p>
  <div class="table-wrap"><table>
    <tr><th>商品</th><th>出品者</th><th>価格</th><th>入札日</th><th></th></tr>
    ${DB.listings.map(l=>`<tr><td><a href="#/detail/${l.id}">${esc(l.title)}</a></td><td>ソーラーリノベーション</td><td>${fmtMan(l.current)}</td><td>2026/07/01</td><td><a class="btn btn-red btn-sm" href="#/admin/listings/${l.id}/edit">編集</a></td></tr>`).join('')}
  </table></div>`;
}
function adminListingEdit(id){
  const l = findListing(id);
  return `<h2>${esc(l.title)}</h2>
  ${listingFormFields(l)}
  <div style="display:flex;gap:10px;">
    <button class="btn btn-gray" onclick="go('#/admin/listings')">戻る</button>
    <button class="btn btn-red" onclick="saveListingEdit('${id}')">保存</button>
  </div>`;
}
function saveListingEdit(id){
  const l = findListing(id);
  l.title = document.getElementById('f_title').value;
  l.pref = document.getElementById('f_pref').value;
  l.town = document.getElementById('f_town').value;
  l.kw = parseFloat(document.getElementById('f_kw').value)||l.kw;
  l.unitPrice = parseFloat(document.getElementById('f_unit').value)||l.unitPrice;
  l.annual = parseFloat(document.getElementById('f_annual').value)||l.annual;
  l.grid = document.getElementById('f_grid').value;
  l.scale = document.getElementById('f_scale').value;
  l.start = parseFloat(document.getElementById('f_start').value)||l.start;
  l.end = document.getElementById('f_end').value || l.end;
  toast('保存しました');
  go('#/admin/listings');
}
function adminMembers(){
  return `<div class="flex-between"><h2>会員一覧</h2><input type="text" placeholder="会員コード検索" style="max-width:220px;"></div>
  <div class="table-wrap"><table>
    <tr><th>会員コード</th><th>会員名</th><th>会員区分</th><th>登録日</th></tr>
    ${DB.members.map(m=>`<tr><td>${m.code}</td><td><a href="#/admin/members/${m.code}">${esc(m.name)}</a></td><td>${m.type}</td><td>${m.registered}</td></tr>`).join('')}
  </table></div>`;
}
function adminMemberDetail(code){
  const m = DB.members.find(x=>x.code===code);
  const related = DB.listings.filter(()=>true).slice(0,3);
  return `<div class="flex-between"><h2>${esc(m.name)}</h2><a class="btn btn-gray btn-sm" href="#/admin/members/${code}/edit">会員情報編集</a></div>
  <table class="kv-table" style="max-width:600px;">
    <tr><td>会員コード</td><td>${m.code}</td></tr>
    <tr><td>会員区分</td><td>${m.type==='出品'?'出品者':'入札者'}</td></tr>
    <tr><td>メールアドレス</td><td>${esc(m.email)}</td></tr>
    <tr><td>電話番号</td><td>${esc(m.phone)}</td></tr>
  </table>
  <h3 class="mt24">${m.type==='出品'?'出品物件一覧':'入札物件一覧'}</h3>
  <div class="table-wrap"><table>
    <tr><th>商品</th><th>価格</th><th>落札</th><th>入札日</th></tr>
    ${related.map(l=>`<tr><td><a href="#/detail/${l.id}">${esc(l.title)}</a></td><td>${fmtMan(l.current)}</td><td>${l.status==='落札'?'<span class="status-won">落札</span>':'-'}</td><td>2026/07/01</td></tr>`).join('')}
  </table></div>`;
}
function adminMemberEdit(code){
  const m = DB.members.find(x=>x.code===code);
  return `<h2>${esc(m.name)}</h2>
  <label class="field"><span class="label-txt">会員コード <span style="color:var(--danger);">（変更不可）</span></span><input type="text" value="${m.code}" disabled></label>
  <label class="field"><span class="label-txt">会員区分 <span style="color:var(--danger);">（変更不可、変更する場合は新たに新規登録）</span></span><input type="text" value="${m.type==='出品'?'出品者':'入札者'}" disabled></label>
  <label class="field"><span class="label-txt">メールアドレス</span><input id="e_email" type="email" value="${esc(m.email)}"></label>
  <label class="field"><span class="label-txt">電話番号</span><input id="e_phone" type="tel" value="${esc(m.phone)}"></label>
  <label class="field"><span class="label-txt">氏名/会社名</span><input id="e_name" type="text" value="${esc(m.name)}"></label>
  <div style="display:flex;gap:10px;">
    <button class="btn btn-gray" onclick="go('#/admin/members/${code}')">戻る</button>
    <button class="btn btn-red" onclick="saveMemberEdit('${code}')">登録</button>
  </div>`;
}
function saveMemberEdit(code){
  const m = DB.members.find(x=>x.code===code);
  m.email = document.getElementById('e_email').value;
  m.phone = document.getElementById('e_phone').value;
  m.name = document.getElementById('e_name').value;
  toast('会員情報を更新しました');
  go('#/admin/members/'+code);
}
function adminNotices(){
  return `<h2>お知らせ</h2>
  ${DB.notices.slice().reverse().map(n=>`
    <div style="border-bottom:1px solid var(--border);padding:18px 0;">
      <div class="flex-between">
        <div><span class="muted small">${n.date}</span> <b>${esc(n.title)}</b></div>
        <a class="btn btn-outline btn-sm" href="#/admin/notices/${n.id}">編集</a>
      </div>
      <p class="small">${esc(n.body)}</p>
    </div>`).join('')}
  `;
}
function adminNoticeEdit(id){
  const n = DB.notices.find(x=>x.id===id);
  return `<h2>${n.date}</h2>
  <label class="field"><span class="label-txt">件名</span><input id="n_title" type="text" value="${esc(n.title)}"></label>
  <label class="field"><span class="label-txt">本文</span><textarea id="n_body" rows="6">${esc(n.body)}</textarea></label>
  <div style="display:flex;gap:10px;">
    <button class="btn btn-gray" onclick="go('#/admin/notices')">戻る</button>
    <button class="btn btn-blue" onclick="saveNotice('${id}')">保存</button>
    <button class="btn btn-red" onclick="deleteNotice('${id}')">削除</button>
  </div>`;
}
function saveNotice(id){
  const n = DB.notices.find(x=>x.id===id);
  n.title = document.getElementById('n_title').value;
  n.body = document.getElementById('n_body').value;
  toast('保存しました');
  go('#/admin/notices');
}
function deleteNotice(id){
  DB.notices = DB.notices.filter(x=>x.id!==id);
  toast('削除しました');
  go('#/admin/notices');
}

/* ================= STATIC PAGES ================= */
function renderFaq(){
  return `${headerHTML()}${titleBar('TOP &gt; よくある質問','よくある質問')}
  <div class="content">
    ${DB.faq.map(g=>`
      <div class="faq-group mt24">
        <h2>${g.group}</h2>
        ${g.items.map(it=>`<div class="faq-item"><div class="q">▼ ${esc(it.q)}</div><div class="a">${esc(it.a)}</div></div>`).join('')}
      </div>
    `).join('')}
  </div>`;
}
function renderCompany(){
  return `${headerHTML()}${titleBar('TOP &gt; 会社情報','会社情報')}
  <div class="content">
    <h2 class="center">会社概要</h2>
    <table class="kv-table" style="max-width:800px;margin:0 auto;">
      <tr><td>会社名</td><td>ソーラー・リノベーション株式会社</td></tr>
      <tr><td>所在地</td><td>〒102-0073　東京都千代田区九段北1丁目13番1号九段中坂ビル3階</td></tr>
      <tr><td>電話番号</td><td>03-6869-7239</td></tr>
      <tr><td>FAX番号</td><td>03-6869-5786</td></tr>
      <tr><td>設立</td><td>2016年1月18日</td></tr>
      <tr><td>資本金</td><td>1,000万円</td></tr>
      <tr><td>代表取締役</td><td>塩沢眞得</td></tr>
      <tr><td>取締役</td><td>小木曽智彦</td></tr>
    </table>
  </div>`;
}
function renderContact(){
  return `${headerHTML()}
  <div class="content form-narrow center">
    <h1>お問い合わせ</h1>
    <form class="mt24" style="text-align:left;" onsubmit="event.preventDefault(); toast('お問い合わせを送信しました'); go('#/top');">
      <label class="field"><span class="label-txt">メールアドレス（自動入力）</span><input type="email" value="${DB.currentUser?DB.currentUser.name+'@example.com':'guest@example.com'}" disabled></label>
      <label class="field"><span class="label-txt">電話番号</span><input type="tel"></label>
      <label class="field"><span class="label-txt">氏名</span><input type="text"></label>
      <label class="field"><span class="label-txt">お問い合わせ内容</span><textarea rows="5"></textarea></label>
      <label class="field small"><input type="checkbox" style="width:auto;display:inline-block;" required> <a href="#/privacy" style="text-decoration:underline;">プライバシーポリシー</a>に同意する</label>
      <button class="btn btn-gray btn-block" type="submit">送信</button>
    </form>
  </div>`;
}
function renderPrivacy(){
  return `${headerHTML()}${titleBar('TOP &gt; プライバシーポリシー','プライバシーポリシー')}
  <div class="content">
    <p>ソーラー・リノベーション株式会社（以下「当社」といいます）は、当社の提供するサービス（以下「本サービス」といいます）における、ユーザーについての個人情報を含む利用者情報の取扱いについて、このプライバシーポリシー（以下「本ポリシー」といいます）を定めます。</p>
    <p><b>1. 法令等の遵守</b><br>当社は、個人情報の保護に関する法律並びに関係法令及び関係ガイドライン等を遵守します。</p>
    <p><b>2. 収集する利用者情報及び収集方法</b><br>当社はユーザーが利用登録をする際、氏名・生年月日・住所・電話番号・メールアドレスなど個人を特定できる情報を取得させていただきます。</p>
    <p><b>3. 個人情報の利用目的</b><br>取得した閲覧・購買履歴等の情報を分析し、ユーザー別に適した商品・サービスをお知らせするために利用します。</p>
    <p><b>4. Cookieについて</b><br>当社サイトでは、お客様のご利用状況を分析するため、Cookieを利用して一定の情報収集をしております。</p>
    <p><b>5. 個人データの第三者提供について</b><br>当社は法令及びガイドラインに別段の定めがある場合を除き、同意を得ないで第三者に個人情報を提供することは致しません。</p>
    <p class="mt16">会社名：ソーラー・リノベーション株式会社<br>所在地：〒102-0073　東京都千代田区九段北1丁目13番1号九段中坂ビル3階<br>電話番号：03-6869-7239</p>
  </div>`;
}
function renderTerms(){
  return `${headerHTML()}${titleBar('TOP &gt; 利用規約','利用規約')}
  <div class="content">
    <p>ソーラー・リノベーション株式会社（以下、「当社」といいます。）は、本ウェブサイト上で提供するサービス（以下、「本サービス」といいます。）における、ユーザーの個人情報の取扱いについて、以下のとおり利用規約（以下、「本規約」といいます。）を定めます。</p>
    <p><b>第1条（個人情報）</b><br>「個人情報」とは、個人情報保護法にいう「個人情報」を指すものとし、氏名、生年月日、住所、電話番号、連絡先その他の記述等により特定の個人を識別できる情報を指します。</p>
    <p><b>第2条（本サービスの提供・利用）</b><br>入札はキャンセルできません。落札後のキャンセルには違約金が発生いたしますのでご注意ください。本サイトでの決済は行えません。落札後の請求は出品者と個別にご相談し、任意の方法で取引を行ってください。</p>
    <p><b>第3条（禁止事項）</b><br>ユーザーは本サービスの利用にあたり、法令または公序良俗に反する行為、サイト外での不当な取引の勧誘等を行ってはなりません。</p>
    <p class="mt16">以上</p>
  </div>`;
}
