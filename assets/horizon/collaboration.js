/* Local-only collaboration email composer. No network, analytics or storage. */
(() => {
  'use strict';
  const form = document.querySelector('#collab-form');
  if (!form) return;
  const fa = document.documentElement.lang === 'fa';
  const t = (en, pe) => fa ? pe : en;
  const byId = id => document.getElementById(id);
  const tracks = {
    research:t('Joint research','پژوهش مشترک'),
    doctoral:t('Funded PhD opportunity','فرصت دکتری دارای حمایت مالی'),
    industry:t('Industrial collaboration','همکاری صنعتی'),
    software:t('Research software and reproducibility','نرم‌افزار پژوهشی و بازتولیدپذیری')
  };
  const recipient = 'amin.hosseini@eng.ui.ac.ir';
  const type = byId('collab-type'), name = byId('collab-name'), institution = byId('collab-institution'),
    message = byId('collab-message'), link = byId('collab-link'), timing = byId('collab-timing');
  const panel = byId('collab-draft'), preview = byId('draft-text'), status = byId('collab-status'),
    mail = byId('open-mail'), limit = byId('mail-limit'), copy = byId('copy-draft');
  const clean = value => value.trim().replace(/\r\n|\r/g,'\n');
  const lines = value => clean(value).replace(/\n+/g,' ');
  const validTrack = value => Object.prototype.hasOwnProperty.call(tracks,value);
  // Replace lone UTF-16 surrogate code units safely before URI encoding.
  const uri = value => encodeURIComponent(value.replace(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/g,'\uFFFD'));
  let current = '';
  let revision = 0;
  function invalidate(announce=false) {
    if (current && announce) status.textContent=t('The details changed. Prepare a new draft.','اطلاعات تغییر کرد. پیش‌نویس جدید را آماده کنید.');
    else status.textContent='';
    current='';
    revision++;
    panel.hidden=true;
    preview.value='';
    mail.href='mailto:'+recipient;
    mail.hidden=true;
    limit.hidden=true;
  }
  const required = [name,message];
  function clearValidity() { for(const el of required) el.setCustomValidity(''); type.setCustomValidity(''); }
  form.addEventListener('input', () => { clearValidity(); invalidate(true); });
  form.addEventListener('reset', () => { clearValidity(); invalidate(); status.textContent=t('Draft and fields cleared.','پیش‌نویس و فیلدها پاک شدند.'); });
  for (const choice of document.querySelectorAll('[data-collab-track]')) {
    choice.addEventListener('click', () => {
      if (!validTrack(choice.dataset.collabTrack)) return;
      type.value=choice.dataset.collabTrack;
      clearValidity(); invalidate(true);
      // Keep the ordinary fragment link for scrolling and no-JS navigation.
    });
  }
  form.addEventListener('submit', event => {
    event.preventDefault();
    clearValidity();
    if (!validTrack(type.value)) type.setCustomValidity(t('Select a collaboration type.','نوع همکاری را انتخاب کنید.'));
    for (const el of required) if (!clean(el.value)) el.setCustomValidity(t('Please enter text, not only spaces.','لطفاً متن وارد کنید، نه فقط فاصله.'));
    if (!form.reportValidity()) return;
    const subject=t('Collaboration enquiry — ','درخواست همکاری — ')+tracks[type.value];
    const body=[
      t('Dear Amin Hosseini,','جناب آقای امین حسینی، سلام'),
      '',
      t('I would like to discuss the following collaboration opportunity.','مایلم درباره فرصت همکاری زیر گفت‌وگو کنم.'),
      '',
      t('Purpose: ','هدف همکاری: ')+tracks[type.value],
      t('Name: ','نام: ')+lines(name.value),
      ...(clean(institution.value)?[t('Institution / organisation: ','دانشگاه یا سازمان: ')+lines(institution.value)]:[]),
      '',
      t('Research question or proposal:','مسئله یا پیشنهاد پژوهشی:'),
      clean(message.value),
      ...(clean(link.value)?['',t('Relevant public link / DOI: ','پیوند عمومی / DOI: ')+lines(link.value)]:[]),
      ...(clean(timing.value)?['',t('Timing / next step: ','زمان‌بندی / گام بعدی: ')+lines(timing.value)]:[]),
      '',
      t('Best regards,','با احترام،'),
      lines(name.value)
    ].join('\r\n');
    current=[t('To: ','گیرنده: ')+recipient,t('Subject: ','موضوع: ')+subject,'',body].join('\r\n');
    revision++;
    preview.value=current;
    // Use a conservative limit; clients differ, and copied text is always available.
    const href='mailto:'+recipient+'?subject='+uri(subject)+'&body='+uri(body);
    const fits=href.length<=1900;
    mail.hidden=!fits;
    mail.href=fits?href:'mailto:'+recipient;
    limit.hidden=fits;
    panel.hidden=false;
    status.textContent=t('Draft ready. No email has been sent. Review it, then copy or open your email application.','پیش‌نویس آماده است. ایمیلی ارسال نشده است؛ آن را بررسی و سپس کپی کنید یا برنامه ایمیل را باز کنید.');
    preview.focus({preventScroll:true});
  });
  mail.addEventListener('click', event => { if (mail.hidden || !current) event.preventDefault(); });
  copy.addEventListener('click', async () => {
    if (!current) return;
    const value=current, version=revision;
    try {
      if (!navigator.clipboard?.writeText) throw new Error('Clipboard unavailable');
      await navigator.clipboard.writeText(value);
      if (version===revision) status.textContent=t('Draft copied. Paste it into your email application. No email has been sent.','پیش‌نویس کپی شد. آن را در برنامه ایمیل بچسبانید. ایمیلی ارسال نشده است.');
    } catch {
      if (version!==revision) return;
      preview.focus(); preview.select();
      status.textContent=t('Automatic copy is unavailable. The draft is selected; copy it manually.','کپی خودکار ممکن نیست. متن انتخاب شده است؛ آن را دستی کپی کنید.');
    }
  });
  // Enable only after handlers are installed, so a failed/disabled script cannot submit a form.
  form.hidden=false;
  byId('collab-fallback').hidden=true;
})();
