(function () {
  CashRoute.requireAuth();

  document.getElementById('logoutBtn').addEventListener('click', CashRoute.logout);

  const toAddressInput = document.getElementById('toAddress');
  const resolveStatus = document.getElementById('resolveStatus');
  const transferForm = document.getElementById('transferForm');
  const transferMsg = document.getElementById('transferMsg');
  const sendBtn = document.getElementById('sendBtn');

  let resolveTimer = null;

  async function loadMe() {
    try {
      const me = await CashRoute.request('/api/wallet/me');
      document.getElementById('balanceValue').textContent = CashRoute.formatINR(me.balance);
      document.getElementById('myAddress').textContent = me.wallet_address;
    } catch (err) {
      CashRoute.clearToken();
      window.location.href = 'index.html';
    }
  }

  async function loadHistory() {
    try {
      const data = await CashRoute.request('/api/wallet/transactions');
      const list = document.getElementById('txList');
      if (!data.transactions.length) {
        list.innerHTML = '<li class="empty-state">No transactions yet. Send or receive funds to see them here.</li>';
        return;
      }
      list.innerHTML = data.transactions.map(tx => {
        const sign = tx.direction === 'sent' ? '−' : '+';
        const verb = tx.direction === 'sent' ? 'To' : 'From';
        const glyph = tx.direction === 'sent' ? '↑' : '↓';
        return `
          <li class="tx-item">
            <div class="tx-left">
              <div class="tx-icon ${tx.direction}">${glyph}</div>
              <div class="tx-info">
                <div class="tx-title">${verb} ${escapeHtml(tx.counterparty)}</div>
                <div class="tx-sub">${escapeHtml(tx.counterparty_address)} · ${CashRoute.timeAgo(tx.timestamp)}</div>
              </div>
            </div>
            <div class="tx-amount ${tx.direction}">${sign} ₹${CashRoute.formatINR(tx.amount)}</div>
          </li>`;
      }).join('');
    } catch (err) {
      // silent fail on poll
    }
  }

  function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  toAddressInput.addEventListener('input', () => {
    clearTimeout(resolveTimer);
    const val = toAddressInput.value.trim();
    resolveStatus.textContent = '';
    resolveStatus.className = 'resolve-status';
    if (!val) return;
    resolveTimer = setTimeout(async () => {
      try {
        const data = await CashRoute.request('/api/wallet/resolve?address=' + encodeURIComponent(val));
        resolveStatus.textContent = '✓ Sending to ' + data.username;
        resolveStatus.className = 'resolve-status ok';
      } catch (err) {
        resolveStatus.textContent = err.message;
        resolveStatus.className = 'resolve-status bad';
      }
    }, 400);
  });

  transferForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    transferMsg.className = 'form-msg';
    sendBtn.disabled = true;
    sendBtn.textContent = 'Sending…';

    const fd = new FormData(transferForm);
    try {
      const data = await CashRoute.request('/api/wallet/transfer', {
        method: 'POST',
        body: JSON.stringify({
          to_address: fd.get('to_address'),
          amount: fd.get('amount'),
          pin: fd.get('pin')
        })
      });
      transferMsg.textContent = `Sent successfully to ${data.sent_to}.`;
      transferMsg.className = 'form-msg success';
      transferForm.reset();
      resolveStatus.textContent = '';
      document.getElementById('balanceValue').textContent = CashRoute.formatINR(data.balance);
      loadHistory();
    } catch (err) {
      transferMsg.textContent = err.message;
      transferMsg.className = 'form-msg error';
    } finally {
      sendBtn.disabled = false;
      sendBtn.textContent = 'Send funds';
    }
  });

  loadMe();
  loadHistory();
  setInterval(loadMe, 5000);
  setInterval(loadHistory, 5000);
})();
