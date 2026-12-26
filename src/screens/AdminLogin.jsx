'use client';
import View from '@/views/AdminLogin.view';
import { Screen } from '@/ui/dc';
import { api, copyText, loadQr, qrCells, rnd, waxPath } from '@/ui/kit';
import { dropStep, loadStep, saveStep } from '@/ui/step';
import { emailProblem, normalizeEmail } from '@/lib/email';

const KEY = 'hyStudio';

const digitsOf = (t) => t.replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))).replace(/[^0-9]/g, '').slice(0, 6);

/**
 * Studio sign-in, two steps: a code by email, then a code from an authenticator app (set up the first time).
 * The answer to the first step is the same for addresses that are not on the team.
 */
export default class AdminLogin extends Screen {
  static View = View;

  constructor(p) {
    super(p);
    this.state = { step: 'email', mail: '', code: '', app: '', useRec: false, setup: null, qr: null, codes: [], saved: false, err: '', busy: false, name: '' };
    this.stars = [];
    for (let i = 0; i < 50; i++) {
      const z = 1 + rnd(i) * 2;
      this.stars.push({ key: i, st: `position:absolute;left:${(rnd(i + 50) * 100).toFixed(1)}%;top:${(rnd(i + 90) * 100).toFixed(1)}%;width:${z.toFixed(1)}px;height:${z.toFixed(1)}px;border-radius:50%;background:#FFFFFF;animation:tw ${(2 + rnd(i + 7) * 3).toFixed(1)}s ease-in-out ${(rnd(i + 3) * 3).toFixed(1)}s infinite` });
    }
  }

  componentDidMount() {
    api.signedOut = () => { dropStep(KEY); this.setState({ step: 'email', code: '', app: '' }); };
    this.resume();
  }

  /** Back from the authenticator app and the phone reloaded the page, or opened from a link while already signed in: carry on from there. */
  async resume() {
    const o = loadStep(KEY);
    if (o) this.setState({ step: 'otp', mail: o.mail });
    const r = await api.post('/studio/pass').catch(() => null);
    if (!r?.next || this.gone || this.state.busy || !['email', 'otp'].includes(this.state.step)) return;
    if (r.next !== 'in') { await this.second(r); return; }
    // If the Studio sends them straight back here, the sign-in page stays instead of going round in circles.
    const before = loadStep(KEY + 'In');
    if (before && Date.now() - before.t < 10_000) return;
    saveStep(KEY + 'In', {});
    window.location.replace('/studio');
  }

  /** The authenticator step, with the QR when the app is not set up yet. */
  async second(r) {
    dropStep(KEY);
    this.setState({ step: r.next, setup: r.next === 'setup' ? r : null, app: '', code: '', useRec: false });
    if (r.next === 'setup') this.setState({ qr: qrCells(r.uri, await loadQr()) });
  }

  componentWillUnmount() { this.gone = true; api.signedOut = null; }

  async run(fn) {
    if (this.state.busy) return;
    this.setState({ busy: true, err: '' });
    try {
      await fn();
    } catch (e) {
      this.setState({ err: e.message });
    }
    this.setState({ busy: false });
  }

  renderVals() {
    const s = this.state;
    const set = (o) => this.setState(o);
    const boxes = [];
    for (let b = 0; b < 6; b++) { const on = b === s.code.length; boxes.push({ key: b, v: s.code.charAt(b), st: `width:52px;height:62px;border-radius:999px;display:flex;align-items:center;justify-content:center;font-size:24px;font-weight:700;background:#FFFFFF;border:1px solid ${on ? '#0E97AE' : 'rgba(10,42,67,.16)'};box-shadow:${on ? '0 0 0 5px rgba(14,151,174,.14)' : 'none'}` }); }
    const send = () => {
      const mail = normalizeEmail(s.mail);
      const bad = emailProblem(mail);
      if (bad) return set({ mail, err: bad });
      return this.run(async () => { await api.post('/studio/login', { email: mail }); saveStep(KEY, { mail }); set({ mail, step: 'otp', code: '' }); });
    };
    const verify = () => {
      if (s.code.length !== 6) return;
      this.run(async () => {
        await this.second(await api.post('/studio/verify', { email: s.mail.trim(), code: s.code }));
      });
    };
    const confirm = () => { if (s.app.length >= 6) this.run(async () => { const r = await api.post('/studio/mfa', { code: s.app }); set({ name: r.name, codes: r.codes, step: r.codes.length ? 'codes' : 'in' }); }); };
    return {
      wax: waxPath(1.3), stars: this.stars, boxes, busy: s.busy, isEmail: s.step === 'email', isOtp: s.step === 'otp', isSetup: s.step === 'setup', isApp: s.step === 'code', isCodes: s.step === 'codes', isIn: s.step === 'in', name: s.name, mail: s.mail, onMail: (e) => set({ mail: e.target.value, err: '' }), mailErr: Boolean(s.err), mailErrTx: s.err, codeErr: s.err,
      send, mailKey: (e) => { if (e.key === 'Enter') send(); },
      code: s.code, onCode: (e) => set({ code: digitsOf(e.target.value), err: '' }), codeKey: (e) => { if (e.key === 'Enter') verify(); }, verify, back: () => { dropStep(KEY); set({ step: 'email', code: '', app: '', err: '' }); },
      qr: s.qr?.cells || [], qrBox: `0 0 ${s.qr?.n || 25} ${s.qr?.n || 25}`, secret: s.setup?.secret.replace(/(.{4})/g, '$1 ').trim() || '',
      app: s.app, onApp: (e) => set({ app: s.useRec ? e.target.value.slice(0, 14) : digitsOf(e.target.value), err: '' }), appKey: (e) => { if (e.key === 'Enter') confirm(); }, confirm, useRec: s.useRec, togRec: () => set({ useRec: !s.useRec, app: '', err: '' }), recL: s.useRec ? 'عندي تطبيق التحقق' : 'ضاع جوالي؟ استخدم رمز احتياطي', appPh: s.useRec ? 'xxxxx-xxxxx' : '••••••', appNote: s.useRec ? 'اكتب واحد من الرموز الاحتياطية اللي حفظتها. كل رمز يشتغل مرة وحدة' : 'افتح تطبيق التحقق في جوالك واكتب الرمز اللي يظهر لـ Hayyak Studio',
      codes: s.codes, copyCodes: () => { copyText(s.codes.join('\n')); set({ saved: true }); }, copyL: s.saved ? 'تم النسخ ✓' : 'انسخها', done: () => set({ step: 'in', codes: [] }), enter: () => { dropStep(KEY + 'In'); window.location.assign('/studio'); },
    };
  }
}
