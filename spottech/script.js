// SpotTech LP：スマホのメニュー、フォームの入力チェックと送信（Formspree）
// FAQ の開閉は HTML の <details> を使うため、ここには処理がない。
// 送信先を変えるときは、index.html の <form action="…"> を書き換える。
(function () {
  'use strict';

  /* ---------- スマホのメニュー ---------- */
  var menuBtn = document.querySelector('.menu-btn');
  var nav = document.getElementById('site-nav');

  function setMenu(open) {
    nav.classList.toggle('open', open);
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.textContent = open ? '閉じる' : 'メニュー';
  }
  menuBtn.addEventListener('click', function () {
    setMenu(menuBtn.getAttribute('aria-expanded') !== 'true');
  });
  nav.addEventListener('click', function (e) {
    if (e.target.closest('a')) setMenu(false);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && nav.classList.contains('open')) {
      setMenu(false);
      menuBtn.focus();
    }
  });

  /* ---------- 流入元：utm_source → referrer のホスト名 → "direct" ---------- */
  function trafficSource() {
    try {
      var utm = new URLSearchParams(window.location.search).get('utm_source');
      if (utm) return utm;
      if (document.referrer) {
        var host = new URL(document.referrer).hostname;
        if (host && host !== window.location.hostname) return host;
      }
    } catch (err) {}
    return 'direct';
  }
  document.getElementById('source').value = trafficSource();

  /* ---------- 入力チェック ---------- */
  var form = document.getElementById('contact-form');
  var submitBtn = document.getElementById('submit-btn');
  var formError = document.getElementById('form-error');
  var taskBoxes = Array.prototype.slice.call(form.querySelectorAll('input[name="tasks"]'));

  var REQUIRED = {
    name: 'お名前を入力してください。',
    company: '会社名・部署名を入力してください。',
    email: 'メールアドレスを入力してください。',
    message: '相談内容・現在の課題を入力してください。'
  };

  form.noValidate = true; // JS が動くときは、ブラウザ標準の吹き出しの代わりに項目の下へ表示する

  function showError(id, text) {
    var el = document.getElementById(id + '-error');
    el.textContent = text;
    el.hidden = !text;
  }

  function checkInput(id) {
    var input = document.getElementById(id);
    var text = '';
    if (!input.value.trim()) text = REQUIRED[id];
    else if (id === 'email' && !input.validity.valid) text = 'メールアドレスの形式を確認してください。';
    showError(id, text);
    input.setAttribute('aria-invalid', String(!!text));
    return text ? input : null;
  }

  function selectedTasks() {
    return taskBoxes.filter(function (b) { return b.checked; }).map(function (b) { return b.value; });
  }

  function checkTasks() {
    var ok = selectedTasks().length > 0;
    showError('tasks', ok ? '' : '希望タスクを1つ以上選んでください。決まっていなければ「未定」を選べます。');
    return ok ? null : taskBoxes[0];
  }

  // 画面の並び順にチェックし、最初に直す項目を返す
  function firstInvalid() {
    return [checkInput('name'), checkInput('company'), checkInput('email'), checkTasks(), checkInput('message')]
      .filter(Boolean)[0];
  }

  // 一度エラーになった項目は、直したらすぐに表示を消す
  Object.keys(REQUIRED).forEach(function (id) {
    var input = document.getElementById(id);
    input.addEventListener('input', function () {
      if (input.getAttribute('aria-invalid') === 'true') checkInput(id);
    });
  });
  taskBoxes.forEach(function (b) {
    b.addEventListener('change', function () {
      if (!document.getElementById('tasks-error').hidden) checkTasks();
    });
  });

  /* ---------- 送信 ---------- */
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (submitBtn.disabled) return;
    formError.hidden = true;

    var invalid = firstInvalid();
    if (invalid) { invalid.focus(); return; }

    var data = new FormData(form);
    data.set('tasks', selectedTasks().join('、')); // 複数選択を1つの項目にまとめる

    var label = submitBtn.textContent;
    submitBtn.disabled = true;
    submitBtn.textContent = '送信中…';

    // 送信の成功は lp-events.js が form_submit として数える
    fetch(form.action, { method: 'POST', body: data, headers: { 'Accept': 'application/json' } })
      .then(function (res) {
        if (!res.ok) throw new Error('submit failed');
        if (typeof window.gtag === 'function') window.gtag('event', 'generate_lead', { service_name: 'spottech' });
        var done = document.getElementById('done');
        form.hidden = true;
        done.hidden = false;
        done.focus();
      })
      .catch(function () {
        submitBtn.disabled = false;
        submitBtn.textContent = label;
        formError.textContent = '送信できませんでした。入力内容は残っています。時間をおいて、もう一度お試しください。';
        formError.hidden = false;
      });
  });
})();
