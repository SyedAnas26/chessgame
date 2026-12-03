(function () {
    if (window.lpNotice) return;

    var style = document.createElement('style');
    style.textContent = [
        '.lp-notices{position:fixed;z-index:4000;top:88px;right:18px;display:flex;flex-direction:column;gap:10px;width:min(360px,calc(100% - 28px));pointer-events:none}',
        '.lp-notice{pointer-events:auto;display:grid;grid-template-columns:auto 1fr auto;gap:12px;align-items:center;padding:14px 12px 14px 14px;border-radius:18px;background:#fff;color:#182720;border:1px solid rgba(16,39,31,.08);box-shadow:0 18px 50px rgba(16,39,31,.16);font:650 14px/1.35 Inter,ui-sans-serif,system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;animation:lp-notice-in .38s cubic-bezier(.2,.72,.25,1) both}',
        '.lp-notice-mark{width:10px;height:10px;border-radius:50%;background:#d6f278;box-shadow:0 0 0 5px rgba(214,242,120,.4)}',
        '.lp-notice.warn .lp-notice-mark{background:#e3a15a;box-shadow:0 0 0 5px rgba(227,161,90,.28)}',
        '.lp-notice.success .lp-notice-mark{background:#7dbb4a;box-shadow:0 0 0 5px rgba(125,187,74,.25)}',
        '.lp-notice-close{width:28px;height:28px;border:0;border-radius:50%;background:transparent;color:#6b7971;font-size:18px;line-height:1;cursor:pointer}',
        '.lp-notice-close:hover{background:#f4f5ef;color:#182720}',
        '.lp-shade{position:fixed;inset:0;z-index:4100;display:grid;place-items:center;padding:24px;background:rgba(16,39,31,.46);backdrop-filter:blur(8px)}',
        '.lp-dialog{width:min(400px,100%);padding:22px 22px 16px;border-radius:22px;background:#fff;color:#182720;box-shadow:0 30px 80px rgba(0,0,0,.28);font:650 15px/1.4 Inter,ui-sans-serif,system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;animation:lp-notice-in .28s cubic-bezier(.2,.72,.25,1) both}',
        '.lp-dialog p{margin:0 0 18px;font-size:18px;font-weight:650;letter-spacing:-.03em}',
        '.lp-dialog-actions{display:flex;justify-content:flex-end;gap:8px}',
        '.lp-dialog button{border:0;border-radius:999px;padding:10px 16px;font:700 13px/1 inherit;cursor:pointer}',
        '.lp-dialog-no{background:transparent;color:#6b7971}',
        '.lp-dialog-no:hover{background:#f4f5ef;color:#182720}',
        '.lp-dialog-yes{background:#10271f;color:#d6f278}',
        '.lp-dialog-yes:hover{background:#183a2e}',
        '@keyframes lp-notice-in{from{opacity:0;transform:translateY(-10px) scale(.98)}to{opacity:1;transform:none}}',
        '@media (prefers-reduced-motion:reduce){.lp-notice,.lp-dialog{animation:none}}'
    ].join('');
    document.head.appendChild(style);

    var stack = document.createElement('div');
    stack.className = 'lp-notices';
    stack.setAttribute('aria-live', 'polite');

    function mountStack() {
        if (!stack.parentNode) document.body.appendChild(stack);
    }

    var known = {
        'signed-out': {text: 'You’re signed out.', tone: 'success'},
        'bad-login': {text: 'That user ID or password doesn’t match.', tone: 'warn'},
        created: {text: 'Account created. Sign in to play.', tone: 'success'},
        'wrong-game': {text: 'That game isn’t available on this account.', tone: 'warn'},
        rejoin: {text: 'That match needs to be joined again from the invite.', tone: 'warn'}
    };

    window.lpNotice = function (message, tone) {
        if (!message) return;
        mountStack();
        var card = document.createElement('div');
        card.className = 'lp-notice' + (tone ? ' ' + tone : '');
        card.setAttribute('role', 'status');
        var mark = document.createElement('span');
        mark.className = 'lp-notice-mark';
        mark.setAttribute('aria-hidden', 'true');
        var text = document.createElement('span');
        text.textContent = message;
        var close = document.createElement('button');
        close.className = 'lp-notice-close';
        close.type = 'button';
        close.setAttribute('aria-label', 'Dismiss');
        close.textContent = '×';
        card.appendChild(mark);
        card.appendChild(text);
        card.appendChild(close);
        stack.appendChild(card);

        var timer;
        function dismiss() {
            clearTimeout(timer);
            card.remove();
        }
        close.addEventListener('click', dismiss);
        function arm() {
            clearTimeout(timer);
            timer = setTimeout(dismiss, tone === 'warn' ? 4600 : 3400);
        }
        arm();
        card.addEventListener('mouseenter', function () { clearTimeout(timer); });
        card.addEventListener('mouseleave', arm);
    };

    var confirmQueue = Promise.resolve();
    window.lpConfirm = function (message, options) {
        options = options || {};
        var task = confirmQueue.then(function () {
            return new Promise(function (resolve) {
                var shade = document.createElement('div');
                shade.className = 'lp-shade';
                var dialog = document.createElement('div');
                dialog.className = 'lp-dialog';
                dialog.setAttribute('role', 'dialog');
                dialog.setAttribute('aria-modal', 'true');
                var copy = document.createElement('p');
                copy.textContent = message;
                var actions = document.createElement('div');
                actions.className = 'lp-dialog-actions';
                var no = document.createElement('button');
                no.className = 'lp-dialog-no';
                no.type = 'button';
                no.textContent = options.cancel || 'Not now';
                var yes = document.createElement('button');
                yes.className = 'lp-dialog-yes';
                yes.type = 'button';
                yes.textContent = options.confirm || 'Yes';
                actions.appendChild(no);
                actions.appendChild(yes);
                dialog.appendChild(copy);
                dialog.appendChild(actions);
                shade.appendChild(dialog);
                document.body.appendChild(shade);

                function finish(answer) {
                    document.removeEventListener('keydown', onKey);
                    shade.remove();
                    resolve(answer);
                }
                function onKey(event) {
                    if (event.key === 'Escape') finish(false);
                    if (event.key === 'Enter') finish(true);
                }
                no.addEventListener('click', function () { finish(false); });
                yes.addEventListener('click', function () { finish(true); });
                shade.addEventListener('click', function (event) {
                    if (event.target === shade) finish(false);
                });
                document.addEventListener('keydown', onKey);
                yes.focus();
            });
        });
        confirmQueue = task.then(function () {}, function () {});
        return task;
    };

    function showQueryNotice() {
        var params = new URLSearchParams(location.search);
        var item = known[params.get('notice')];
        if (!item) return;
        window.lpNotice(item.text, item.tone);
        params.delete('notice');
        var next = location.pathname + (params.toString() ? '?' + params.toString() : '') + location.hash;
        history.replaceState(null, '', next);
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', showQueryNotice);
    else showQueryNotice();
})();
