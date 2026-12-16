// 年金、何歳から？：2問（代表的な3択）の回答から60歳・65歳・75歳の月額と損益分岐年齢を表示し、有料サービス案内のメール登録（Formspree）と、有料機能のニーズ調査を受け付ける
(function () {
  'use strict';

  // Q1の帯 → 65歳時点の月額（万円）。「月16万円以上」は16万円で計算
  var PENSION = { '月8万円（年96万円）': 8, '月12万円（年144万円）': 12, '月16万円以上（年192万円〜）': 16 };
  var DEFER = 0.007;  // 繰り下げ：1か月あたり +0.7%（最大84%）
  var EARLY = 0.004;  // 繰上げ：1か月あたり -0.4%（1962年4月2日以降生まれ）
  // Q2の3択：受給開始年齢と増減率（60歳は繰上げ、65歳は標準、75歳は繰り下げ）
  var STARTS = [60, 65, 75];
  function rateOf(start) { return start < 65 ? -(65 - start) * 12 * EARLY : (start - 65) * 12 * DEFER; }
  var AGES = [60, 65, 70, 75, 80, 85, 90];

  var form = document.getElementById('check-form');
  var optin = document.getElementById('optin-form');
  var picked = { ids: '', labels: '', price: '' };   // アンケートの回答（メール登録時に一緒に送る）
  var summaryText = '';   // メールで送る試算結果の要約（render で作る）

  function selected(name) {
    return form.querySelector('input[name="' + name + '"]:checked').value;
  }

  function man(v) { return Math.round(v).toLocaleString() + '万円'; }
  function man1(v) { return (Math.round(v * 10) / 10).toLocaleString() + '万円'; }

  // 受給開始年齢 start・増減率 r の人が、65歳受給の人の累計に追いつく年齢
  // (age-65) = (1+r)(age-start) を解く： age = ((1+r)*start - 65) / r
  function breakeven(start, r) { return ((1 + r) * start - 65) / r; }
  function ageText(x) {
    var y = Math.floor(x), m = Math.ceil((x - y) * 12 - 1e-9);
    if (m >= 12) { y += 1; m = 0; }
    return y + '歳' + (m ? m + 'か月' : '');
  }
  // age歳までの累計受給額（万円）
  function cum(monthly, start, age) { return age > start ? monthly * 12 * (age - start) : 0; }

  var LABEL = { 60: '60歳繰上げ', 65: '65歳（標準）', 75: '75歳繰り下げ' };

  function render(a) {
    var m = PENSION[a.pension];
    var start = parseInt(a.age, 10);
    var r = rateOf(start);
    var newM = m * (1 + r);
    var pct = Math.round(Math.abs(r) * 1000) / 10;
    var be60 = breakeven(60, rateOf(60)), be75 = breakeven(75, rateOf(75));

    if (start === 65) {
      document.getElementById('r-big').innerHTML = '65歳から受給すると、毎月が<br>約' + man1(m) + '<small>（標準：増減なし）</small>';
      document.getElementById('r-msg').textContent =
        '65歳は標準の受給開始年齢です。60歳に繰り上げると月額は' + Math.round(Math.abs(rateOf(60)) * 100) + '％少なくなり、65歳受給が約' + ageText(be60) + 'で追いつきます。' +
        '75歳まで繰り下げると月額は' + Math.round(rateOf(75) * 100) + '％増え、約' + ageText(be75) + 'で65歳受給を追い抜きます。';
      document.getElementById('r-rows').innerHTML =
        '<li><span>増減率</span><b>±0％</b></li>' +
        '<li><span>月額／年額</span><b>' + man1(m) + ' ／ ' + man(m * 12) + '</b></li>' +
        '<li><span>損益分岐年齢（65歳受給と累計が入れ替わる年齢）</span><b>60歳繰上げ 約' + ageText(be60) + '／75歳繰り下げ 約' + ageText(be75) + '</b></li>';
    } else {
      var early = start < 65, be = breakeven(start, r), months = Math.abs(start - 65) * 12;
      if (early) {
        document.getElementById('r-big').innerHTML =
          start + '歳から受給すると、毎月が<br>約' + man1(newM) + 'に減ります<small>（65歳受給より −' + man1(m - newM) + '）</small>';
        document.getElementById('r-msg').textContent =
          '早く受け取れる分、月額は一生' + pct + '％少なくなります。65歳受給の累計額が約' + ageText(be) + 'で追いつくため、それより長生きする場合は65歳受給のほうが受給総額は多くなります。' +
          '一方、' + ageText(be) + 'より前に受給が終わる場合は、繰上げのほうが多くなります。';
      } else {
        document.getElementById('r-big').innerHTML =
          start + '歳から受給すると、毎月が<br>約' + man1(newM) + '<small>（65歳受給より +' + man1(newM - m) + '）</small>';
        document.getElementById('r-msg').textContent =
          '65歳受給の累計額を「約' + ageText(be) + '」で追い抜き、それより長生きするほど受給総額がおトクになります。' +
          '一方、' + ageText(be) + 'より前に受給が終わる場合は、65歳受給のほうが多くなります。';
      }
      document.getElementById('r-rows').innerHTML =
        '<li><span>' + (early ? '減額率（' + months + 'か月 × 0.4％）' : '増額率（' + months + 'か月 × 0.7％）') + '</span><b>' + (early ? '−' : '+') + pct + '％</b></li>' +
        '<li><span>' + (early ? '減額後' : '増額後') + 'の月額／年額</span><b>' + man1(newM) + ' ／ ' + man(newM * 12) + '</b></li>' +
        '<li><span>損益分岐年齢（65歳受給と累計が入れ替わる年齢）</span><b>約' + ageText(be) + '</b></li>';
    }

    // 累計の比較表：60歳繰上げ・65歳（標準）・75歳繰り下げの3列。選んだ年齢の列に印をつける
    var monthly = STARTS.map(function (st) { return m * (1 + rateOf(st)); });
    var html = '<table class="r-cmp"><thead><tr><th>累計（万円）</th>' + STARTS.map(function (st) {
      return '<th' + (st === start ? ' class="sel"' : '') + '>' + LABEL[st] + (st === start ? '<br>（選択）' : '') + '</th>';
    }).join('') + '</tr></thead><tbody>';
    var lines = [];
    AGES.forEach(function (age) {
      var vals = STARTS.map(function (st, i) { return cum(monthly[i], st, age); });
      var best = Math.max.apply(null, vals);
      html += '<tr><td>' + age + '歳まで</td>' + vals.map(function (v, i) {
        var cls = (v > 0 && v === best ? 'win' : '') + (STARTS[i] === start ? ' sel' : '');
        return '<td' + (cls.trim() ? ' class="' + cls.trim() + '"' : '') + '>' + (v > 0 ? Math.round(v).toLocaleString() : '—') + '</td>';
      }).join('') + '</tr>';
      lines.push(age + '歳まで：' + vals.map(function (v, i) { return LABEL[STARTS[i]] + ' ' + (v > 0 ? Math.round(v).toLocaleString() + '万円' : '0円'); }).join('／'));
    });
    html += '</tbody></table>';
    document.getElementById('r-table').innerHTML = html;

    summaryText = [
      '【診断条件】65歳時点の年金月額：' + a.pension + '／受給開始年齢：' + a.age,
      '【試算結果】' + (start === 65
        ? '65歳（標準）から受給すると毎月 約' + man1(m) + '。60歳繰上げは約' + ageText(be60) + '、75歳繰り下げは約' + ageText(be75) + 'が損益分岐です。'
        : start + '歳から受給すると毎月 約' + man1(newM) + '（' + (start < 65 ? '減額率 −' : '増額率 +') + pct + '％）。65歳受給との損益分岐は約' + ageText(breakeven(start, r)) + 'です。'),
      '【年齢別・累計受給額（税・社会保険料を引く前）】'
    ].concat(lines).join('\n');

    var assume = '計算に使った値：65歳時点の月額 ' + m + '万円、受給開始 ' + start + '歳。色のついた数字がその年齢時点でいちばん多い受給パターンです。';
    if (a.pension.indexOf('16万円以上') !== -1) assume += '「月16万円以上」は16万円で計算しているため、実際はこれより高くなります。';
    if (start === 60) assume += '繰上げは一生減額され、取り消せません。障害年金・遺族年金など他の年金に影響する場合もあります。';
    document.getElementById('r-assume').textContent = assume;

    document.getElementById('h-pension').value = a.pension;
    document.getElementById('h-age').value = a.age;
    document.getElementById('h-result').value = start === 65
      ? '65歳（標準）：月' + man1(m) + '／60歳繰上げ 約' + ageText(be60) + '・75歳繰り下げ 約' + ageText(be75)
      : start + '歳開始：月' + man1(newM) + '／損益分岐 約' + ageText(breakeven(start, r));
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var a = { pension: selected('q_pension'), age: selected('q_age') };
    render(a);
    form.style.display = 'none';
    var r = document.getElementById('result');
    r.hidden = false;
    r.scrollIntoView({ block: 'start' });
    if (typeof window.gtag === 'function') window.gtag('event', 'diagnosis_complete', { service_name: 'nenkin-kuriage' });
  });

  // 流入元：utm_source → referrer のホスト名 → "direct"
  (function () {
    var src = 'direct';
    try {
      var utm = new URLSearchParams(window.location.search).get('utm_source');
      if (utm) src = utm;
      else if (document.referrer) {
        var host = new URL(document.referrer).hostname;
        if (host && host !== window.location.hostname) src = host;
      }
    } catch (err) {}
    document.getElementById('source').value = src;
  })();

  // 結果表示の直後に有料サービスのアンケートを出し、回答後に案内のメール登録（Formspree）を出す。
  // 登録時には、選んだオファーと価格帯をメールアドレスと一緒に送る
  optin.addEventListener('submit', function (e) {
    e.preventDefault();
    var btn = optin.querySelector('button');
    var label = btn.textContent;
    var fd = new FormData(optin);
    fd.set('summary', summaryText);
    fd.set('type', 'result_mail');
    fd.set('solution_id', picked.ids);
    fd.set('solution', picked.labels);
    fd.set('price', picked.price);
    btn.disabled = true; btn.textContent = '送信中…';
    fetch(optin.action, { method: 'POST', body: fd, headers: { 'Accept': 'application/json' } })
      .then(function (r) {
        if (!r.ok) throw new Error();
        document.getElementById('optin-step1').hidden = true;
        document.getElementById('optin-done').hidden = false;
        if (typeof window.gtag === 'function') window.gtag('event', 'generate_lead', { service_name: 'nenkin-kuriage' });
      })
      .catch(function () {
        btn.disabled = false; btn.textContent = label;
        alert('送信できませんでした。時間をおいてもう一度お試しください。');
      });
  });

  // 有料サービスのアンケート：回答を GA4 と Formspree に送る（メールアドレスは、後の登録時に回答と一緒に送る）
  var PLANS = {
    plan_1: '手取りの目安つきで比べられる：税金・社会保険料を引いた手取りの目安で、受給開始年齢ごとの違いを比べる',
    plan_2: '自分のケースの比較まとめ：細かい金額・年齢・生年月日を入れて、複数の受け取り方を並べた比較まとめを作る',
    plan_3: '決める時期のリマインド：生年月日から「いつまでに決めるか」を逆算して、期限前にお知らせ',
    plan_4: '家族と相談できる1枚まとめ：結論と理由を1枚に整理。印刷や共有でそのまま使える',
    none: '今の無料シミュレーションだけで十分（有料サービスは不要）'
  };


  var PRICES = { p_0: '払いたくない', p_1: '500円未満', p_2: '500〜1,000円', p_3: '1,000〜3,000円', p_4: '3,000円以上' };

  var survey = document.getElementById('survey');
  var submitBtn = document.getElementById('survey-submit');
  var boxes = Array.prototype.slice.call(survey.querySelectorAll('input[name="plan"]'));
  function checked() { return boxes.filter(function (c) { return c.checked; }); }

  // 排他制御：「不要」をチェック → プラン①〜③を外す／プラン①〜③をチェック → 「不要」を外す
  survey.addEventListener('submit', function (e) { e.preventDefault(); });
  survey.addEventListener('change', function (e) {
    var c = e.target;
    if (!c || c.name !== 'plan') return;
    if (c.checked) {
      boxes.forEach(function (o) {
        if (o !== c && ((c.value === 'none') !== (o.value === 'none'))) o.checked = false;
      });
    }
    refresh();
  });

  // 価格の質問は、有料のものを選んだときだけ表示する。送信できるのは、「不要」を選んだ場合か、価格まで答えた場合
  var priceBox = document.getElementById('price-box');
  function price() { var r = survey.querySelector('input[name="price"]:checked'); return r ? r.value : ''; }
  function refresh() {
    var sel = checked();
    var paid = sel.some(function (c) { return c.value !== 'none'; });
    priceBox.hidden = !paid;
    if (!paid) Array.prototype.forEach.call(survey.querySelectorAll('input[name="price"]'), function (r) { r.checked = false; });
    submitBtn.disabled = !sel.length || (paid && !price());
  }
  survey.addEventListener('change', function (e) { if (e.target && e.target.name === 'price') refresh(); });

  // 「この内容で回答する」：選ばれたすべてを GA4 と Formspree（メールアドレスと紐づけ）に送る
  submitBtn.addEventListener('click', function () {
    var sel = checked();
    if (!sel.length || survey.getAttribute('data-done')) return;
    survey.setAttribute('data-done', '1');
    submitBtn.disabled = true;
    var ids = sel.map(function (c) { return c.value; });
    var labels = ids.map(function (id) { return PLANS[id]; });
    if (typeof window.gtag === 'function') window.gtag('event', 'select_paid_solution', { solution_id: ids.join(', '), solution_label: labels.join(' / '), price_range: price() || 'none' });
    // lp-events.js は fetch の Formspree 送信を form_submit として数えるため、
    // メール登録とは別物のこの送信は XHR で行い、form_submit が二重に数えられないようにする
    var fd = new FormData();
    fd.set('service', '年金、何歳から？');
    fd.set('type', 'paid_solution_survey');
    fd.set('solution_id', ids.join(', '));
    fd.set('solution', labels.join(' / '));
    fd.set('price_id', price());
    fd.set('price', price() ? PRICES[price()] : '');
    fd.set('source', document.getElementById('source').value);
    try {
      var x = new XMLHttpRequest();
      x.open('POST', optin.action);
      x.setRequestHeader('Accept', 'application/json');
      x.send(fd);
    } catch (err) {}
    picked = { ids: ids.join(', '), labels: labels.join(' / '), price: price() ? PRICES[price()] : '' };
    survey.hidden = true;
    document.getElementById('survey-thanks').hidden = false;
    // 有料のものを選んだ人にだけ、案内のメール登録を出す
    if (ids.some(function (id) { return id !== 'none'; })) {
      var step = document.getElementById('optin-step1');
      step.hidden = false;
      step.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
  });
})();
