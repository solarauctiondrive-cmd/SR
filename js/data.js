/* =========================================================
   ソーラーオークション -- データ層 (モックデータ / インメモリ)
   本番稼働時はここを API 呼び出し（fetch）に置き換えてください。
   ========================================================= */

const DB = {
  currentUser: null, // {role:'bidder'|'seller'|'admin', name}
  listings: [
    mkListing({id:'L1', title:'群馬県前橋市粕川町_太陽光_14円', pref:'群馬県前橋市', town:'粕川町', kw:250, unitPrice:14, annual:8500000, grid:'東京電力', scale:'低圧', start:1200, current:1550, bids:12, curated:true, status:'出品中', end:'2026-08-20'}),
    mkListing({id:'L2', title:'栃木県那須塩原市_太陽光_18円', pref:'栃木県那須塩原市', town:'東片区町', kw:480, unitPrice:18, annual:15200000, grid:'東北電力', scale:'高圧', start:2200, current:2650, bids:8, curated:true, status:'出品中', end:'2026-08-25'}),
    mkListing({id:'L3', title:'福島県いわき市_太陽光_21円', pref:'福島県いわき市', town:'四倉町', kw:620, unitPrice:21, annual:21800000, grid:'東北電力', scale:'高圧', start:3400, current:3400, bids:0, curated:false, status:'出品中', end:'2026-09-01'}),
    mkListing({id:'L4', title:'茨城県筑西市_太陽光_12円', pref:'茨城県筑西市', town:'関城町', kw:180, unitPrice:12, annual:6300000, grid:'東京電力', scale:'低圧', start:800, current:980, bids:5, curated:false, status:'出品中', end:'2026-07-30'}),
    mkListing({id:'L5', title:'岡山県津山市_太陽光_16円', pref:'岡山県津山市', town:'加茂町', kw:350, unitPrice:16, annual:11000000, grid:'中国電力', scale:'高圧', start:1500, current:1800, bids:3, curated:false, status:'出品中', end:'2026-08-10'}),
    mkListing({id:'L6', title:'群馬県高崎市_太陽光_10円', pref:'群馬県高崎市', town:'箕郷町', kw:150, unitPrice:10, annual:5100000, grid:'東京電力', scale:'低圧', start:900, current:1150, bids:9, curated:false, status:'落札', end:'2026-06-01', winner:'山田太郎'}),
    mkListing({id:'L7', title:'長野県松本市_太陽光_20円', pref:'長野県松本市', town:'波田', kw:700, unitPrice:20, annual:24500000, grid:'中部電力', scale:'高圧', start:2600, current:3050, bids:14, curated:false, status:'落札', end:'2026-05-15', winner:'株式会社グリーンパワー'}),
    mkListing({id:'L8', title:'静岡県浜松市_太陽光_15円', pref:'静岡県浜松市', town:'天竜区', kw:300, unitPrice:15, annual:9800000, grid:'中部電力', scale:'低圧', start:1000, current:1000, bids:0, curated:false, status:'非公開', end:'2026-09-10'}),
  ],
  members: [
    {code:'0000000001', name:'山田太郎', email:'yamada@example.com', phone:'090-1111-2222', type:'入札', registered:'2025-11-02'},
    {code:'0000000002', name:'株式会社グリーンパワー', email:'green@example.com', phone:'03-1111-2222', type:'入札', registered:'2025-11-10'},
    {code:'0000000003', name:'田中二郎', email:'tanaka@example.com', phone:'090-3333-4444', type:'出品', registered:'2025-10-20'},
    {code:'0000000004', name:'鈴木一郎', email:'suzuki@example.com', phone:'090-5555-6666', type:'入札', registered:'2025-12-01'},
    {code:'0000000005', name:'株式会社ソーラーパートナーズ', email:'partners@example.com', phone:'03-9999-8888', type:'出品', registered:'2025-09-15'},
  ],
  notices: [
    {id:'N1', date:'2026-06-01', title:'厳選オークション Vol.1 開始のお知らせ', body:'厳選された優良発電所のみを集めた「厳選オークション」を開始しました。ぜひご覧ください。'},
    {id:'N2', date:'2026-06-15', title:'新着物件を多数追加しました', body:'低圧・高圧あわせて10件の新規物件を追加しました。マイページの「お気に入り」機能もぜひご活用ください。'},
    {id:'N3', date:'2026-06-20', title:'メンテナンスのお知らせ', body:'6月25日 2:00-4:00の間、システムメンテナンスのためサイトが一時利用できません。'},
  ],
  faq: [
    {group:'出品について', items:[
      {q:'低圧でも出品できますか？',a:'問題ありません。低圧、高圧、特高の全カテゴリーで出品を受け付けています。まずは事務局までお気軽にお問合せください。'},
      {q:'現金化は急がず、なるべく高く買い取ってもらいたいのですが、出品できますか？',a:'問題ありません。長期的な目線での売却をご検討の方でも、出品を受け付けております。まずは事務局までお気軽にお問合せください。'},
      {q:'売却先が見つからなかった場合はどうなりますか？',a:'そのまま出品を継続いただくか、条件の見直しについて事務局までご相談ください。'},
      {q:'審査は何を基準にしていますか？',a:'弊社独自の基準により、公平に実施しています。太陽光発電設備のメンテナンス事業をはじめ、太陽光発電に関する幅広い事業を展開しております。審査はそのノウハウをベースに、発電容量や年数、設備状況などのデータを独自のメソッドで分析しております。詳しい内容は非公開ですが、厳正な審査をお約束いたします。'},
    ]},
    {group:'出品中の操作について', items:[
      {q:'出品物件の情報を更新したり、資料データを追加したい場合はどうすればよいですか？',a:'事務局にご連絡ください。大変お手数ですが、編集したい内容をメールに記載もしくは添付していただき、事務局までご連絡ください。'},
      {q:'質問メッセージで個人情報を開示するよう求められている場合、どうすれば良いですか？',a:'基本的には個人情報を公開しないでください。質問メッセージはメッセージをやりとりしている会員以外に公開されます。落札後は落札者・出品者間で取引メッセージをやりとりできるので、プライバシーに関わる情報は取引メッセージでのやりとりをおすすめします。'},
      {q:'物件の出品を取り消したいです。',a:'事務局までご連絡ください。出品者様が直接掲載を取り下げる機能は搭載されていません。事務局までご連絡いただければ、速やかに出品を取り下げます。'},
    ]},
    {group:'マイページについて', items:[
      {q:'入札する物件を管理したい。',a:'「お気に入り」機能や「入札一覧」ページをご活用ください。物件詳細ページ右上の「お気に入り」ボタンを押すと、マイページの「お気に入り」リストに追加されます。'},
      {q:'入札もしくは入札を検討していた物件が表示されない。',a:'出品者がキャンセルした恐れがあります。出品者が入札をキャンセルした場合、予告なく物件が非表示になる恐れがあります。ご了承ください。'},
    ]},
    {group:'入札について', items:[
      {q:'物件についてさらに詳しい情報を知りたい。',a:'「質問メッセージ」を送信してみましょう。質問メッセージを送信して、出品者に直接聞いてみましょう。メッセージには画像や資料のデータを添付することもできます。'},
      {q:'入札をキャンセルしたいです。',a:'基本的に入札はキャンセルできません。入札後のキャンセルには違約金が発生いたしますのでご注意ください。'},
    ]},
  ],
};

function mkListing(o){
  return Object.assign({
    no: '2023' + o.id.replace('L','0000'),
    favorite:false,
    viewed:false,
    bidHistory: o.bids>0 ? Array.from({length:Math.min(o.bids,6)}).map((_,i)=>({
      name: ['○○○○○','株式会社○○○○','鈴木一郎','山田太郎','田中商事'][i%5],
      price: o.start + (o.current-o.start) * ((i+1)/Math.min(o.bids,6)),
      date: '2026-0'+(6+ (i%3))+'-0'+(1+i)+' 12:00'
    })) : [],
    questions: [],
    messages: [],
  }, o);
}

// seed some Q&A + messages for realism
DB.listings[0].questions = [
  {q:'土地の境界確定測量図はございますか？', a:'ございます。「資料ダウンロード」よりご確認いただけます。', date:'2026-06-10'},
  {q:'雑草対策の頻度を教えてください。', a:'年3回、専門業者による除草作業を実施しています。', date:'2026-06-12'},
];
DB.listings[1].questions = [
  {q:'パワーコンディショナのメーカーと保証期間は？', a:null, date:'2026-06-18'},
];
DB.listings[5].messages = [
  {from:'○○○○○（落札者）', text:'この度は落札させていただきありがとうございます。お振込先をご教示いただけますでしょうか。', date:'2026-06-02 10:00', mine:false},
  {from:'田中二郎（出品者）', text:'ご落札ありがとうございます。振込先については別途メールにてご案内いたします。', date:'2026-06-02 14:30', mine:false},
  {from:'ソーラーオークション事務局', text:'両者の取引が円滑に進みますよう、事務局としてもサポートいたします。何かございましたらお気軽にご連絡ください。', date:'2026-06-02 15:00', mine:false},
];
DB.listings[6].messages = [
  {from:'株式会社グリーンパワー（落札者）', text:'土地の越境物について確認させてください。', date:'2026-05-16 09:00', mine:false},
];

/* ---------- helpers ---------- */
function fmtMan(n){ return '¥' + Math.round(n*10000).toLocaleString('ja-JP'); }
function fmtManShort(n){ return n.toLocaleString('ja-JP') + '万円'; }
function esc(s){ return (s+'').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function findListing(id){ return DB.listings.find(l=>l.id===id); }
function daysLeft(endStr){
  const end = new Date(endStr).getTime();
  const now = Date.now();
  const d = Math.ceil((end-now)/86400000);
  return d>0?d:0;
}

/* Inline, dependency-free solar-farm illustration (no external image hosting required). */
function solarSvgDataUri(variant){
  const sky = variant==='dark' ? '#123049' : '#bfe3ef';
  const sky2 = variant==='dark' ? '#1c4a68' : '#eaf7f2';
  const svg = `
  <svg xmlns="http://www.w3.org/2000/svg" width="600" height="360" viewBox="0 0 600 360">
    <defs>
      <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="${sky}"/>
        <stop offset="1" stop-color="${sky2}"/>
      </linearGradient>
      <linearGradient id="panel" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#2c5f86"/>
        <stop offset="1" stop-color="#173a54"/>
      </linearGradient>
    </defs>
    <rect width="600" height="360" fill="url(#sky)"/>
    <circle cx="500" cy="70" r="38" fill="#ffd35c" opacity="0.9"/>
    <rect x="0" y="230" width="600" height="130" fill="#6fae5b"/>
    <rect x="0" y="230" width="600" height="14" fill="#5c9a4a"/>
    ${[0,1,2,3].map(i=>{
      const x = 40 + i*140;
      return `<g transform="translate(${x},190) rotate(-8)">
        <rect x="0" y="0" width="120" height="70" rx="4" fill="url(#panel)"/>
        <line x1="0" y1="17" x2="120" y2="17" stroke="#0d2536" stroke-width="2"/>
        <line x1="0" y1="35" x2="120" y2="35" stroke="#0d2536" stroke-width="2"/>
        <line x1="0" y1="52" x2="120" y2="52" stroke="#0d2536" stroke-width="2"/>
        <line x1="30" y1="0" x2="30" y2="70" stroke="#0d2536" stroke-width="2"/>
        <line x1="60" y1="0" x2="60" y2="70" stroke="#0d2536" stroke-width="2"/>
        <line x1="90" y1="0" x2="90" y2="70" stroke="#0d2536" stroke-width="2"/>
        <rect x="55" y="68" width="10" height="45" fill="#555"/>
      </g>`;
    }).join('')}
  </svg>`;
  return 'data:image/svg+xml;utf8,' + encodeURIComponent(svg);
}
