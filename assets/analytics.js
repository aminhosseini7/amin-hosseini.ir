/* Optional analytics, basic consent mode. No Google script before opt-in. */
(() => {
  'use strict';
  if (document.getElementById('ah-analytics-settings')) return;
  const ID = 'G-914WH8PZC5', KEY = 'ah-analytics-consent-v1', TTL = 180 * 86400000;
  const fa = document.documentElement.lang === 'fa';
  const t = fa ? {
    title:'آمار بازدید اختیاری', intro:'برای شناخت بهتر بازدیدها و بهبود سایت، با اجازه شما از Google Analytics استفاده می‌کنیم. این امکان ضروری نیست و رد آن دسترسی به هیچ محتوایی را محدود نمی‌کند.', accept:'پذیرش آمارگیری', reject:'رد آمارگیری', settings:'حریم خصوصی و تنظیمات آمارگیری', close:'بستن', more:'اطلاعات بیشتر درباره حریم خصوصی', stateYes:'آمارگیری فعال است.', stateNo:'آمارگیری غیرفعال است.', stateUnknown:'هنوز انتخابی ثبت نشده است.', detail:'در صورت پذیرش، گوگل اطلاعاتی مانند صفحات مشاهده‌شده، زمان تعامل، نوع دستگاه، موقعیت تقریبی، منبع ورود و کلیک‌های دانلود و لینک‌های خارجی را پردازش می‌کند. کوکی‌های آمارگیری و انتخاب شما در مرورگر ذخیره می‌شوند. انتخاب رضایت حداکثر ۱۸۰ روز اعتبار دارد. داده‌ها ممکن است خارج از کشور شما پردازش شوند. آمارگیری تبلیغاتی در تنظیمات این سایت غیرفعال شده است. می‌توانید هر زمان با همین گزینه رضایت را لغو کنید؛ داده‌هایی که قبلاً ارسال شده‌اند خودکار حذف نمی‌شوند. برای پرسش‌های حریم خصوصی: amin.h76@gmail.com.', google:'سیاست حریم خصوصی گوگل'
  } : {
    title:'Optional website analytics', intro:'With your permission, this site uses Google Analytics to understand visits and improve its content. Analytics is optional; rejecting it does not restrict access to any content.', accept:'Accept analytics', reject:'Reject analytics', settings:'Privacy & analytics settings', close:'Close', more:'More about privacy', stateYes:'Analytics is enabled.', stateNo:'Analytics is disabled.', stateUnknown:'No choice has been saved yet.', detail:'If you accept, Google processes information such as pages viewed, engagement time, device type, approximate location, referral source, and download and outbound-link clicks. Analytics cookies and your preference may be stored in your browser. The consent preference expires after 180 days. Data may be processed outside your country. Advertising features are disabled in this website’s tag configuration. You may withdraw consent at any time using this setting; data already transmitted is not automatically deleted. Privacy questions: amin.h76@gmail.com.', google:'Google privacy policy'
  };
  function read() {try {const x=JSON.parse(localStorage.getItem(KEY)||'null'); return x && ['yes','no'].includes(x.choice) && Number.isFinite(x.time) && Date.now()-x.time>=0 && Date.now()-x.time<TTL ? x.choice : null;} catch (_) {return null;}}
  let choice=read(), active=false;
  function save(v){choice=v;try{localStorage.setItem(KEY,JSON.stringify({choice:v,time:Date.now()}));}catch(_){}}
  function start(){
    if(!['amin-hosseini.ir','www.amin-hosseini.ir'].includes(location.hostname) || active || choice!=='yes')return;
    active=true;
    window['ga-disable-'+ID]=false;
    window.dataLayer=window.dataLayer||[];
    window.gtag=window.gtag||function(){window.dataLayer.push(arguments);};
    window.gtag('consent','default',{analytics_storage:'denied',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});
    window.gtag('consent','update',{analytics_storage:'granted',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});
    window.gtag('js',new Date());
    window.gtag('config',ID,{allow_google_signals:false,allow_ad_personalization_signals:false,cookie_expires:15552000,cookie_update:false});
    const script=document.createElement('script');script.async=true;script.src='https://www.googletagmanager.com/gtag/js?id='+ID;script.id='ah-google-analytics';document.head.append(script);
  }
  function clearCookies(){
    let raw;try{raw=document.cookie;}catch(_){return;}
    const names=raw.split(';').map(x=>x.split('=')[0].trim()).filter(x=>/^_ga(?:_|$)|^_gid$|^_gat(?:_|$)/.test(x));
    for(const name of names){for(const domain of ['',location.hostname,'.'+location.hostname,'amin-hosseini.ir','.amin-hosseini.ir']){try{document.cookie=name+'=; Max-Age=0; Path=/'+(domain?'; Domain='+domain:'')+'; SameSite=Lax'+(location.protocol==='https:'?'; Secure':'');}catch(_){}}}
  }
  function stop(){window['ga-disable-'+ID]=true;clearCookies();if(active)location.reload();}
  const css=document.createElement('style');css.textContent=`
  #ah-analytics-settings{padding:10px 16px;text-align:center;background:#edf3f3;color:#19343b;font:inherit}
  #ah-analytics-settings button,#ah-consent button{font:inherit;cursor:pointer;line-height:1.45;min-height:44px}
  #ah-analytics-settings button{border:0;background:transparent;color:inherit;text-decoration:underline;padding:4px 12px}
  #ah-consent{position:fixed;z-index:10000;bottom:12px;inset-inline:12px;margin-inline:auto;max-width:720px;max-height: min(65vh,560px);overflow:auto;box-sizing:border-box;background:#fff;color:#19343b;border:1px solid #9db7b8;border-radius:16px;padding:18px;box-shadow:0 12px 40px #102b3740;font:inherit;font-size:15px;line-height:1.6;text-align:start}
  #ah-consent[hidden]{display:none!important} #ah-consent h2{font:inherit;font-size:18px;font-weight:700;margin:0 0 7px;color:inherit} #ah-consent p{margin:0 0 10px;color:inherit} #ah-consent a{color:inherit;text-decoration:underline} #ah-consent summary{cursor:pointer;text-decoration:underline} #ah-consent details{margin:8px 0 12px} #ah-consent details p{margin:8px 0}
  #ah-consent .ah-choices{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px} #ah-consent .ah-choices button{flex:1 1 150px;border:1px solid #246b62;background:#246b62;color:white;border-radius:8px;padding:9px 14px;font-weight:600} #ah-consent .ah-close{border:0;background:transparent;color:inherit;text-decoration:underline;padding:4px 8px} #ah-consent .ah-close[hidden]{display:none!important} #ah-consent button:focus-visible,#ah-analytics-settings button:focus-visible,#ah-consent summary:focus-visible{outline:3px solid #398cc5;outline-offset:3px}
  html[data-theme=dark] #ah-consent{background:#142c35;color:#eef6f5;border-color:#587780} html[data-theme=dark] #ah-analytics-settings{background:#142c35;color:#eef6f5} @media(max-width:420px){#ah-consent{padding:12px;font-size:14px;bottom:8px;inset-inline:8px} #ah-consent .ah-choices button{flex-basis:125px;padding:8px}}
  `;document.head.append(css);
  const footer=document.createElement('div');footer.id='ah-analytics-settings';
  const settings=document.createElement('button');settings.type='button';settings.textContent=t.settings;settings.setAttribute('aria-controls','ah-consent');settings.setAttribute('aria-expanded','false');footer.append(settings);document.body.append(footer);
  const panel=document.createElement('section');panel.id='ah-consent';panel.hidden=true;panel.setAttribute('aria-labelledby','ah-consent-title');panel.setAttribute('role','region');
  function el(tag,text,parent=panel){const e=document.createElement(tag);e.textContent=text;parent.append(e);return e;}
  const h=el('h2',t.title);h.id='ah-consent-title';h.tabIndex=-1;el('p',t.intro);const status=el('p','');status.setAttribute('role','status');
  const details=el('details','');el('summary',t.more,details);el('p',t.detail,details);const link=el('a',t.google,details);link.href='https://policies.google.com/privacy';link.target='_blank';link.rel='noopener noreferrer';
  const buttons=el('div','');buttons.className='ah-choices';const yes=el('button',t.accept,buttons),no=el('button',t.reject,buttons);yes.type=no.type='button';const close=el('button',t.close);close.className='ah-close';close.type='button';document.body.append(panel);
  function show(focus=false){status.textContent=choice==='yes'?t.stateYes:choice==='no'?t.stateNo:t.stateUnknown;close.hidden=!choice;panel.hidden=false;settings.setAttribute('aria-expanded','true');if(focus)h.focus();}
  function hide(focus=false){panel.hidden=true;settings.setAttribute('aria-expanded','false');if(focus)settings.focus({preventScroll:true});}
  settings.addEventListener('click',()=>show(true));close.addEventListener('click',()=>hide(true));
  yes.addEventListener('click',()=>{save('yes');hide();start();});no.addEventListener('click',()=>{save('no');hide();stop();});
  panel.addEventListener('keydown',e=>{if(e.key==='Escape'&&choice)hide(true);});
  window.addEventListener('storage',e=>{if(e.key===KEY||e.key===null){choice=read();if(choice!=='yes'&&active){stop();}else if(choice==='yes'){hide();start();}else if(choice==='no'){hide();stop();}else show();}});
  if(choice==='yes')start();else if(choice==='no')stop();else{window['ga-disable-'+ID]=true;clearCookies();show();}
})();
