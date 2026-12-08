// Token Radar dashboard: the board, the live set and the model, all from window.RADAR.
//
// No fetch and no network: the page runs from the data.js this repository's main.ts writes next
// to it, and everything it shows is computed from that one dataset. The farm plan and the implied
// value each row shows are the same derivation main.ts writes to board.json: the page recomputes
// them from the row's own figures, so the page and the board visibly agree.

const R = window.RADAR;

/** A dollar amount, compact: $2.76B, $412.5M, $98K, $410. */
function usd(v) {
  if (v === null || v === undefined || !Number.isFinite(v)) return '—';
  const abs = Math.abs(v);
  if (abs >= 1e9) return `$${(v / 1e9).toFixed(abs >= 1e10 ? 1 : 2)}B`;
  if (abs >= 1e6) return `$${(v / 1e6).toFixed(abs >= 1e7 ? 1 : 2)}M`;
  if (abs >= 1e3) return `$${(v / 1e3).toFixed(1)}K`;
  return `$${Math.round(v)}`;
}

/** A 7-day change with its sign. */
function change(v) {
  if (v === null || v === undefined || !Number.isFinite(v)) return { text: '—', cls: '' };
  const n = Math.round(v * 10) / 10;
  return { text: `${n > 0 ? '+' : ''}${n}%`, cls: n > 0 ? 'pos' : n < 0 ? 'neg' : '' };
}

/** A category multiple to two decimals. */
function multiple(v) {
  return `${v.toFixed(2)}×`;
}

/** The day the row was listed, as a year-month, or an em dash. */
function listed(d) {
  return d ? d.slice(0, 7) : '—';
}

/** HTML-escape one value. */
function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

/** The chain a protocol names first, or a neutral phrase. */
function chainOf(row) {
  return row.chains && row.chains.length > 0 ? row.chains[0] : 'its main chain';
}

/** How much capital one farm position needs, from the protocol's own TVL. */
function capitalFor(row) {
  if (row.tvl_usd >= 5_000_000_000) return 250;
  if (row.tvl_usd >= 1_000_000_000) return 150;
  if (row.tvl_usd >= 100_000_000) return 100;
  return 50;
}

/** How long to hold, from the protocol's age: younger protocols get a longer window. */
function holdDaysFor(age) {
  if (age === null || age === undefined) return 30;
  if (age < 180) return 60;
  if (age < 365) return 45;
  return 30;
}

/** The category's one action, in the words a farmer can follow. */
function actionFor(row, capital, chain) {
  const c = (row.category || '').toLowerCase();
  const name = row.name;
  if (c.includes('lend') || c.includes('cdp') || c.includes('collateral')) return `Supply $${capital} of USDC to ${name} on ${chain} and keep the position open.`;
  if (c.includes('dex') || c.includes('yield') || c.includes('leveraged farm')) return `Provide $${capital} of liquidity to ${name}'s main pool on ${chain} and keep the position open.`;
  if (c.includes('bridge')) return `Bridge $${capital} of USDC to ${chain} through ${name} and use the bridged funds in its app.`;
  if (c.includes('staking') || c.includes('restak')) return `Stake $${capital} of the chain's staking asset through ${name} and keep the receipt.`;
  if (c.includes('perpetual') || c.includes('derivative')) return `Deposit $${capital} of USDC as margin on ${name} and open one small hedge.`;
  if (c.includes('prediction')) return `Fund $${capital} and place one market position on ${name}.`;
  if (c.includes('curator') || c.includes('allocator')) return `Deposit $${capital} into a ${name} vault on ${chain} and keep the shares.`;
  if (c.includes('stable')) return `Mint or deposit $${capital} of the stable asset through ${name} on ${chain}.`;
  if (c.includes('rwa')) return `Mint $${capital} of the protocol's yield asset on ${chain} and hold it.`;
  if (c.includes('insurance')) return `Buy $${capital} of cover from ${name} on ${chain} and keep the policy.`;
  if (c.includes('launchpad')) return `Join $${capital} of ${name}'s launch on ${chain} and hold the allocation.`;
  return `Deposit $${capital} of USDC into ${name} on ${chain} and keep the position open.`;
}

/**
 * A protocol's farm plan: eight steps, each an action with a cost and a time. Derived from the
 * protocol's own record (category, chains, TVL, age), never from a hand-written list of names.
 * A second chain, when the protocol runs on one, gets its own step.
 */
function farmSteps(row) {
  const chain = chainOf(row);
  const second = row.chains && row.chains.length > 1 ? row.chains[1] : null;
  const capital = capitalFor(row);
  const hold = holdDaysFor(row.age_days);
  const steps = [
    { text: 'Use a fresh wallet that holds only the funds you plan to farm, and keep its seed phrase offline.', cost: 'under $3 of gas for the first transaction', time: '5 minutes' },
    { text: actionFor(row, capital, chain), cost: `$${capital} of capital and about $${capital >= 150 ? 8 : 4} of gas`, time: '15 minutes to set up' },
  ];
  if (second) {
    steps.push({ text: `Repeat the same position on ${second} with $${Math.round(capital / 2)} so the activity is counted on two chains.`, cost: `$${Math.round(capital / 2)} of capital and about $4 of gas`, time: '15 minutes to set up' });
  } else {
    steps.push({ text: "Add a second position in the protocol's other main feature, such as a second pool or vault, to widen the activity.", cost: `$${Math.round(capital / 2)} of capital and about $4 of gas`, time: '15 minutes to set up' });
  }
  steps.push(
    { text: 'Make one qualifying action each week, such as a deposit, a borrow, a swap or a vote.', cost: 'about $2 of gas a week', time: '10 minutes a week' },
    { text: `Hold the position for at least ${hold} days so the activity is counted in more than one snapshot.`, cost: `the $${capital} stays in the position`, time: `${hold} days` },
    { text: "Once a month, check the position and revoke any approval you no longer use, on the chain's own block explorer.", cost: 'about $1 of gas per revoke', time: '10 minutes a month' },
    { text: "Before you withdraw, open the protocol's own points or rewards page and claim only from the link it publishes.", cost: 'no fee to check, and never pay to claim', time: '10 minutes' },
    { text: 'Write the wallet, the dates and every transaction in a farm log so you can repeat the position or unwind it.', cost: 'nothing but the log', time: '5 minutes' },
  );
  return steps;
}

/** One farm step as the board.json string: action, then cost and time. */
function stepText(s) {
  return `${s.text} Cost: ${s.cost}. Time: ${s.time}.`;
}

/** The implied value recomputed from the row's own figures, for the detail view's equation. */
function impliedParts(row) {
  const growth = row.growth_multiplier;
  const maturity = row.maturity_multiplier;
  const breadth = row.breadth_multiplier;
  const multiple = row.category_multiple;
  const tvl = row.tvl_usd;
  const implied = Math.max(1, Math.round(tvl * multiple * growth * maturity * breadth));
  return { tvl, multiple, growth, maturity, breadth, implied };
}

/** The page's state, read from and written back to the hash so a view can be linked. */
function readHash() {
  const h = new URLSearchParams(location.hash.slice(1));
  return {
    q: h.get('q') || '',
    category: h.get('category') || '',
    chain: h.get('chain') || '',
    sort: h.get('sort') || 'rank',
    tab: h.get('tab') || 'pre',
    watchlist: h.get('watchlist') === '1',
    p: h.get('p') || '',
  };
}

function writeHash(s) {
  const h = new URLSearchParams();
  if (s.q) h.set('q', s.q);
  if (s.category) h.set('category', s.category);
  if (s.chain) h.set('chain', s.chain);
  if (s.sort !== 'rank') h.set('sort', s.sort);
  if (s.tab !== 'pre') h.set('tab', s.tab);
  if (s.watchlist) h.set('watchlist', '1');
  if (s.p) h.set('p', s.p);
  const next = `#${h.toString()}`;
  if (location.hash !== next) history.replaceState(null, '', next);
}

let state = readHash();

/** The rows the current filters leave, in the current sort order. */
function filteredRows() {
  let rows = R.rows.slice();
  const q = state.q.trim().toLowerCase();
  if (q) rows = rows.filter((r) => r.name.toLowerCase().includes(q) || r.slug.toLowerCase().includes(q) || (r.category || '').toLowerCase().includes(q));
  if (state.category) rows = rows.filter((r) => r.category === state.category);
  if (state.chain) rows = rows.filter((r) => r.chains.includes(state.chain));
  if (state.watchlist) rows = rows.filter((r) => R.watchlist_rows.includes(r.slug));
  if (state.sort === 'tvl') rows.sort((a, b) => b.tvl_usd - a.tvl_usd);
  else if (state.sort === 'growth') rows.sort((a, b) => (b.change_7d ?? -Infinity) - (a.change_7d ?? -Infinity));
  else if (state.sort === 'age') rows.sort((a, b) => (b.age_days ?? -1) - (a.age_days ?? -1));
  else rows.sort((a, b) => a.rank - b.rank);
  return rows;
}

const categories = [...new Set(R.rows.map((r) => r.category).filter(Boolean))].sort();
const chains = [...new Set(R.rows.flatMap((r) => r.chains))].sort();
const maxImplied = Math.max(...R.rows.map((r) => r.implied_value_usd));

function option(value, label, selected) {
  return `<option value="${esc(value)}"${selected ? ' selected' : ''}>${esc(label)}</option>`;
}

function render() {
  const rows = state.tab === 'live' ? [] : filteredRows();
  const live = state.tab === 'live' ? R.live : [];
  const shown = state.tab === 'live' ? live.length : rows.length;
  const top = R.rows[0];
  const board = document.getElementById('board');
  board.setAttribute('aria-busy', 'false');

  const head = `
  <div class="shell">
    <header class="top">
      <div class="brand"><span class="mark" aria-hidden="true"></span><span class="brand-name">Token Radar</span></div>
      <div class="top-meta" aria-label="Snapshot">
        <span>Snapshot ${esc(R.as_of)}</span>
        <span>Source: ${esc(R.source)}</span>
        <span>Floor ${usd(R.floor_usd)}</span>
        <span>Model ${esc(R.model_version)}</span>
      </div>
    </header>
    <section class="lede" aria-labelledby="lede-h">
      <div>
        <h1 id="lede-h">Which protocol is next to launch?</h1>
        <p>Every pre-token protocol on the watchlist, plus the early radar's other ranked protocols, priced the way the market prices the live-token protocols in the same category. Open any row for its value breakdown and its farm plan.</p>
      </div>
      <div class="facts" role="list">
        <div class="fact" role="listitem"><span>Ranked</span><b>${R.board_size}</b></div>
        <div class="fact" role="listitem"><span>Watchlist</span><b>${R.watchlist_size}</b></div>
        <div class="fact" role="listitem"><span>Early radar</span><b>${R.early_size}</b></div>
        <div class="fact" role="listitem"><span>Top implied value</span><b>${usd(top.implied_value_usd)}</b></div>
      </div>
    </section>
    <div class="controls" role="search">
      <div class="field">
        <label for="q">Search</label>
        <input id="q" type="search" placeholder="Name, slug or category" value="${esc(state.q)}">
      </div>
      <div class="field">
        <label for="category">Category</label>
        <select id="category">
          <option value="">All categories</option>
          ${categories.map((c) => option(c, `${c} (${R.rows.filter((r) => r.category === c).length})`, state.category === c)).join('')}
        </select>
      </div>
      <div class="field">
        <label for="chain">Chain</label>
        <select id="chain">
          <option value="">All chains</option>
          ${chains.map((c) => option(c, c, state.chain === c)).join('')}
        </select>
      </div>
      <div class="field">
        <label for="sort">Sort by</label>
        <select id="sort">
          ${option('rank', 'Implied value', state.sort === 'rank')}
          ${option('tvl', 'TVL', state.sort === 'tvl')}
          ${option('growth', '7-day growth', state.sort === 'growth')}
          ${option('age', 'Age', state.sort === 'age')}
        </select>
      </div>
      <div class="tabs" role="group" aria-label="Protocol set">
        <button type="button" data-tab="pre" aria-pressed="${state.tab === 'pre'}">Pre-token (${R.board_size})</button>
        <button type="button" data-tab="live" aria-pressed="${state.tab === 'live'}">Live token (${R.live_size})</button>
      </div>
      <label class="toggle"><input id="watchlist" type="checkbox"${state.watchlist ? ' checked' : ''}> Watchlist only</label>
      <span class="count" aria-live="polite">${shown} of ${state.tab === 'live' ? R.live_size : R.board_size} shown</span>
    </div>`;

  let tableHtml;
  if (state.tab === 'live') {
    tableHtml = `
    <div class="panel"><div class="table-wrap"><table>
      <caption>The live set: protocols whose token already trades, by market cap, with the market's own price for each. They are the comparables the pre-token board is priced against.</caption>
      <thead><tr><th>#</th><th>Protocol</th><th>Category</th><th class="num">TVL</th><th class="num">Market cap</th><th class="num">Mcap / TVL</th><th class="num">7-day</th></tr></thead>
      <tbody>
        ${live.map((r, i) => {
          const c = change(r.change_7d);
          const mult = r.tvl_usd > 0 && r.mcap_usd ? r.mcap_usd / r.tvl_usd : null;
          return `<tr>
            <td class="num">${i + 1}</td>
            <td class="name"><b>${esc(r.name)}</b><span class="sub">${esc(r.slug)} · ${esc(r.chains.join(', '))}</span></td>
            <td>${esc(r.category || '—')}</td>
            <td class="num">${usd(r.tvl_usd)}</td>
            <td class="num">${usd(r.mcap_usd)}</td>
            <td class="num">${mult === null ? '—' : multiple(mult)}</td>
            <td class="num ${c.cls}">${c.text}</td>
          </tr>`;
        }).join('')}
      </tbody>
    </table></div></div>`;
  } else if (rows.length === 0) {
    tableHtml = `
    <div class="panel"><div class="empty">
      <h2>No protocol matches</h2>
      <p>Try a different search or clear the filters.</p>
      <button class="button primary" type="button" id="clear">Clear filters</button>
    </div></div>`;
  } else {
    tableHtml = `
    <div class="panel"><div class="table-wrap"><table>
      <caption>Ranked by implied value: the snapshot's watchlist, plus the early radar's other ranked protocols. Every row is a pre-token protocol; a token that already trades never appears here.</caption>
      <thead><tr><th>Rank</th><th>Protocol</th><th>Category</th><th class="num">TVL</th><th class="num">Implied value</th><th class="num">Category multiple</th><th class="num">7-day</th><th>Status</th></tr></thead>
      <tbody>
        ${rows.map((r) => {
          const c = change(r.change_7d);
          const bar = Math.max(2, Math.round((r.implied_value_usd / maxImplied) * 100));
          const onWatch = R.watchlist_rows.includes(r.slug);
          return `<tr data-slug="${esc(r.slug)}" data-selected="${state.p === r.slug}">
            <td><span class="rank-badge${r.rank <= 3 ? ' top' : ''}">${r.rank}</span></td>
            <td class="name"><b>${esc(r.name)}</b><span class="sub">${esc(r.slug)} · ${esc(r.chains.join(', '))}${onWatch ? ' · watchlist' : ''}</span></td>
            <td>${esc(r.category || '—')}</td>
            <td class="num">${usd(r.tvl_usd)}</td>
            <td class="num"><span class="implied"><span class="bar" aria-hidden="true"><i style="width:${bar}%"></i></span>${usd(r.implied_value_usd)}</span></td>
            <td class="num">${multiple(r.category_multiple)}</td>
            <td class="num ${c.cls}">${c.text}</td>
            <td><span class="status">Pre-token</span></td>
          </tr>`;
        }).join('')}
      </tbody>
    </table></div></div>`;
  }

  const modelRows = R.category_multiples
    .filter((m) => m.live_count >= R.model.multiple_min_live)
    .slice(0, 10)
    .map((m) => `<tr><td>${esc(m.category)}</td><td class="num">${m.live_count}</td><td class="num">${multiple(m.multiple)}</td></tr>`)
    .join('');

  board.innerHTML = `${head}
    ${tableHtml}
    <section class="panel model" aria-labelledby="model-h">
      <h2 id="model-h">How the radar prices a launch</h2>
      <p class="sub">Implied value = TVL × category multiple × growth × maturity × breadth. The category multiple is the median market-cap / TVL of the live-token protocols in the same category, from this snapshot; a category with fewer than ${R.model.multiple_min_live} live protocols takes the global median. Growth is the 7-day TVL change, clamped to ${R.model.growth_floor}%…${R.model.growth_cap}% and weighted ${R.model.growth_weight}×. Maturity rises from ${R.model.maturity_floor} for a new protocol to 1.00 at ${R.model.maturity_days} days. Breadth adds ${Math.round(R.model.breadth_step * 100)}% per extra chain, up to ${R.model.breadth_max_chains}.</p>
      <p class="formula">implied = TVL × multiple<sub>category</sub> × (1 + clamp(change_7d, ${R.model.growth_floor}, ${R.model.growth_cap}) / 100 × ${R.model.growth_weight}) × (0.6 + min(age, ${R.model.maturity_days}) / ${R.model.maturity_days} × 0.4) × (1 + 0.03 × min(chains − 1, 5))</p>
      <table>
        <caption>Highest category multiples, from the snapshot's own live-token protocols</caption>
        <thead><tr><th>Category</th><th class="num">Live protocols</th><th class="num">Multiple</th></tr></thead>
        <tbody>${modelRows}</tbody>
      </table>
    </section>
    <section class="panel note" aria-labelledby="set-aside-h">
      <h2 id="set-aside-h">What the board sets aside, and why</h2>
      <p>${R.set_aside.wrapped} pre-token protocols are a wrapped, staked or bridged product of a token that already trades — WBTC is Bitcoin on Ethereum, a staked-ETH product is ETH in a staking wrapper — and ${R.set_aside.versioned} are versioned pools of another protocol. They are not protocols waiting on a launch of their own, so they are not ranked. ${R.set_aside.exchange} exchange is set aside for the same reason. The ${R.live_size} largest live-token protocols appear in the Live token view: they are the market the board is priced against, not candidates for it.</p>
    </section>
    <footer class="footer">Token Radar, model ${esc(R.model_version)}. Snapshot ${esc(R.as_of)} from ${esc(R.source)}; ${R.board_size} ranked rows from ${R.rows.length + R.set_aside.wrapped + R.set_aside.versioned + R.set_aside.exchange} pre-token protocols. Implied values are a model's estimate, not a prediction.</footer>
  </div>
  <dialog class="detail" id="detail" aria-labelledby="detail-title"></dialog>`;

  bind();
  if (state.p) openDetail(state.p, false);
}

/** Wire the controls after each render. */
function bind() {
  const q = document.getElementById('q');
  const category = document.getElementById('category');
  const chain = document.getElementById('chain');
  const sort = document.getElementById('sort');
  const watchlist = document.getElementById('watchlist');
  const clear = document.getElementById('clear');
  if (q) q.addEventListener('input', () => { state.q = q.value; writeHash(state); render(); const nq = document.getElementById('q'); if (nq) { nq.focus(); nq.setSelectionRange(nq.value.length, nq.value.length); } });
  if (category) category.addEventListener('change', () => { state.category = category.value; writeHash(state); render(); });
  if (chain) chain.addEventListener('change', () => { state.chain = chain.value; writeHash(state); render(); });
  if (sort) sort.addEventListener('change', () => { state.sort = sort.value; writeHash(state); render(); });
  if (watchlist) watchlist.addEventListener('change', () => { state.watchlist = watchlist.checked; writeHash(state); render(); });
  if (clear) clear.addEventListener('click', () => { state = { q: '', category: '', chain: '', sort: 'rank', tab: 'pre', watchlist: false, p: '' }; writeHash(state); render(); });
  document.querySelectorAll('[data-tab]').forEach((b) => b.addEventListener('click', () => { state.tab = b.getAttribute('data-tab'); state.p = ''; writeHash(state); render(); }));
  document.querySelectorAll('tbody tr[data-slug]').forEach((tr) => tr.addEventListener('click', () => openDetail(tr.getAttribute('data-slug'), true)));
}

/** Open a protocol's detail view: its value breakdown, its comparables, its farm plan. */
function openDetail(slug, push) {
  const row = R.rows.find((r) => r.slug === slug);
  const dialog = document.getElementById('detail');
  if (!row || !dialog) return;
  state.p = slug;
  if (push) writeHash(state);
  const parts = impliedParts(row);
  const steps = farmSteps(row);
  const comps = row.comparables.length > 0
    ? row.comparables.map((c) => `<tr><td>${esc(c.name)}</td><td class="num">${usd(c.mcap_usd)}</td><td class="num">${usd(c.tvl_usd)}</td><td class="num">${multiple(c.multiple)}</td></tr>`).join('')
    : '<tr><td colspan="4">No live-token protocol trades in this category yet — the board uses the global median instead.</td></tr>';
  dialog.innerHTML = `
    <div class="detail-head">
      <div>
        <div class="brand-name">#${row.rank} · ${esc(row.category || 'Pre-token')}</div>
        <h2 id="detail-title">${esc(row.name)}</h2>
        <p class="sub">${esc(row.slug)} · ${esc(row.chains.join(', '))} · listed ${listed(row.listed_at)}${row.age_days !== null ? ` · ${row.age_days} days old` : ''}</p>
      </div>
      <button class="close" type="button" id="detail-close">Close</button>
    </div>
    <section class="detail-section" aria-labelledby="value-h">
      <h3 id="value-h">Implied value: ${usd(row.implied_value_usd)}</h3>
      <div class="equation">
        <div><span>TVL</span><b class="num">${usd(parts.tvl)}</b></div>
        <div><span>Category multiple</span><b class="num">${multiple(parts.multiple)}</b></div>
        <div><span>Growth × maturity × breadth</span><b class="num">${parts.growth.toFixed(2)} × ${parts.maturity.toFixed(2)} × ${parts.breadth.toFixed(2)}</b></div>
      </div>
      <p class="sub" style="margin-top:12px">${usd(parts.tvl)} × ${multiple(parts.multiple)} × ${parts.growth.toFixed(2)} × ${parts.maturity.toFixed(2)} × ${parts.breadth.toFixed(2)} = ${usd(parts.implied)}</p>
    </section>
    <section class="detail-section" aria-labelledby="comps-h">
      <h3 id="comps-h">Priced against: live-token protocols in ${esc(row.category || 'this category')}</h3>
      <table class="comps">
        <thead><tr><th>Protocol</th><th class="num">Market cap</th><th class="num">TVL</th><th class="num">Mcap / TVL</th></tr></thead>
        <tbody>${comps}</tbody>
      </table>
    </section>
    <section class="detail-section" aria-labelledby="farm-h">
      <h3 id="farm-h">Farm plan: ${steps.length} steps</h3>
      <ol class="steps">
        ${steps.map((s) => `<li><b>${esc(s.text)}</b><span class="cost">Cost: ${esc(s.cost)}. Time: ${esc(s.time)}.</span></li>`).join('')}
      </ol>
      <p class="sub" style="margin-top:12px">The plan is derived from this protocol's own record. Never pay to claim an airdrop, and never send funds to an address a post gives you.</p>
    </section>`;
  if (!dialog.open) dialog.showModal();
  document.getElementById('detail-close').addEventListener('click', () => { dialog.close(); state.p = ''; writeHash(state); render(); });
  dialog.addEventListener('close', () => { if (state.p) { state.p = ''; writeHash(state); render(); } }, { once: true });
}

window.addEventListener('hashchange', () => { state = readHash(); render(); });
render();
