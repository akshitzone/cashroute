(function () {
  const tabs = document.querySelectorAll('.tab');
  const loginForm = document.getElementById('loginForm');
  const signupForm = document.getElementById('signupForm');

  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      tabs.forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      const which = tab.dataset.tab;
      loginForm.classList.toggle('hidden', which !== 'login');
      signupForm.classList.toggle('hidden', which !== 'signup');
    });
  });

  function showMsg(el, text, type) {
    el.textContent = text;
    el.className = 'form-msg ' + type;
  }

  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const msg = document.getElementById('loginMsg');
    msg.className = 'form-msg';
    const fd = new FormData(loginForm);
    const submitBtn = loginForm.querySelector('button[type="submit"]');
    submitBtn.disabled = true;
    try {
      const data = await CashRoute.request('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ username: fd.get('username'), password: fd.get('password') })
      });
      CashRoute.setToken(data.token);
      window.location.reload();
    } catch (err) {
      showMsg(msg, err.message, 'error');
    } finally {
      submitBtn.disabled = false;
    }
  });

  signupForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const msg = document.getElementById('signupMsg');
    msg.className = 'form-msg';
    const fd = new FormData(signupForm);
    const submitBtn = signupForm.querySelector('button[type="submit"]');
    submitBtn.disabled = true;
    try {
      const data = await CashRoute.request('/api/auth/signup', {
        method: 'POST',
        body: JSON.stringify({ username: fd.get('username'), password: fd.get('password'), pin: fd.get('pin') })
      });
      CashRoute.setToken(data.token);
      window.location.reload();
    } catch (err) {
      showMsg(msg, err.message, 'error');
    } finally {
      submitBtn.disabled = false;
    }
  });

  document.getElementById('logoutBtn').addEventListener('click', CashRoute.logout);

  async function init() {
    const token = CashRoute.getToken();
    if (!token) return; // stay on logged-out view

    try {
      const me = await CashRoute.request('/api/wallet/me');
      document.getElementById('loggedOutHero').classList.add('hidden');
      document.getElementById('accountOverview').classList.remove('hidden');
      document.getElementById('logoutBtn').classList.remove('hidden');
      document.getElementById('welcomeText').textContent = 'Welcome back, ' + me.username;
      document.getElementById('ovBalance').textContent = CashRoute.formatINR(me.balance);
      document.getElementById('ovAddress').textContent = me.wallet_address;

      document.getElementById('ovCopyBtn').addEventListener('click', () => {
        navigator.clipboard.writeText(me.wallet_address).then(() => {
          const btn = document.getElementById('ovCopyBtn');
          btn.textContent = 'Copied';
          btn.classList.add('copied');
          setTimeout(() => { btn.textContent = 'Copy'; btn.classList.remove('copied'); }, 1500);
        });
      });
    } catch (err) {
      CashRoute.clearToken();
    }
  }

  init();
})();
