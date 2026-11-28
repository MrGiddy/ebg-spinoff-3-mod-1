import HCaptcha from '@hcaptcha/react-hcaptcha';
import { AlertCircle, ArrowRight, CheckCircle2, Copy, Loader2, MessageSquare, ShieldCheck } from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';
import { CONTACT_INFO, SOCIAL_LINKS } from '../constants';
import { useToast } from '../context/ToastContext';
import RevealOnScroll from './RevealOnScroll';

const WEB3FORMS_ENDPOINT = 'https://api.web3forms.com/submit';
const WEB3FORMS_HCAPTCHA_SITEKEY = '50b2fe65-b00b-4b9e-ad62-3ba471098be2';
const TARGET_RECIPIENT_EMAIL = 'bingiddy6@gmail.com';
const MIN_DWELL_MS = 2500;
const COOLDOWN_SECONDS = 30;
const COOLDOWN_STORAGE_KEY = 'earthbinders_contact_cooldown_until';
const MAX_MESSAGE_LENGTH = 3000;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

interface ContactFormData {
  name: string;
  email: string;
  subject: string;
  message: string;
}

interface FormStatus {
  type: 'success' | 'error';
  message: string;
}

const sanitizeSingleLine = (value: string): string =>
  value
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const sanitizeMessageBody = (value: string): string =>
  value
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim();

const readStoredCooldownRemaining = (): number => {
  try {
    const raw = window.sessionStorage.getItem(COOLDOWN_STORAGE_KEY);
    if (!raw) return 0;
    const until = Number(raw);
    if (!Number.isFinite(until)) return 0;
    return Math.max(0, Math.ceil((until - Date.now()) / 1000));
  } catch {
    return 0;
  }
};

const writeStoredCooldown = (seconds: number): void => {
  try {
    window.sessionStorage.setItem(
      COOLDOWN_STORAGE_KEY,
      String(Date.now() + seconds * 1000)
    );
  } catch {
    // Ignore storage restriction errors in sandboxed iframes
  }
};

export default function Contact() {
  const { showToast } = useToast();
  const [formData, setFormData] = useState<ContactFormData>({
    name: '',
    email: '',
    subject: '',
    message: '',
  });
  const [botcheck, setBotcheck] = useState(false);
  const [decoyWebsite, setDecoyWebsite] = useState('');
  const [captchaToken, setCaptchaToken] = useState<string>('');
  const [focusedField, setFocusedField] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formStatus, setFormStatus] = useState<FormStatus | null>(null);
  const [cooldownSeconds, setCooldownSeconds] = useState<number>(() =>
    typeof window !== 'undefined' ? readStoredCooldownRemaining() : 0
  );

  const formLoadedAtRef = useRef<number>(Date.now());
  const hCaptchaRef = useRef<HCaptcha | null>(null);

  useEffect(() => {
    if (cooldownSeconds <= 0) return;

    const timer = window.setInterval(() => {
      setCooldownSeconds(prev => (prev <= 1 ? 0 : prev - 1));
    }, 1000);

    return () => window.clearInterval(timer);
  }, [cooldownSeconds]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    if (formStatus?.type === 'error') {
      setFormStatus(null);
    }
  };

  const handleFocus = (name: string) => setFocusedField(name);
  const handleBlur = () => setFocusedField(null);

  const resetCaptchaWidget = () => {
    setCaptchaToken('');
    try {
      hCaptchaRef.current?.resetCaptcha();
    } catch {
      // Ignore if widget is not yet ready
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    setFormStatus(null);

    // Silent honeypot trap: abort cleanly without network call or probing hints
    if (botcheck || decoyWebsite.trim().length > 0) {
      setFormData({ name: '', email: '', subject: '', message: '' });
      setBotcheck(false);
      setDecoyWebsite('');
      resetCaptchaWidget();
      setFormStatus({
        type: 'success',
        message: 'Message received. Thank you for reaching out.',
      });
      return;
    }

    if (cooldownSeconds > 0) {
      const msg = `Please wait ${cooldownSeconds}s before sending another message.`;
      setFormStatus({ type: 'error', message: msg });
      showToast(msg, 'info');
      return;
    }

    if (Date.now() - formLoadedAtRef.current < MIN_DWELL_MS) {
      const msg = 'Please take a moment to review your details before submitting.';
      setFormStatus({ type: 'error', message: msg });
      showToast(msg, 'error');
      return;
    }

    const cleanName = sanitizeSingleLine(formData.name);
    const cleanEmail = sanitizeSingleLine(formData.email).toLowerCase();
    const cleanSubject = sanitizeSingleLine(formData.subject);
    const cleanMessage = sanitizeMessageBody(formData.message);

    if (cleanName.length < 2 || cleanName.length > 100) {
      const msg = 'Please enter your full name (2 to 100 characters).';
      setFormStatus({ type: 'error', message: msg });
      showToast(msg, 'error');
      return;
    }

    if (!EMAIL_PATTERN.test(cleanEmail) || cleanEmail.length > 254) {
      const msg = 'Please enter a valid email address.';
      setFormStatus({ type: 'error', message: msg });
      showToast(msg, 'error');
      return;
    }

    if (cleanSubject.length > 200) {
      const msg = 'Subject must be 200 characters or fewer.';
      setFormStatus({ type: 'error', message: msg });
      showToast(msg, 'error');
      return;
    }

    if (cleanMessage.length < 10 || cleanMessage.length > MAX_MESSAGE_LENGTH) {
      const msg = `Please enter a message between 10 and ${MAX_MESSAGE_LENGTH} characters.`;
      setFormStatus({ type: 'error', message: msg });
      showToast(msg, 'error');
      return;
    }

    if (!captchaToken) {
      const msg = 'Please complete the human verification checkbox before sending.';
      setFormStatus({ type: 'error', message: msg });
      showToast(msg, 'error');
      return;
    }

    const accessKey = import.meta.env.VITE_WEB3FORMS_ACCESS_KEY?.trim();
    if (!accessKey) {
      const msg = `Email delivery is not configured yet. Set VITE_WEB3FORMS_ACCESS_KEY for ${TARGET_RECIPIENT_EMAIL} in your environment settings.`;
      setFormStatus({ type: 'error', message: msg });
      showToast(msg, 'error');
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await fetch(WEB3FORMS_ENDPOINT, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          access_key: accessKey,
          from_name: 'Earthbinders Website Contact',
          name: cleanName,
          email: cleanEmail,
          replyto: cleanEmail,
          subject: cleanSubject
            ? `[Earthbinders Contact] ${cleanSubject}`
            : '[Earthbinders Contact] New Project Inquiry',
          message: cleanMessage,
          botcheck: false,
          'h-captcha-response': captchaToken,
        }),
      });

      const result = (await response.json().catch(() => null)) as {
        success?: boolean;
        message?: string;
      } | null;

      if (!response.ok || !result?.success) {
        const errMessage =
          result?.message ||
          'Unable to deliver your message right now. Please try again.';
        setFormStatus({ type: 'error', message: errMessage });
        showToast(errMessage, 'error');
        resetCaptchaWidget();
        return;
      }

      setFormData({ name: '', email: '', subject: '', message: '' });
      formLoadedAtRef.current = Date.now();
      resetCaptchaWidget();
      writeStoredCooldown(COOLDOWN_SECONDS);
      setCooldownSeconds(COOLDOWN_SECONDS);

      const successMsg = 'Message sent successfully! We will get back to you soon.';
      setFormStatus({ type: 'success', message: successMsg });
      showToast(successMsg, 'success');
    } catch {
      const errMessage =
        'Network error while sending your message. Please check your connection and try again.';
      setFormStatus({ type: 'error', message: errMessage });
      showToast(errMessage, 'error');
      resetCaptchaWidget();
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCopy = (text: string, type: string) => {
    if (type !== 'email' && type !== 'phone') return;
    
    navigator.clipboard.writeText(text).then(() => {
      showToast(`${type === 'email' ? 'Email' : 'Phone number'} copied to clipboard`, 'info');
    }).catch(() => {
        showToast('Failed to copy to clipboard', 'error');
    });
  };

  return (
    <section className="py-20 md:py-28 bg-light relative overflow-x-clip">
      {/* Decorative background elements */}
      <div className="absolute top-0 left-0 w-full h-64 bg-gradient-to-b from-gray-200/50 to-transparent pointer-events-none"></div>

      <div className="container mx-auto px-4 max-w-7xl relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-20">
          
          {/* Contact Information Column */}
          <div className="lg:col-span-5">
            <RevealOnScroll direction="left">
              <div className="sticky top-28">
                <h2 className="text-3xl font-heading font-bold text-primaryDark mb-6">
                  Information & <br /> Connect
                </h2>
                <p className="text-textLight text-lg mb-10 leading-relaxed">
                  We're always interested in discussing new projects, creative ideas or opportunities to be part of your vision.
                </p>
                
                <div className="space-y-8">
                  {CONTACT_INFO.map((info) => (
                    <div key={info.id} className="flex items-start group">
                      <div className="w-14 h-14 rounded-2xl bg-white shadow-sm flex items-center justify-center shrink-0 mr-6 text-primaryDark group-hover:bg-primaryDark group-hover:text-white transition-all duration-300 border border-gray-100">
                        <info.icon size={26} aria-hidden="true" />
                      </div>
                      <div className="min-w-0">
                        <h3 className="text-lg font-bold text-primaryDark mb-2">
                          {info.title}
                        </h3>
                        <div className="text-textLight/90 font-medium">
                          {info.lines.map((line, i) => {
                            const isCopyable = info.id === 'email' || info.id === 'phone';
                            return (
                              <p 
                                key={i}
                                onClick={() => isCopyable && handleCopy(line, info.id)}
                                className={`relative w-fit max-w-full break-words py-0.5 ${isCopyable ? 'cursor-pointer hover:text-secondary transition-colors flex items-center gap-2' : ''}`}
                                title={isCopyable ? "Click to copy" : ""}
                              >
                                {line}
                                {isCopyable && (
                                  <Copy size={14} className="opacity-0 group-hover:opacity-40 transition-opacity" />
                                )}
                              </p>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="mt-12 pt-10 border-t border-gray-200">
                   <h4 className="text-sm font-bold uppercase tracking-widest text-textLight mb-6">Follow Us</h4>
                   <div className="flex gap-4">
                      {SOCIAL_LINKS.map(social => (
                        <a 
                          key={social.id}
                          href={social.href}
                          className="w-10 h-10 rounded-full bg-white shadow-sm flex items-center justify-center text-primaryDark hover:bg-secondary hover:text-dark hover:-translate-y-1 transition-all duration-300 border border-gray-100"
                          aria-label={`Follow on ${social.id}`}
                        >
                           <social.icon size={18} />
                        </a>
                      ))}
                   </div>
                </div>
              </div>
            </RevealOnScroll>
          </div>

          {/* Contact Form Column */}
          <div className="lg:col-span-7">
            <RevealOnScroll direction="right" delay={200}>
              <div className="bg-white p-8 md:p-12 rounded-3xl shadow-xl border border-white/50 relative overflow-hidden">
                {/* Decorative blob */}
                <div className="absolute -top-24 -right-24 w-64 h-64 bg-primary/5 rounded-full blur-3xl pointer-events-none"></div>
                
                <div className="relative z-10">
                  <div className="mb-8 flex items-center gap-3">
                     <MessageSquare className="text-secondary" size={28} />
                     <h3 className="text-2xl font-heading font-bold text-primaryDark">Send a Message</h3>
                  </div>
                  
                  <form onSubmit={handleSubmit} className="space-y-6">
                    {/* Web3Forms Botcheck Honeypot */}
                    <input
                      type="checkbox"
                      name="botcheck"
                      checked={botcheck}
                      onChange={e => setBotcheck(e.target.checked)}
                      tabIndex={-1}
                      autoComplete="off"
                      aria-hidden="true"
                      className="hidden"
                    />
                    <div className="absolute -left-[9999px] top-auto w-px h-px overflow-hidden opacity-0 pointer-events-none" aria-hidden="true">
                      <label htmlFor="company_url">Company Website</label>
                      <input
                        id="company_url"
                        type="text"
                        name="company_url"
                        value={decoyWebsite}
                        onChange={e => setDecoyWebsite(e.target.value)}
                        tabIndex={-1}
                        autoComplete="off"
                      />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="group">
                        <label 
                          htmlFor="name" 
                          className={`block text-sm font-semibold mb-2 transition-colors ${focusedField === 'name' ? 'text-primaryDark' : 'text-textLight'}`}
                        >
                          Full Name
                        </label>
                        <input 
                          id="name"
                          type="text" 
                          name="name"
                          value={formData.name}
                          onChange={handleChange}
                          onFocus={() => handleFocus('name')}
                          onBlur={handleBlur}
                          placeholder="John Doe"
                          required
                          minLength={2}
                          maxLength={100}
                          autoComplete="name"
                          className="w-full px-5 py-4 bg-gray-50 border border-gray-200 rounded-xl text-text focus:outline-none focus:bg-white focus:border-primary focus:ring-4 focus:ring-primary/5 transition-all duration-300 placeholder:text-gray-400"
                        />
                      </div>
                      <div>
                        <label 
                          htmlFor="email" 
                          className={`block text-sm font-semibold mb-2 transition-colors ${focusedField === 'email' ? 'text-primaryDark' : 'text-textLight'}`}
                        >
                          Email Address
                        </label>
                        <input 
                          id="email"
                          type="email" 
                          name="email"
                          value={formData.email}
                          onChange={handleChange}
                          onFocus={() => handleFocus('email')}
                          onBlur={handleBlur}
                          placeholder="john@company.com"
                          required
                          maxLength={254}
                          autoComplete="email"
                          className="w-full px-5 py-4 bg-gray-50 border border-gray-200 rounded-xl text-text focus:outline-none focus:bg-white focus:border-primary focus:ring-4 focus:ring-primary/5 transition-all duration-300 placeholder:text-gray-400"
                        />
                      </div>
                    </div>
                    
                    <div>
                      <label 
                        htmlFor="subject" 
                        className={`block text-sm font-semibold mb-2 transition-colors ${focusedField === 'subject' ? 'text-primaryDark' : 'text-textLight'}`}
                      >
                        Subject
                      </label>
                      <input 
                        id="subject"
                        type="text" 
                        name="subject"
                        value={formData.subject}
                        onChange={handleChange}
                        onFocus={() => handleFocus('subject')}
                        onBlur={handleBlur}
                        placeholder="How can we help?"
                        maxLength={200}
                        className="w-full px-5 py-4 bg-gray-50 border border-gray-200 rounded-xl text-text focus:outline-none focus:bg-white focus:border-primary focus:ring-4 focus:ring-primary/5 transition-all duration-300 placeholder:text-gray-400"
                      />
                    </div>
                    
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <label 
                          htmlFor="message" 
                          className={`block text-sm font-semibold transition-colors ${focusedField === 'message' ? 'text-primaryDark' : 'text-textLight'}`}
                        >
                          Message
                        </label>
                        <span className="text-xs text-textLight/70 tabular-nums">
                          {formData.message.length}/{MAX_MESSAGE_LENGTH}
                        </span>
                      </div>
                      <textarea 
                        id="message"
                        name="message"
                        value={formData.message}
                        onChange={handleChange}
                        onFocus={() => handleFocus('message')}
                        onBlur={handleBlur}
                        placeholder="Tell us about your project requirements..."
                        required
                        minLength={10}
                        maxLength={MAX_MESSAGE_LENGTH}
                        rows={6}
                        className="w-full px-5 py-4 bg-gray-50 border border-gray-200 rounded-xl text-text focus:outline-none focus:bg-white focus:border-primary focus:ring-4 focus:ring-primary/5 transition-all duration-300 resize-y placeholder:text-gray-400"
                      ></textarea>
                    </div>

                    {/* Spam Protection: Server-Verified hCaptcha */}
                    <div className="space-y-2">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-textLight">
                        <ShieldCheck size={15} className="text-primary" aria-hidden="true" />
                        <span>Spam Protection Verification</span>
                      </div>
                      <div className="overflow-x-auto py-1">
                        <HCaptcha
                          sitekey={WEB3FORMS_HCAPTCHA_SITEKEY}
                          reCaptchaCompat={false}
                          onVerify={token => {
                            setCaptchaToken(token);
                            if (formStatus?.type === 'error') {
                              setFormStatus(null);
                            }
                          }}
                          onExpire={() => setCaptchaToken('')}
                          onError={() => {
                            setCaptchaToken('');
                            setFormStatus({
                              type: 'error',
                              message: 'Verification widget failed to load. Please refresh or retry.',
                            });
                          }}
                          ref={hCaptchaRef}
                        />
                      </div>
                    </div>

                    {formStatus && (
                      <div
                        role={formStatus.type === 'error' ? 'alert' : 'status'}
                        className={`flex items-start gap-2.5 p-4 rounded-xl border text-sm font-medium ${
                          formStatus.type === 'success'
                            ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                            : 'bg-red-50 border-red-200 text-red-800'
                        }`}
                      >
                        {formStatus.type === 'success' ? (
                          <CheckCircle2 size={18} className="shrink-0 mt-0.5 text-emerald-600" aria-hidden="true" />
                        ) : (
                          <AlertCircle size={18} className="shrink-0 mt-0.5 text-red-600" aria-hidden="true" />
                        )}
                        <span>{formStatus.message}</span>
                      </div>
                    )}
                    
                    <div className="pt-2">
                      <button 
                        type="submit" 
                        disabled={isSubmitting || cooldownSeconds > 0}
                        className="group w-full md:w-auto md:min-w-[200px] bg-primaryDark text-white font-bold py-4 px-8 rounded-xl hover:bg-secondary hover:text-dark transition-all duration-300 flex items-center justify-center gap-3 disabled:opacity-70 disabled:cursor-not-allowed shadow-lg hover:shadow-xl hover:-translate-y-0.5 active:translate-y-0"
                      >
                        {isSubmitting ? (
                          <>
                            <Loader2 size={20} className="animate-spin" />
                            <span>Sending...</span>
                          </>
                        ) : cooldownSeconds > 0 ? (
                          <span>Wait {cooldownSeconds}s</span>
                        ) : (
                          <>
                            <span>Send Message</span>
                            <ArrowRight size={20} className="group-hover:translate-x-1 transition-transform" />
                          </>
                        )}
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            </RevealOnScroll>
          </div>

        </div>
      </div>
    </section>
  );
}